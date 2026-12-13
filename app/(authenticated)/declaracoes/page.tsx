import { getNurses, getDeclarations, getSystemRoles, evaluateSidebarPermissionsForCurrentUser } from '@/app/actions'
import { getCurrentPortalConfig, getCurrentSessionUser } from '@/lib/portal-session'
import { redirect } from 'next/navigation'
import PageBanner from '@/components/PageBanner'
import DeclaracoesClient from './DeclaracoesClient'

export const dynamic = 'force-dynamic'

const FULL_ROLE_MAP: Record<string, string> = {
  TECNICO: 'Técnico de Enfermagem',
  TECNICO_ENFERMAGEM: 'Técnico de Enfermagem',
  TECNICO_DE_ENFERMAGEM: 'Técnico de Enfermagem',
  TEC_ENFERMAGEM: 'Técnico de Enfermagem',
  AUXILIAR: 'Auxiliar de Enfermagem',
  AUXILIAR_ENFERMAGEM: 'Auxiliar de Enfermagem',
  AUXILIAR_DE_ENFERMAGEM: 'Auxiliar de Enfermagem',
  ENFERMEIRO: 'Enfermeiro',
  MEDICO: 'Médico',
  COORDENADOR: 'Coordenador',
  COORDENACAO_GERAL: 'Coordenação Geral',
  ADMIN: 'Administrador',
  MOTORISTA: 'Motorista',
  RECEPCAO: 'Recepção',
  RECEPCIONISTA: 'Recepcionista',
  AGENTE_DE_PORTARIA: 'Agente de Portaria',
  AGENTE_PORTARIA: 'Agente de Portaria',
  ASSISTENTE_SOCIAL: 'Assistente Social',
  FARMACEUTICO: 'Farmacêutico',
  FISIOTERAPEUTA: 'Fisioterapeuta',
  NUTRICIONISTA: 'Nutricionista',
  PSICOLOGO: 'Psicólogo',
  BIOMEDICO: 'Biomédico',
  TEC_LABORATORIO: 'Técnico de Laboratório',
  TECNICO_LABORATORIO: 'Técnico de Laboratório',
  TECNICO_DE_LABORATORIO: 'Técnico de Laboratório',
  TEC_RADIOLOGIA: 'Técnico de Radiologia',
  TECNICO_RADIOLOGIA: 'Técnico de Radiologia',
  TECNICO_DE_RADIOLOGIA: 'Técnico de Radiologia',
  AGENTE_ADMINISTRATIVO: 'Agente Administrativo',
  AUXILIAR_ADMINISTRATIVO: 'Auxiliar Administrativo',
  SERVICOS_GERAIS: 'Auxiliar de Serviços Gerais',
  AUXILIAR_DE_SERVICOS_GERAIS: 'Auxiliar de Serviços Gerais',
  ASG: 'Auxiliar de Serviços Gerais',
}

function formatFullDeclarationRole(rawRole: string, systemRolesMap: Record<string, string>): string {
  const trimmed = String(rawRole || '').trim()
  if (!trimmed) return 'Servidor(a)'

  const normKey = trimmed
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s-]+/g, '_')
    .replace(/_+/g, '_')

  if (FULL_ROLE_MAP[normKey]) return FULL_ROLE_MAP[normKey]

  const fromSystem = systemRolesMap[trimmed] || systemRolesMap[trimmed.toUpperCase()] || systemRolesMap[normKey]
  const baseLabel = (fromSystem || trimmed)
    .replace(/[_-]+/g, ' ')
    .replace(/\bT[eé]c\.?\s+de\s+Enfermagem\b/gi, 'Técnico de Enfermagem')
    .replace(/\bT[eé]c\.?\s+/gi, 'Técnico ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!baseLabel) return 'Servidor(a)'

  // Se vier tudo em MAIÚSCULAS do cadastro (ex: "AUXILIAR DE FARMACIA"), formata em Título elegante
  const isAllUpper = baseLabel === baseLabel.toUpperCase() && baseLabel !== baseLabel.toLowerCase()
  if (!isAllUpper) return baseLabel

  const lowercaseWords = new Set(['de', 'da', 'do', 'dos', 'das', 'e', 'em', 'para', 'com'])
  return baseLabel
    .toLowerCase()
    .split(' ')
    .map((word, idx) => {
      if (idx > 0 && lowercaseWords.has(word)) return word
      return word.charAt(0).toUpperCase() + word.slice(1)
    })
    .join(' ')
}

export default async function DeclaracoesPage() {
  const portalConfig = getCurrentPortalConfig()
  const user = getCurrentSessionUser()
  if (!user) {
    redirect(portalConfig.loginPath)
  }

  const role = String(user?.role || '').toUpperCase()
  const cpf = String(user?.cpf || '').replace(/\D/g, '')
  const isAdmin = role === 'ADMIN' || role === 'COORDENACAO_GERAL' || cpf === '02170025367'

  let canAccess = isAdmin
  if (!canAccess) {
    try {
      const evalRes = await evaluateSidebarPermissionsForCurrentUser()
      canAccess = Boolean(evalRes.items.declaracoes)
    } catch (_) {
      canAccess = role === 'COORDENADOR'
    }
  }

  if (!canAccess) {
    redirect(portalConfig.dashboardPath)
  }

  const [nurses, declarations, systemRoles] = await Promise.all([
    getNurses(),
    getDeclarations(),
    getSystemRoles().catch(() => []),
  ])

  const systemRolesMap: Record<string, string> = {}
  for (const r of systemRoles || []) {
    if (r?.id && r?.label) {
      systemRolesMap[String(r.id)] = String(r.label)
      systemRolesMap[String(r.id).toUpperCase()] = String(r.label)
    }
  }

  const lightNurses = (nurses || []).map((n: any) => {
    const vinculosArr = Array.isArray(n?.vinculos) ? n.vinculos : []
    const activeVinculos = vinculosArr.filter((v: any) => !String(v?.data_baixa || '').trim())
    const vinculoStr = activeVinculos.length > 0
      ? Array.from(new Set(activeVinculos.map((v: any) => String(v?.tipo_vinculo || '').trim().toUpperCase()).filter(Boolean))).join(' / ')
      : String(n?.vinculo || '').trim()
    const admDate =
      String(activeVinculos[0]?.data_admissao || '').slice(0, 10) ||
      String(n?.data_admissao || n?.admission_date || '').slice(0, 10)

    return {
      id: String(n?.id || ''),
      name: String(n?.name || '').trim(),
      cpf: String(n?.cpf || '').trim(),
      role: formatFullDeclarationRole(String(n?.role || '').trim(), systemRolesMap),
      vinculo: vinculoStr,
      admissionDate: admDate,
      coren: String(n?.coren || '').trim(),
      crm: String(n?.crm || '').trim(),
    }
  }).filter((n: any) => n.id && n.name)

  return (
    <div className="w-full">
      <PageBanner
        eyebrow="DECLARAÇÕES"
        title="Declarações de Servidores"
        subtitle="Emita declarações oficiais com assinatura da Coordenação de RH e QR Code de autenticidade."
        portal={portalConfig.key === 'samu' ? 'samu' : 'hma'}
      />
      <div className="w-full px-4 md:px-8 py-6">
        <DeclaracoesClient
          nurses={lightNurses}
          initialDeclarations={declarations}
          isAdmin={isAdmin}
        />
      </div>
    </div>
  )
}
