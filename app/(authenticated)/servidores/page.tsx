import { getNurses, getSections } from '@/app/actions'
import NurseList from '@/components/NurseList'
import PageBanner from '@/components/PageBanner'
import { redirect } from 'next/navigation'
import { getCurrentPortalConfig, getCurrentSessionUser } from '@/lib/portal-session'

export const dynamic = 'force-dynamic'

export default async function ServidoresPage({
  searchParams,
}: {
  searchParams?: { edit?: string }
}) {
  const portalConfig = getCurrentPortalConfig()
  const user = getCurrentSessionUser()
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'COORDENACAO_GERAL' || user?.cpf === '02170025367'

  if (!isAdmin) {
    redirect(portalConfig.loginPath)
  }

  const [nurses, sections] = await Promise.all([getNurses(), getSections()])

  return (
    <div className="w-full">
      <PageBanner
        eyebrow="SERVIDORES"
        title="Servidores"
        subtitle="Gerencie a equipe, vínculos e cadastros dos profissionais."
        portal={portalConfig.key === 'samu' ? 'samu' : 'hma'}
      />
      <div className="w-full px-4 md:px-8 py-6">
        <NurseList nurses={nurses} sections={sections} initialEditNurseId={searchParams?.edit} />
      </div>
    </div>
  )
}
