import Schedule from '@/components/Schedule'
import PageBanner from '@/components/PageBanner'
import { getCurrentPortalConfig, getCurrentSessionUser } from '@/lib/portal-session'

export const dynamic = 'force-dynamic'

export default function SchedulePage({ searchParams }: { searchParams?: { tab?: string, unit?: string } }) {
  const portalConfig = getCurrentPortalConfig()
  const user = getCurrentSessionUser()
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'COORDENACAO_GERAL' || user?.cpf === '02170025367'
  const isCadastro = searchParams?.tab === 'cadastro'
  return (
    <div className="w-full">
      <PageBanner
        eyebrow="ESCALAS"
        title={isCadastro ? 'Cadastro de Escalas' : 'Escala'}
        subtitle={
          isCadastro
            ? 'Use a grade abaixo no modelo tipo Excel para cadastrar a escala mensal.'
            : 'Consulte a escala mensal por setor.'
        }
        portal={portalConfig.key === 'samu' ? 'samu' : 'hma'}
      />
      <div className="download-print-root">
        <Schedule isAdmin={isAdmin} initialUnitId={searchParams?.unit} />
      </div>
    </div>
  )
}
