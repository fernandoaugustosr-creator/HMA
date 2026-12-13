import { getNurses, getDeclarations, evaluateSidebarPermissionsForCurrentUser } from '@/app/actions'
import { getCurrentPortalConfig, getCurrentSessionUser } from '@/lib/portal-session'
import { redirect } from 'next/navigation'
import PageBanner from '@/components/PageBanner'
import DeclaracoesClient from './DeclaracoesClient'

export const dynamic = 'force-dynamic'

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

  const [nurses, declarations] = await Promise.all([
    getNurses(),
    getDeclarations(),
  ])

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
      role: String(n?.role || '').trim(),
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
