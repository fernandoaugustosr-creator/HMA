import { Suspense } from 'react'
import PublicScheduleList from '@/components/PublicScheduleList'
import PageBanner from '@/components/PageBanner'
import { getCurrentSessionUser } from '@/lib/portal-session'

export const dynamic = 'force-dynamic'

export default function DownloadsPage() {
  const user = getCurrentSessionUser()
  const role = String(user?.role || '').toUpperCase()
  const cpf = String(user?.cpf || '').replace(/\D/g, '')
  const isGeneralCoordinator = role === 'COORDENACAO_GERAL' || cpf === '02170025367'

  return (
    <div className="min-h-[calc(100vh-0px)] bg-gradient-to-b from-slate-50 via-blue-50/35 to-slate-100 print:min-h-0 print:h-auto print:bg-white print:m-0 print:p-0">
      <PageBanner
        eyebrow="ESCALAS LIBERADAS"
        title="Escalas Liberadas"
        subtitle="Consulte e baixe as escalas liberadas no sistema."
      />
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-6 space-y-6 print:max-w-none print:m-0 print:px-0 print:py-0 print:space-y-0">
        <div className="bg-white rounded-3xl shadow-sm border border-slate-200/70 p-6 print:bg-transparent print:shadow-none print:border-0 print:m-0 print:p-0">
          <Suspense fallback={<div className="text-center py-12 text-slate-500 font-medium">Carregando escalas...</div>}>
            <PublicScheduleList allowBatchPrint={isGeneralCoordinator} />
          </Suspense>
        </div>
      </div>
    </div>
  )
}
