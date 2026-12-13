import { getUserDashboardData, getNurses } from '@/app/actions'
import { getSwapRequests } from '@/app/swap-actions'
import { redirect } from 'next/navigation'
import { getCurrentPortalConfig } from '@/lib/portal-session'
import SwapSection from '@/components/SwapSection'
import PageBanner from '@/components/PageBanner'

export default async function TrocasPage() {
  const portalConfig = getCurrentPortalConfig()
  const data = await getUserDashboardData()

  if (!data) {
    redirect(portalConfig.loginPath)
  }

  const { shifts, user } = data
  const swaps = await getSwapRequests()
  const nurses = await getNurses()
  const isAdmin = user.role === 'ADMIN' || user.role === 'COORDENACAO_GERAL' || user.cpf === '02170025367'

  return (
    <div className="w-full">
      <PageBanner
        eyebrow="PERMUTAS"
        title="Permutas e Trocas"
        subtitle="Solicite, acompanhe e gerencie trocas de plantões."
        portal={portalConfig.key === 'samu' ? 'samu' : 'hma'}
      />
      <div className="w-full px-4 md:px-8 py-6">
        <SwapSection 
          swaps={swaps} 
          nurses={nurses} 
          userShifts={shifts} 
          currentUserId={user.id}
          isAdmin={isAdmin}
        />
      </div>
    </div>
  )
}
