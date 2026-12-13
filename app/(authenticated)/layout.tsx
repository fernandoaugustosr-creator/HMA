import { cookies } from 'next/headers'
import dynamic from 'next/dynamic'
import Sidebar from '@/components/Sidebar'
import SupabaseStatus from '@/components/SupabaseStatus'
import ReportLauncherProvider from '@/components/ReportLauncher'
import ReportsPermissionModalProvider from '@/components/ReportsPermissionModalProvider'
import { redirect } from 'next/navigation'
import {
  getEditableUnits,
  logout,
  checkCurrentUserDeactivated,
  evaluateSidebarPermissionsForCurrentUser,
} from '@/app/actions'
import DeactivatedAccountModal from '@/components/DeactivatedAccountModal'
import { SESSION_IDLE_TIMEOUT_SECONDS } from '@/lib/constants'
import { SIDEBAR_MENU_ITEMS } from '@/lib/sidebar-menu-items'
import type { SidebarMenuItemId } from '@/lib/sidebar-menu-items'

// Lazy load: estes componentes rodam APENAS no cliente (tem useState/useEffect) e NAO participam do first paint.
// Reduz bundle inicial do layout autenticado em ~25%.
const MotivationalPopup = dynamic(() => import('@/components/MotivationalPopup'), { ssr: false })
const IdleSessionKeeper = dynamic(() => import('@/components/IdleSessionKeeper'), { ssr: false })

export default async function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const sessionCookie = cookies().get('session_user')
  
  if (!sessionCookie) {
    redirect('/login')
  }

  const user = JSON.parse(sessionCookie.value)

  // Executa verificacao de bloqueio, unidades editaveis e permissoes em PARALELO
  const [isDeactivated, editableUnits, sidebarEvalResult] = await Promise.all([
    checkCurrentUserDeactivated('hma'),
    getEditableUnits(),
    evaluateSidebarPermissionsForCurrentUser().catch((e: any) => {
      console.warn('Erro ao avaliar permissões do sidebar, fallback hard-coded:', e?.message || String(e))
      return null
    }),
  ])

  // Bloqueia imediatamente se o cadastro foi desativado (exibe mensagem e volta ao login ao clicar OK)
  if (isDeactivated) {
    return (
      <div className="min-h-screen bg-slate-100">
        <DeactivatedAccountModal
          message="Seu cadastro foi desativado no sistema e seu acesso foi encerrado. Em caso de dúvidas, procure a Coordenação de RH ou a Coordenação Geral."
          loginPath="/"
          logoutAction={logout}
        />
      </div>
    )
  }

  const role = (user?.role || '').toUpperCase()
  const cpf = String(user?.cpf || '').replace(/\D/g, '')
  const isAdmin =
    role === 'ADMIN' ||
    role === 'COORDENACAO_GERAL' ||
    cpf === '02170025367'

  const loginNonce: string | null = typeof user?.login_nonce === 'string' && user.login_nonce.length > 0
    ? user.login_nonce
    : null

  // 🔐 Permissões completas do Sidebar (todos os menus + relatórios)
  // Fallback seguro: se erro na avaliação, usa hard-coded padrão
  let menuPerms: Record<SidebarMenuItemId, boolean>
  let sidebarReports: { management: boolean; scheduled: boolean; unscheduled: boolean; canSeeMenu: boolean }

  if (sidebarEvalResult) {
    menuPerms = sidebarEvalResult.items
    sidebarReports = {
      management: sidebarEvalResult.reports.management,
      scheduled: sidebarEvalResult.reports.scheduled,
      unscheduled: sidebarEvalResult.reports.unscheduled,
      canSeeMenu: sidebarEvalResult.canSeeReportsMenu,
    }
  } else {
    const isCoordenadorSetor = role === 'COORDENADOR'
    menuPerms = Object.fromEntries(
      (SIDEBAR_MENU_ITEMS as unknown as { id: SidebarMenuItemId; defaultLevel: string }[]).map(item => {
        if (item.id === 'permissoes_menu' || item.id === 'cancelar_escala_passada') return [item.id, cpf === '02170025367']
        const level = item.defaultLevel
        let visible = true
        if (level === 'SELECTED_USERS') visible = cpf === '02170025367'
        else if (level === 'COORD_GERAL_ONLY') visible = !!isAdmin
        else if (level === 'COORD_SETOR') visible = !!isAdmin || !!isCoordenadorSetor
        return [item.id, visible]
      })
    ) as Record<SidebarMenuItemId, boolean>
    sidebarReports = {
      management: !!isAdmin,
      scheduled: !!isAdmin || !!isCoordenadorSetor,
      unscheduled: !!isAdmin || !!isCoordenadorSetor,
      canSeeMenu: !!isAdmin || !!isCoordenadorSetor,
    }
  }

  return (
    <ReportsPermissionModalProvider>
      <ReportLauncherProvider
        canRunManagementReport={sidebarReports.management}
        canRunScheduledReport={sidebarReports.scheduled}
        canRunUnscheduledReport={sidebarReports.unscheduled}
      >
        <div className="flex flex-col md:flex-row min-h-screen bg-white">
          <div className="no-print md:h-screen md:sticky md:top-0">
            <Sidebar
              user={user}
              initialEditableUnits={editableUnits || []}
              basePath=""
              portalLabel="HMA"
              logoutAction={logout}
              canSeeReports={sidebarReports.canSeeMenu}
              reportPerms={{
                management: sidebarReports.management,
                scheduled: sidebarReports.scheduled,
                unscheduled: sidebarReports.unscheduled,
              }}
              menuPerms={menuPerms}
            />
          </div>
          <main className="flex-1 flex flex-col w-full overflow-x-hidden">
            <div className="flex-1 w-full relative bg-gradient-to-b from-slate-50 via-blue-50/35 to-slate-100/90">
              <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-24 -left-20 h-80 w-80 rounded-full bg-blue-400/10 blur-3xl" />
                <div className="absolute -bottom-24 -right-20 h-80 w-80 rounded-full bg-sky-400/10 blur-3xl" />
                <div className="absolute top-48 right-16 h-56 w-56 rounded-full bg-blue-300/10 blur-3xl hidden md:block" />
              </div>
              <div className="relative w-full">
                {children}
              </div>
            </div>
          </main>
        </div>
        <MotivationalPopup loginNonce={loginNonce} />
        <IdleSessionKeeper
          idleTimeoutSeconds={SESSION_IDLE_TIMEOUT_SECONDS}
          loginPath="/"
          loginNonce={loginNonce}
        />
      </ReportLauncherProvider>
    </ReportsPermissionModalProvider>
  )
}
