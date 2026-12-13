import { getUserDashboardData, getCoordinationRequests, getTimeOffRequests, getRecentAbsences, getAbsenceSettings, getBirthdaysForMonth } from '@/app/actions'
import { getSwapRequests } from '@/app/swap-actions'
import { redirect } from 'next/navigation'
import { getCurrentPortalConfig, getCurrentSessionUser } from '@/lib/portal-session'
import MyShifts from './MyShifts'
import AdminDailySchedule from './AdminDailySchedule'
import PendingSwapsList from './PendingSwapsList'
import ManagementReportButton from '@/components/ManagementReportButton'
import ScheduledStaffReportButton from '@/components/ScheduledStaffReportButton'
import PageBanner from '@/components/PageBanner'

export default async function DashboardPage({
  searchParams,
}: {
  searchParams?: { month?: string; year?: string; birthdayMonth?: string }
}) {
  const portalConfig = getCurrentPortalConfig()
  const sessionUser = getCurrentSessionUser()
  const sessionRole = String(sessionUser?.role || '').toUpperCase()
  const isCoordFromSession = sessionRole === 'COORDENADOR' || sessionRole === 'COORDENACAO_GERAL'

  const now = new Date()
  const rawMonth = searchParams?.month ? parseInt(searchParams.month, 10) : NaN
  const rawYear = searchParams?.year ? parseInt(searchParams.year, 10) : NaN
  const rawBirthdayMonth = searchParams?.birthdayMonth ? parseInt(searchParams.birthdayMonth, 10) : NaN

  const selectedMonth = rawMonth >= 1 && rawMonth <= 12 ? rawMonth : now.getMonth() + 1
  const selectedYear = rawYear >= 2000 && rawYear <= 2100 ? rawYear : now.getFullYear()
  const selectedBirthdayMonth = rawBirthdayMonth >= 1 && rawBirthdayMonth <= 12 ? rawBirthdayMonth : now.getMonth() + 1

  // Executa todas as consultas do Dashboard em UMA unica rodada paralela
  const [data, recentAbsences, absenceSettings, swaps, birthdays, coordDataPreload, timeOffDataPreload] = await Promise.all([
    getUserDashboardData(),
    getRecentAbsences(),
    getAbsenceSettings(),
    getSwapRequests(),
    getBirthdaysForMonth(selectedBirthdayMonth),
    isCoordFromSession ? getCoordinationRequests() : Promise.resolve(null),
    isCoordFromSession ? getTimeOffRequests() : Promise.resolve(null),
  ])

  if (!data) {
    redirect(portalConfig.loginPath)
  }

  const { shifts, timeOffs, user } = data

  let coordinatorAbsences: any[] = []
  let coordinatorPayments: any[] = []
  let coordinatorGeneralRequests: any[] = []
  let coordinatorTimeOffs = timeOffs
  let coordinatorNurses: any[] = []

  if (user.role === 'COORDENADOR' || user.role === 'COORDENACAO_GERAL') {
    const [coordData, timeOffData] = coordDataPreload && timeOffDataPreload
      ? [coordDataPreload, timeOffDataPreload]
      : await Promise.all([
          getCoordinationRequests(),
          getTimeOffRequests(),
        ])

    coordinatorAbsences = coordData.absences || []
    coordinatorPayments = coordData.paymentRequests || []
    coordinatorGeneralRequests = coordData.generalRequests || []
    coordinatorTimeOffs = timeOffData || []
    coordinatorNurses = coordData.nurses || []
  }

  const formatDate = (dateString: string) => {
    if (!dateString) return ''
    const [year, month, day] = dateString.split('-')
    return `${day}/${month}/${year}`
  }

  const formatBirthdayName = (rawName: string) => {
    const parts = String(rawName || '').trim().split(/\s+/).filter(Boolean)
    if (parts.length <= 2) return parts.join(' ')
    const first = parts[0]
    const second = parts[1]
    if (
      first.length <= 2 ||
      second.length <= 2 ||
      ['DOS', 'DAS'].includes(second.toUpperCase())
    ) {
      return parts.slice(0, 3).join(' ')
    }
    return parts.slice(0, 2).join(' ')
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-800'
      case 'rejected': return 'bg-red-100 text-red-800'
      default: return 'bg-yellow-100 text-yellow-800'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'approved': return 'Aprovado'
      case 'rejected': return 'Rejeitado'
      default: return 'Pendente'
    }
  }

  const findNurseName = (id: string | null | undefined) => {
    if (!id) return ''
    const nurse = coordinatorNurses.find((n: any) => n.id === id)
    return nurse ? nurse.name : id
  }

  const getMonthYearFromDate = (dateInput: string | null | undefined) => {
    if (!dateInput) return null
    const str = String(dateInput)
    const [yearStr, monthStr] = str.split('T')[0].split('-')
    const yearNum = parseInt(yearStr, 10)
    const monthNum = parseInt(monthStr, 10)
    if (Number.isNaN(yearNum) || Number.isNaN(monthNum)) return null
    return { year: yearNum, month: monthNum }
  }

  const isSameMonthYear = (dateInput: string | null | undefined) => {
    const parts = getMonthYearFromDate(dateInput)
    if (!parts) return false
    return parts.year === selectedYear && parts.month === selectedMonth
  }

  const filteredCoordinatorTimeOffs = coordinatorTimeOffs.filter((req: any) =>
    isSameMonthYear(req.start_date)
  )

  const filteredCoordinatorAbsences = coordinatorAbsences.filter((item: any) =>
    isSameMonthYear(item.date)
  )

  const filteredCoordinatorPayments = coordinatorPayments.filter((item: any) =>
    isSameMonthYear(item.shift_date)
  )

  const filteredCoordinatorGeneralRequests = coordinatorGeneralRequests.filter((item: any) =>
    isSameMonthYear(item.created_at)
  )

  const filteredCoordinatorSwaps = swaps.filter((s: any) => 
    s.status === 'pending' || isSameMonthYear(s.requester_shift_date)
  )

  const monthOptions = [
    { value: 1, label: 'Janeiro' },
    { value: 2, label: 'Fevereiro' },
    { value: 3, label: 'Março' },
    { value: 4, label: 'Abril' },
    { value: 5, label: 'Maio' },
    { value: 6, label: 'Junho' },
    { value: 7, label: 'Julho' },
    { value: 8, label: 'Agosto' },
    { value: 9, label: 'Setembro' },
    { value: 10, label: 'Outubro' },
    { value: 11, label: 'Novembro' },
    { value: 12, label: 'Dezembro' },
  ]

  const currentMonthLabel = monthOptions.find(m => m.value === selectedMonth)?.label || ''

  const currentYearValue = now.getFullYear()
  const yearOptions = Array.from({ length: 5 }, (_, index) => currentYearValue - 2 + index)

  const roleLabelMap: Record<string, string> = {
    COORDENACAO_GERAL: 'Coordenação Geral',
    ADMIN: 'Administrador',
    COORDENADOR: 'Coordenador',
    ENFERMEIRO: 'Enfermeiro(a)',
    TECNICO: 'Técnico(a) de Enfermagem',
    MEDICO: 'Médico(a)',
  }
  const roleLabel = roleLabelMap[String(user.role || '').toUpperCase()] || user.role || ''

  return (
    <div className="w-full">
      <PageBanner
        eyebrow="PAINEL GERAL"
        title={`Bem-vindo(a), ${user.name}`}
        subtitle={roleLabel}
        portal={portalConfig.key === 'samu' ? 'samu' : 'hma'}
      />
      <div className="w-full px-4 md:px-8 py-6 space-y-6">
        <div className="max-w-7xl mx-auto space-y-6">
          <AdminDailySchedule />

      {/* MyShifts (Moved up, Non-Coordinators only) */}
      {user.role !== 'COORDENADOR' && user.role !== 'COORDENACAO_GERAL' && (
         <MyShifts shifts={shifts} currentUserId={user.id} />
      )}

      {/* Grid containing Recent Absences and MyTimeOffs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Minhas Folgas (or Admin Approvals) */}
          {user.role !== 'COORDENADOR' && user.role !== 'COORDENACAO_GERAL' && (
            <div className="bg-white/90 backdrop-blur rounded-3xl shadow-sm border border-slate-200/70 p-6 flex flex-col h-full font-sans">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-gray-800 flex items-center">
                    <svg className="w-5 h-5 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    {user.isAdmin ? 'Todas as Folgas' : 'Minhas Folgas'}
                  </h2>
                  <span className="bg-emerald-100 text-emerald-800 text-xs px-2 py-1 rounded-full font-black">{timeOffs.length}</span>
                </div>
                
                <div className="flex-1 overflow-y-auto max-h-96">
                  {timeOffs.length === 0 ? (
                    <p className="text-gray-500 text-sm text-center py-4">Nenhuma solicitação.</p>
                  ) : (
                    <ul className="space-y-3">
                      {timeOffs.map((req: any) => (
                        <li key={req.id} className="border-b border-gray-100 pb-2 last:border-0">
                          <div className="flex justify-between items-start">
                            <div>
                              {user.isAdmin && (
                                  <p className="text-xs font-bold text-indigo-600 mb-0.5">{req.nurse_name}</p>
                              )}
                              <p className="text-sm font-medium text-gray-800">
                                {formatDate(req.start_date)} {req.end_date && req.end_date !== req.start_date ? ` - ${formatDate(req.end_date)}` : ''}
                              </p>
                              <p className="text-xs text-gray-500 mt-1 font-medium">{req.reason || 'Sem motivo'}</p>
                            </div>
                            <span className={`text-xs px-2 py-1 rounded-full font-bold ${getStatusColor(req.status)}`}>
                              {getStatusText(req.status)}
                            </span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
            </div>
          )}

          {/* Pending Swaps for Approval */}
          <PendingSwapsList swaps={swaps} currentUserId={user.id} />
      </div>

      <div className="bg-white/95 backdrop-blur rounded-3xl shadow-[0_4px_20px_rgba(15,23,42,0.04)] border border-slate-200/80 p-6 font-sans">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 mb-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-br from-[#172f75] to-[#2563eb] rounded-xl text-white shadow-sm shrink-0">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 15.546c-.523 0-1.046.151-1.5.454a2.704 2.704 0 01-3 0 2.704 2.704 0 00-3 0 2.704 2.704 0 01-3 0 2.704 2.704 0 00-3 0 2.704 2.704 0 01-3 0 2.701 2.701 0 00-1.5-.454M9 6v2m3-2v2m3-2v2M9 3h.01M12 3h.01M15 3h.01M21 21v-7a2 2 0 00-2-2H5a2 2 0 00-2 2v7h18zm-3-9v-2a2 2 0 00-2-2H8a2 2 0 00-2 2v2h12z" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">Aniversariantes do mês</h2>
                <span className="bg-blue-50 text-blue-700 border border-blue-200/70 text-xs px-2.5 py-0.5 rounded-full font-black">{birthdays.length}</span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">Mês selecionado: {monthOptions.find(m => m.value === selectedBirthdayMonth)?.label}</p>
            </div>
          </div>

          <form className="flex items-center gap-2">
            <input type="hidden" name="month" value={String(selectedMonth)} />
            <input type="hidden" name="year" value={String(selectedYear)} />
            <label htmlFor="birthdayMonth" className="text-xs text-slate-500 font-bold uppercase tracking-wider">Mês</label>
            <select
              id="birthdayMonth"
              name="birthdayMonth"
              defaultValue={String(selectedBirthdayMonth)}
              className="border border-slate-200/90 rounded-xl px-3.5 py-2 text-xs bg-white text-slate-800 font-bold shadow-sm focus:outline-none focus:ring-4 focus:ring-blue-500/15 focus:border-blue-500 transition-all"
            >
              {monthOptions.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="bg-gradient-to-r from-[#1e3a8a] to-[#2563eb] hover:from-[#172f75] hover:to-[#1d4ed8] text-white px-4 py-2 rounded-xl text-xs font-black shadow-sm transition-all active:scale-[0.98]"
            >
              Filtrar
            </button>
          </form>
        </div>
        {birthdays.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">Nenhum aniversariante cadastrado neste mês.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {birthdays.map((b: any) => (
              <div key={b.id} className="flex items-center gap-3 px-3 py-2 rounded-2xl border border-slate-200/80 bg-white hover:border-blue-300 hover:bg-blue-50/35 transition-all">
                <span className="w-9 h-8 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center font-black text-sm text-blue-800 shrink-0">{String(b.day).padStart(2, '0')}</span>
                <span className="text-sm font-semibold text-slate-800 truncate">{formatBirthdayName(b.name)}</span>
              </div>
            ))}
          </div>
        )}
        <div className="text-xs text-slate-400 font-medium mt-4">Exibe somente o dia (sem o ano).</div>
      </div>

      {(user.role === 'COORDENADOR' || user.role === 'COORDENACAO_GERAL') && (
        <div className="space-y-5 font-sans">
          <div className="bg-white/95 backdrop-blur rounded-2xl shadow-sm border border-slate-200/80 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-1.5 h-6 rounded-full bg-gradient-to-b from-[#172f75] to-[#0284c7]" />
              <h2 className="text-base md:text-lg font-extrabold text-slate-900 tracking-tight">Cadastros por período</h2>
            </div>
            <form className="flex items-center gap-2 text-sm text-slate-700">
              <label htmlFor="month" className="sr-only">
                Mês
              </label>
              <select
                id="month"
                name="month"
                defaultValue={String(selectedMonth)}
                className="border border-slate-200/90 rounded-xl px-3.5 py-2 bg-white text-slate-800 font-bold text-xs md:text-sm shadow-sm focus:outline-none focus:ring-4 focus:ring-blue-500/15 focus:border-blue-500"
              >
                {monthOptions.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
              <label htmlFor="year" className="sr-only">
                Ano
              </label>
              <select
                id="year"
                name="year"
                defaultValue={String(selectedYear)}
                className="border border-slate-200/90 rounded-xl px-3.5 py-2 bg-white text-slate-800 font-bold text-xs md:text-sm shadow-sm focus:outline-none focus:ring-4 focus:ring-blue-500/15 focus:border-blue-500"
              >
                {yearOptions.map((yearOption) => (
                  <option key={yearOption} value={yearOption}>
                    {yearOption}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="bg-gradient-to-r from-[#1e3a8a] to-[#2563eb] hover:from-[#172f75] hover:to-[#1d4ed8] text-white px-4 py-2 rounded-xl text-xs md:text-sm font-black shadow-sm transition-all active:scale-[0.98]"
              >
                Aplicar
              </button>
            </form>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white/95 backdrop-blur rounded-3xl shadow-[0_4px_20px_rgba(15,23,42,0.04)] border border-slate-200/80 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-extrabold text-slate-900 tracking-tight">Trocas de Plantão</h3>
                <span className="bg-blue-50 text-blue-700 border border-blue-200/70 text-xs px-2.5 py-0.5 rounded-full font-black">
                  {filteredCoordinatorSwaps.length}
                </span>
              </div>
              <div className="overflow-x-auto">
                {filteredCoordinatorSwaps.length === 0 ? (
                  <p className="text-sm text-gray-500">Nenhuma troca registrada neste período.</p>
                ) : (
                  <table className="min-w-full text-sm">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-2 py-1 text-left font-bold text-gray-700">Solicitante → Solicitado</th>
                        <th className="px-2 py-1 text-left font-bold text-gray-700">Data</th>
                        <th className="px-2 py-1 text-left font-bold text-gray-700">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCoordinatorSwaps.slice(0, 50).map((swap: any) => (
                        <tr key={swap.id}>
                          <td className="px-2 py-1 text-gray-900">
                             <div className="flex flex-col">
                                <span className="font-bold">{swap.requester_name || '...'}</span>
                                <span className="text-xs text-gray-500">→ {swap.requested_name || '...'}</span>
                             </div>
                          </td>
                          <td className="px-2 py-1 text-gray-700">
                            <div className="flex flex-col">
                                <span className="font-medium">{formatDate(swap.requester_shift_date)}</span>
                                {swap.requested_shift_date && <span className="text-xs text-gray-500">({formatDate(swap.requested_shift_date)})</span>}
                            </div>
                          </td>
                          <td className="px-2 py-1">
                            <span
                              className={`text-xs px-2 py-1 rounded-full font-bold ${getStatusColor(
                                swap.status
                              )}`}
                            >
                              {getStatusText(swap.status)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            <div className="bg-white/90 backdrop-blur rounded-3xl shadow-sm border border-slate-200/70 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800 tracking-tight">Folgas cadastradas</h3>
                <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full font-bold">
                  {filteredCoordinatorTimeOffs.length}
                </span>
              </div>
              <div className="overflow-x-auto">
                {filteredCoordinatorTimeOffs.length === 0 ? (
                  <p className="text-sm text-gray-500">Nenhuma folga registrada neste período.</p>
                ) : (
                  <table className="min-w-full text-sm">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-2 py-1 text-left font-bold text-gray-700">Servidor</th>
                        <th className="px-2 py-1 text-left font-bold text-gray-700">Período</th>
                        <th className="px-2 py-1 text-left font-bold text-gray-700">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCoordinatorTimeOffs.slice(0, 5).map((req: any) => (
                        <tr key={req.id}>
                          <td className="px-2 py-1 text-gray-900 font-bold">
                            {req.nurses?.name || 'Desconhecido'}
                          </td>
                          <td className="px-2 py-1 text-gray-700 font-medium">
                            {formatDate(req.start_date)}
                            {req.end_date && req.end_date !== req.start_date
                              ? ` - ${formatDate(req.end_date)}`
                              : ''}
                          </td>
                          <td className="px-2 py-1">
                            <span
                              className={`text-xs px-2 py-1 rounded-full font-bold ${getStatusColor(
                                req.status
                              )}`}
                            >
                              {getStatusText(req.status)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            <div className="bg-white/90 backdrop-blur rounded-3xl shadow-sm border border-slate-200/70 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800 tracking-tight">Faltas</h3>
                <span className="bg-red-100 text-red-800 text-xs px-2 py-1 rounded-full font-bold">
                  {filteredCoordinatorAbsences.length}
                </span>
              </div>
              <div className="overflow-x-auto">
                {filteredCoordinatorAbsences.length === 0 ? (
                  <p className="text-sm text-gray-500">Nenhuma falta registrada neste período.</p>
                ) : (
                  <table className="min-w-full text-sm">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-2 py-1 text-left font-bold text-gray-700">Servidor</th>
                        <th className="px-2 py-1 text-left font-bold text-gray-700">Data</th>
                        <th className="px-2 py-1 text-left font-bold text-gray-700">Motivo</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCoordinatorAbsences.slice(0, 5).map((item: any) => (
                        <tr key={item.id}>
                          <td className="px-2 py-1 text-gray-900 font-bold">
                            {item.nurse_name || findNurseName(item.nurse_id)}
                          </td>
          <td className="px-2 py-1 text-gray-700 font-medium">
            {item.date ? formatDate(item.date) : '—'}
          </td>
                          <td
                            className="px-2 py-1 text-gray-500 truncate max-w-xs font-medium"
                            title={item.reason || ''}
                          >
                            {item.reason || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            <div className="bg-white/90 backdrop-blur rounded-3xl shadow-sm border border-slate-200/70 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800 tracking-tight">Solicitações de pagamentos</h3>
                <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded-full font-bold">
                  {filteredCoordinatorPayments.length}
                </span>
              </div>
              <div className="overflow-x-auto">
                {filteredCoordinatorPayments.length === 0 ? (
                  <p className="text-sm text-gray-500">
                    Nenhum pagamento solicitado neste período.
                  </p>
                ) : (
                  <table className="min-w-full text-sm">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-2 py-1 text-left font-bold text-gray-700">Servidor</th>
                        <th className="px-2 py-1 text-left font-bold text-gray-700">Data</th>
                        <th className="px-2 py-1 text-left font-bold text-gray-700">Horas</th>
                        <th className="px-2 py-1 text-left font-bold text-gray-700">Local</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCoordinatorPayments.slice(0, 5).map((item: any) => (
                        <tr key={item.id}>
                          <td className="px-2 py-1 text-gray-900 font-bold">
                            {item.nurse_name || findNurseName(item.nurse_id)}
                          </td>
                          <td className="px-2 py-1 text-gray-700 font-medium">
                            {item.shift_date
                              ? new Date(item.shift_date).toLocaleDateString('pt-BR')
                              : '—'}
                          </td>
                          <td className="px-2 py-1 text-gray-700 font-bold">
                            {item.shift_hours ? `${item.shift_hours}h` : '—'}
                          </td>
                          <td
                            className="px-2 py-1 text-gray-500 truncate max-w-xs font-medium"
                            title={item.location || ''}
                          >
                            {item.location || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            <div className="bg-white/90 backdrop-blur rounded-3xl shadow-sm border border-slate-200/70 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800 tracking-tight">Outras solicitações</h3>
                <span className="bg-indigo-100 text-indigo-800 text-xs px-2 py-1 rounded-full font-bold">
                  {filteredCoordinatorGeneralRequests.length}
                </span>
              </div>
              <div className="overflow-x-auto">
                {filteredCoordinatorGeneralRequests.length === 0 ? (
                  <p className="text-sm text-gray-500">
                    Nenhuma outra solicitação registrada neste período.
                  </p>
                ) : (
                  <table className="min-w-full text-sm">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-2 py-1 text-left font-bold text-gray-700">Descrição</th>
                        <th className="px-2 py-1 text-left font-bold text-gray-700">Servidor</th>
                        <th className="px-2 py-1 text-left font-bold text-gray-700">Data</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCoordinatorGeneralRequests.slice(0, 5).map((item: any) => (
                        <tr key={item.id}>
                          <td className="px-2 py-1 text-gray-900 font-medium">{item.content}</td>
                          <td className="px-2 py-1 text-gray-700 font-bold">
                            {item.nurse_name || findNurseName(item.nurse_id)}
                          </td>
                          <td className="px-2 py-1 text-gray-700 font-medium">
                            {item.created_at
                              ? new Date(item.created_at).toLocaleDateString('pt-BR')
                              : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white/95 backdrop-blur rounded-3xl shadow-[0_4px_20px_rgba(15,23,42,0.04)] border border-slate-200/80 p-6">
            <h3 className="text-lg font-extrabold text-slate-900 tracking-tight mb-4">Relatórios</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="flex items-center gap-3.5 px-4 py-3.5 rounded-2xl border border-blue-200/70 bg-gradient-to-r from-blue-50/80 to-white hover:from-blue-100/70 hover:to-white transition-all shadow-sm">
                <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-gradient-to-br from-[#172f75] to-[#2563eb] text-white flex items-center justify-center shadow-sm">
                  <svg className="w-5 h-5" width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] text-blue-700 font-bold uppercase tracking-wider">Gerenciamento</p>
                  <ManagementReportButton
                    selectedMonth={selectedMonth}
                    selectedYear={selectedYear}
                    monthLabel={currentMonthLabel}
                  />
                </div>
              </div>
              <div className="flex items-center gap-3.5 px-4 py-3.5 rounded-2xl border border-sky-200/70 bg-gradient-to-r from-sky-50/80 to-white hover:from-sky-100/70 hover:to-white transition-all shadow-sm">
                <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-gradient-to-br from-[#0369a1] to-[#0ea5e9] text-white flex items-center justify-center shadow-sm">
                  <svg className="w-5 h-5" width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] text-sky-700 font-bold uppercase tracking-wider">Plantões escalados</p>
                  <ScheduledStaffReportButton
                    selectedMonth={selectedMonth}
                    selectedYear={selectedYear}
                    monthLabel={currentMonthLabel}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
        </div>
      </div>
    </div>
  )
}
