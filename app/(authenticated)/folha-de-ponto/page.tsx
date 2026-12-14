import { getNurses, getSystemRoles, evaluateSidebarPermissionsForCurrentUser } from '@/app/actions'
import { getCurrentPortalConfig, getCurrentSessionUser } from '@/lib/portal-session'
import { redirect } from 'next/navigation'
import PageBanner from '@/components/PageBanner'
import FolhaDePontoClient, { type FolhaEmployee } from './FolhaDePontoClient'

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

function formatFullRole(rawRole: string, systemRolesMap: Record<string, string>): string {
  const trimmed = String(rawRole || '').trim()
  if (!trimmed) return ''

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

  if (!baseLabel) return ''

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

function isNurseInactive(n: any): boolean {
  if (n?.active === false || n?.is_active === false) return true
  const status = String(n?.status || '').trim().toUpperCase()
  if (status === 'INATIVO' || status === 'DESATIVADO' || status === 'BAIXADO') return true
  const vinculos = Array.isArray(n?.vinculos) ? n.vinculos : []
  if (vinculos.length > 0) {
    const allHaveBaixa = vinculos.every((v: any) => String(v?.data_baixa || '').trim().length > 0)
    if (allHaveBaixa) return true
  }
  return false
}

export default async function FolhaDePontoPage() {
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
      canAccess = Boolean(evalRes.items.folha_ponto)
    } catch (_) {
      canAccess = role === 'COORDENADOR'
    }
  }

  if (!canAccess) {
    redirect(portalConfig.dashboardPath)
  }

  const [nurses, systemRoles] = await Promise.all([
    getNurses(),
    getSystemRoles().catch(() => []),
  ])

  const systemRolesMap: Record<string, string> = {}
  for (const r of systemRoles || []) {
    if (r?.id && r?.label) {
      systemRolesMap[String(r.id)] = String(r.label)
      systemRolesMap[String(r.id).toUpperCase()] = String(r.label)
    }
  }

  const seenKeys = new Set<string>()
  const employees: FolhaEmployee[] = []

  for (const n of nurses || []) {
    if (!n?.id || !String(n?.name || '').trim()) continue
    if (isNurseInactive(n)) continue

    const name = String(n.name).trim()
    const cleanCpf = String(n.cpf || '').replace(/\D/g, '')
    const roleLabel = formatFullRole(String(n.role || '').trim(), systemRolesMap)
    const dedupeKey = cleanCpf.length >= 11 ? `${cleanCpf}::${roleLabel.toUpperCase()}` : `${String(n.id)}`
    if (seenKeys.has(dedupeKey)) continue
    seenKeys.add(dedupeKey)

    const vinculosArr = Array.isArray(n?.vinculos) ? n.vinculos : []
    const activeVinculos = vinculosArr.filter((v: any) => !String(v?.data_baixa || '').trim())
    const vinculo = activeVinculos.length > 0
      ? Array.from(new Set(activeVinculos.map((v: any) => String(v?.tipo_vinculo || '').trim().toUpperCase()).filter(Boolean))).join(' / ')
      : String(n?.vinculo || '').trim()

    const workload = String(
      n?.workload ||
      n?.carga_horaria ||
      activeVinculos[0]?.carga_horaria ||
      ''
    ).trim()

    employees.push({
      id: String(n.id),
      name,
      cpf: String(n.cpf || '').trim(),
      role: roleLabel || 'Servidor(a)',
      vinculo,
      workload,
    })
  }

  employees.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }))

  return (
    <div className="w-full">
      <PageBanner
        eyebrow="SERVIDORES"
        title="Folha de Ponto"
        subtitle="Modelo oficial — período do dia 15 ao dia 14 do mês seguinte."
        portal={portalConfig.key === 'samu' ? 'samu' : 'hma'}
      />
      <div className="w-full px-4 md:px-8 py-6">
        <FolhaDePontoClient employees={employees} />
      </div>
    </div>
  )
}
