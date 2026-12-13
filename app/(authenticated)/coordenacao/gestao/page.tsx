import { getSections, getNurses, checkAdmin } from '@/app/actions'
import GestaoClient from './GestaoClient'
import PageBanner from '@/components/PageBanner'
import { redirect } from 'next/navigation'
import { getCurrentPortalConfig } from '@/lib/portal-session'

export const dynamic = 'force-dynamic'

export default async function GestaoPage() {
  const portalConfig = getCurrentPortalConfig()
  try {
    await checkAdmin()
  } catch (e) {
    redirect(portalConfig.loginPath)
  }

  const [sections, nurses] = await Promise.all([getSections(), getNurses()])

  return (
    <div className="w-full">
      <PageBanner
        eyebrow="COORDENAÇÃO"
        title="Gestão de Coordenações"
        subtitle="Crie locais e atribua coordenadores."
        portal={portalConfig.key === 'samu' ? 'samu' : 'hma'}
      />
      <div className="w-full px-4 md:px-8 py-6">
        <GestaoClient sections={sections} nurses={nurses} />
      </div>
    </div>
  )
}
