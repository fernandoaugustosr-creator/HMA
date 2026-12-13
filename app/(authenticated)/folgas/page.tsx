import { getTimeOffRequests, getNurses } from '@/app/actions'
import RequestForm from './RequestForm'
import RequestList from './RequestList'
import PageBanner from '@/components/PageBanner'
import { getCurrentPortalConfig, getCurrentSessionUser } from '@/lib/portal-session'

export const dynamic = 'force-dynamic'

export default async function FolgasPage() {
  const portalConfig = getCurrentPortalConfig()
  const user = getCurrentSessionUser()
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'COORDENACAO_GERAL' || user?.cpf === '02170025367'

  const [requests, nurses] = await Promise.all([
    getTimeOffRequests(),
    isAdmin ? getNurses() : Promise.resolve([]),
  ])

  return (
    <div className="w-full">
      <PageBanner
        eyebrow="FALTAS E FOLGAS"
        title="Gestão de Folgas"
        subtitle="Solicite e acompanhe suas folgas."
        portal={portalConfig.key === 'samu' ? 'samu' : 'hma'}
      />
      <div className="w-full px-4 md:px-8 py-6 space-y-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/80">
          <h2 className="text-lg font-semibold mb-4 text-black">
            {isAdmin ? 'Cadastrar Folga' : 'Nova Solicitação'}
          </h2>
          <RequestForm nurses={nurses} />
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-black">
                  {isAdmin ? 'Solicitações Recebidas' : 'Minhas Solicitações'}
              </h2>
          </div>
          <RequestList requests={requests} isAdmin={isAdmin} />
        </div>
      </div>
    </div>
  )
}
