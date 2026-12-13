'use client'

import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react'
import { getReleasedSchedules, getAllUnitNumbers, getScalePermissions } from '@/app/actions'
import Schedule from '@/components/Schedule'
import { FileText, Download, Calendar, Printer, Users, CheckSquare, Square, X } from 'lucide-react'
import { useSearchParams } from 'next/navigation'

const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
]

interface CoordinatorGroup {
  id: string
  name: string
  unitIds: Set<string>
}

const BatchScheduleItem = React.memo(function BatchScheduleItem({
  release,
  portalVariant,
  isLast,
  onItemLoaded,
  unitNumbersMap,
}: {
  release: any
  portalVariant: 'hma' | 'samu'
  isLast: boolean
  onItemLoaded: (id: string) => void
  unitNumbersMap?: Record<string, string>
}) {
  const handleLoaded = useCallback(() => {
    onItemLoaded(String(release.id))
  }, [onItemLoaded, release.id])

  return (
    <div className={isLast ? 'w-full' : 'batch-print-page-break w-full'}>
      <Schedule
        isAdmin={false}
        printOnly={true}
        initialMonth={release.month - 1}
        initialYear={release.year}
        initialUnitId={release.unit_id}
        initialUnitName={release.unit_name}
        initialUnitNumbersMap={unitNumbersMap}
        onLoaded={handleLoaded}
        portalVariant={portalVariant}
      />
    </div>
  )
})

export default function PublicScheduleList({
  portalVariant = 'hma',
  allowBatchPrint = false,
}: {
  portalVariant?: 'hma' | 'samu'
  allowBatchPrint?: boolean
}) {
  const searchParams = useSearchParams()
  const [releases, setReleases] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedMonthYear, setSelectedMonthYear] = useState<string>('')
  const [unitNumbersMap, setUnitNumbersMap] = useState<Record<string, string>>({})

  // Batch print & coordinator filter state (somente Coordenação Geral)
  const [permissions, setPermissions] = useState<any[]>([])
  const [selectedCoordinatorId, setSelectedCoordinatorId] = useState<string>('all')
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  // Print queue state
  const [printQueue, setPrintQueue] = useState<any[]>([])
  const [printRunId, setPrintRunId] = useState<number>(0)
  const [isPrinting, setIsPrinting] = useState(false)
  const [printingSingleId, setPrintingSingleId] = useState<string | null>(null)
  const [loadedCount, setLoadedCount] = useState(0)

  const activeQueueRef = useRef<any[]>([])
  const loadedIdsRef = useRef<Set<string>>(new Set())
  const printTitleRef = useRef<string>('')
  const printFiredRef = useRef<boolean>(false)
  const printTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const safetyTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  const clearTimers = useCallback(() => {
    if (printTimeoutRef.current) {
      clearTimeout(printTimeoutRef.current)
      printTimeoutRef.current = null
    }
    if (safetyTimeoutRef.current) {
      clearTimeout(safetyTimeoutRef.current)
      safetyTimeoutRef.current = null
    }
  }, [])

  const triggerWindowPrint = useCallback(() => {
    if (printFiredRef.current) return
    printFiredRef.current = true
    clearTimers()

    const oldTitle = document.title
    const targetTitle = printTitleRef.current
    if (targetTitle) {
      document.title = targetTitle
    }

    const finalize = () => {
      document.title = oldTitle
      setIsPrinting(false)
      setPrintingSingleId(null)
    }

    const onAfterPrint = () => {
      window.removeEventListener('afterprint', onAfterPrint)
      finalize()
    }
    window.addEventListener('afterprint', onAfterPrint)

    window.print()

    setTimeout(() => {
      window.removeEventListener('afterprint', onAfterPrint)
      finalize()
    }, 1200)
  }, [clearTimers])

  const startPrintQueue = useCallback((items: any[], docTitle: string, singleId: string | null = null) => {
    if (!items || items.length === 0) return
    clearTimers()

    activeQueueRef.current = items
    loadedIdsRef.current = new Set()
    printTitleRef.current = docTitle
    printFiredRef.current = false

    setLoadedCount(0)
    setIsPrinting(true)
    setPrintingSingleId(singleId)
    setPrintQueue(items)
    setPrintRunId(prev => prev + 1)

    // Safety fallback caso alguma escala demore muito ou falhe
    const maxWaitMs = Math.min(45000, Math.max(15000, items.length * 2500))
    safetyTimeoutRef.current = setTimeout(() => {
      if (!printFiredRef.current && activeQueueRef.current.length > 0) {
        triggerWindowPrint()
      }
    }, maxWaitMs)
  }, [clearTimers, triggerWindowPrint])

  const handleCancelBatchPrint = useCallback(() => {
    clearTimers()
    printFiredRef.current = true
    activeQueueRef.current = []
    loadedIdsRef.current = new Set()
    setPrintQueue([])
    setLoadedCount(0)
    setIsPrinting(false)
    setPrintingSingleId(null)
  }, [clearTimers])

  const handleBatchItemLoaded = useCallback((id: string) => {
    if (printFiredRef.current) return
    const targetQueue = activeQueueRef.current
    if (!targetQueue || targetQueue.length === 0) return

    if (!loadedIdsRef.current.has(id)) {
      loadedIdsRef.current.add(id)
      setLoadedCount(loadedIdsRef.current.size)
    }

    if (loadedIdsRef.current.size >= targetQueue.length) {
      if (printTimeoutRef.current) clearTimeout(printTimeoutRef.current)
      const delayMs = targetQueue.length > 1 ? 1100 : 900
      printTimeoutRef.current = setTimeout(() => {
        triggerWindowPrint()
      }, delayMs)
    }
  }, [triggerWindowPrint])

  useEffect(() => {
    return () => {
      clearTimers()
    }
  }, [clearTimers])

  useEffect(() => {
    async function load() {
      try {
        const [data, numbers, perms] = await Promise.all([
          getReleasedSchedules(),
          getAllUnitNumbers(),
          allowBatchPrint ? getScalePermissions().catch(() => []) : Promise.resolve([]),
        ])
        setReleases(data)
        setUnitNumbersMap(numbers || {})
        setPermissions(Array.isArray(perms) ? perms : [])

        if (data.length > 0) {
          const qUnitId = searchParams.get('unit')
          const qMonth = searchParams.get('month')
          const qYear = searchParams.get('year')

          if (qUnitId && qMonth && qYear) {
            const monthNum = parseInt(qMonth)
            const yearNum = parseInt(qYear)
            setSelectedMonthYear(`${yearNum}-${monthNum}`)

            const targetRelease = data.find((r: any) =>
              r.unit_id === qUnitId &&
              r.month === monthNum &&
              r.year === yearNum
            )

            if (targetRelease) {
              const fileName = `Escala_${targetRelease.unit_name}_${MONTHS[targetRelease.month - 1]}_${targetRelease.year}`.replace(/\s+/g, '_')
              startPrintQueue([targetRelease], fileName, String(targetRelease.id))
              return
            }
          }

          const now = new Date()
          let targetYear = now.getFullYear()
          let targetMonth = now.getMonth() + 1
          const daysInMonth = new Date(targetYear, targetMonth, 0).getDate()

          if (daysInMonth - now.getDate() <= 10) {
            targetMonth += 1
            if (targetMonth > 12) {
              targetMonth = 1
              targetYear += 1
            }
          }

          const hasTargetMonth = data.some(
            (r: any) => r.year === targetYear && r.month === targetMonth
          )

          if (hasTargetMonth) {
            setSelectedMonthYear(`${targetYear}-${targetMonth}`)
          } else {
            const sorted = [...data].sort((a, b) => {
              if (a.year !== b.year) return b.year - a.year
              return b.month - a.month
            })
            const mostRecent = sorted[0]
            setSelectedMonthYear(`${mostRecent.year}-${mostRecent.month}`)
          }
        }
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [searchParams, allowBatchPrint, startPrintQueue])

  const monthYearOptions = useMemo(() => {
    const options = new Set<string>()
    releases.forEach(r => {
      options.add(`${r.year}-${r.month}`)
    })
    return Array.from(options).sort((a, b) => {
      const [yearA, monthA] = a.split('-').map(Number)
      const [yearB, monthB] = b.split('-').map(Number)
      if (yearA !== yearB) return yearB - yearA
      return monthB - monthA
    })
  }, [releases])

  // Mapeamento Coordenador <-> Unidades (de scale_permissions)
  const { coordinatorMap, unitCoordinatorsMap } = useMemo(() => {
    const cMap = new Map<string, CoordinatorGroup>()
    const uMap = new Map<string, string[]>()
    if (!allowBatchPrint) return { coordinatorMap: cMap, unitCoordinatorsMap: uMap }

    permissions.forEach((p: any) => {
      const nurseId = String(p?.nurse_id || '').trim()
      const unitId = String(p?.unit_id || '').trim()
      const nurseName = String(p?.nurses?.name || '').trim()
      if (!nurseId || !unitId || !nurseName) return

      let group = cMap.get(nurseId)
      if (!group) {
        group = { id: nurseId, name: nurseName, unitIds: new Set<string>() }
        cMap.set(nurseId, group)
      }
      group.unitIds.add(unitId)

      const existingNames = uMap.get(unitId) || []
      if (!existingNames.includes(nurseName)) {
        existingNames.push(nurseName)
        uMap.set(unitId, existingNames)
      }
    })

    return { coordinatorMap: cMap, unitCoordinatorsMap: uMap }
  }, [permissions, allowBatchPrint])

  // Escalas liberadas no mês selecionado (ordenadas por número do setor)
  const monthReleases = useMemo(() => {
    if (!selectedMonthYear) return []
    const [year, month] = selectedMonthYear.split('-').map(Number)
    const list = releases.filter(r => r.year === year && r.month === month)
    list.sort((a, b) => {
      const numA = unitNumbersMap[String(a.unit_id || '')] || ''
      const numB = unitNumbersMap[String(b.unit_id || '')] || ''
      const parsedA = parseInt(numA, 10)
      const parsedB = parseInt(numB, 10)
      const aHas = !isNaN(parsedA)
      const bHas = !isNaN(parsedB)
      if (aHas && bHas && parsedA !== parsedB) return parsedA - parsedB
      if (aHas && !bHas) return -1
      if (!aHas && bHas) return 1
      return String(a.unit_name || '').localeCompare(String(b.unit_name || ''))
    })
    return list
  }, [releases, selectedMonthYear, unitNumbersMap])

  // Coordenadores que possuem pelo menos 1 escala liberada neste mês
  const coordinatorOptions = useMemo(() => {
    if (!allowBatchPrint) return []
    const list: { id: string; name: string; count: number }[] = []
    coordinatorMap.forEach((group) => {
      const count = monthReleases.filter(r => group.unitIds.has(String(r.unit_id || ''))).length
      if (count > 0) {
        list.push({ id: group.id, name: group.name, count })
      }
    })
    list.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    return list
  }, [allowBatchPrint, coordinatorMap, monthReleases])

  const unassignedCount = useMemo(() => {
    if (!allowBatchPrint) return 0
    return monthReleases.filter(r => {
      const names = unitCoordinatorsMap.get(String(r.unit_id || ''))
      return !names || names.length === 0
    }).length
  }, [allowBatchPrint, monthReleases, unitCoordinatorsMap])

  // Escalas visíveis considerando filtro de coordenador (apenas Coordenação Geral)
  const filteredReleases = useMemo(() => {
    if (!allowBatchPrint || selectedCoordinatorId === 'all') return monthReleases
    if (selectedCoordinatorId === '__unassigned__') {
      return monthReleases.filter(r => {
        const names = unitCoordinatorsMap.get(String(r.unit_id || ''))
        return !names || names.length === 0
      })
    }
    const group = coordinatorMap.get(selectedCoordinatorId)
    if (!group) return monthReleases
    return monthReleases.filter(r => group.unitIds.has(String(r.unit_id || '')))
  }, [allowBatchPrint, selectedCoordinatorId, monthReleases, coordinatorMap, unitCoordinatorsMap])

  // Ao trocar de mês, limpa seleção e reseta filtro se coordenador não tiver escala no novo mês
  useEffect(() => {
    setSelectedIds(new Set())
    if (selectedCoordinatorId !== 'all' && selectedCoordinatorId !== '__unassigned__') {
      const stillExists = coordinatorOptions.some(c => c.id === selectedCoordinatorId)
      if (!stillExists) setSelectedCoordinatorId('all')
    }
  }, [selectedMonthYear, coordinatorOptions, selectedCoordinatorId])

  const toggleSelectRelease = (releaseId: string) => {
    if (!allowBatchPrint || isPrinting) return
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(releaseId)) next.delete(releaseId)
      else next.add(releaseId)
      return next
    })
  }

  const allVisibleSelected = useMemo(() => {
    if (!allowBatchPrint || filteredReleases.length === 0) return false
    return filteredReleases.every(r => selectedIds.has(String(r.id)))
  }, [allowBatchPrint, filteredReleases, selectedIds])

  const selectedVisibleReleases = useMemo(() => {
    if (!allowBatchPrint) return []
    return filteredReleases.filter(r => selectedIds.has(String(r.id)))
  }, [allowBatchPrint, filteredReleases, selectedIds])

  const handleToggleSelectAllVisible = () => {
    if (!allowBatchPrint || isPrinting) return
    if (allVisibleSelected) {
      setSelectedIds(prev => {
        const next = new Set(prev)
        filteredReleases.forEach(r => next.delete(String(r.id)))
        return next
      })
    } else {
      setSelectedIds(prev => {
        const next = new Set(prev)
        filteredReleases.forEach(r => next.add(String(r.id)))
        return next
      })
    }
  }

  const handlePrintSingle = (release: any) => {
    if (isPrinting) return
    const fileName = `Escala_${release.unit_name}_${MONTHS[release.month - 1]}_${release.year}`.replace(/\s+/g, '_')
    startPrintQueue([release], fileName, String(release.id))
  }

  const handlePrintSelected = () => {
    if (!allowBatchPrint || isPrinting || selectedVisibleReleases.length === 0) return
    const [year, month] = selectedMonthYear.split('-').map(Number)
    const monthName = MONTHS[(month || 1) - 1] || ''
    const fileName = selectedVisibleReleases.length === 1
      ? `Escala_${selectedVisibleReleases[0].unit_name}_${monthName}_${year}`.replace(/\s+/g, '_')
      : `Escalas_Selecionadas_${selectedVisibleReleases.length}_${monthName}_${year}`.replace(/\s+/g, '_')
    startPrintQueue(selectedVisibleReleases, fileName, null)
  }

  const handlePrintAllVisible = () => {
    if (!allowBatchPrint || isPrinting || filteredReleases.length === 0) return
    const [year, month] = selectedMonthYear.split('-').map(Number)
    const monthName = MONTHS[(month || 1) - 1] || ''
    const coordName = selectedCoordinatorId !== 'all' && selectedCoordinatorId !== '__unassigned__'
      ? (coordinatorMap.get(selectedCoordinatorId)?.name || 'Coordenador')
      : 'Todas'
    const fileName = `Escalas_${coordName}_${monthName}_${year}`.replace(/\s+/g, '_')
    startPrintQueue(filteredReleases, fileName, null)
  }

  const [currentYear, currentMonth] = selectedMonthYear ? selectedMonthYear.split('-').map(Number) : [0, 0]
  const selectedCoordinatorName = selectedCoordinatorId !== 'all' && selectedCoordinatorId !== '__unassigned__'
    ? coordinatorMap.get(selectedCoordinatorId)?.name || ''
    : ''

  return (
    <div className="w-full">
      <div className="print:hidden">
        {/* TOP BAR: MÊS + FILTRO POR COORDENADOR (APENAS COORDENAÇÃO GERAL) + SELETOR DE MÊS */}
        <div className="mb-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            {selectedMonthYear && (
              <span className="bg-blue-50 text-blue-800 px-5 py-2 rounded-full text-sm font-black uppercase tracking-widest shadow-sm border border-blue-200/70">
                {MONTHS[currentMonth - 1]} {currentYear}
              </span>
            )}

            {allowBatchPrint && !loading && monthReleases.length > 0 && (
              <div className="bg-white/95 backdrop-blur px-3.5 py-2 rounded-2xl border border-blue-200/80 shadow-sm flex items-center gap-2.5 hover:border-blue-400 transition-colors">
                <Users className="text-blue-700 shrink-0" size={18} />
                <select
                  value={selectedCoordinatorId}
                  onChange={(e) => {
                    setSelectedCoordinatorId(e.target.value)
                    setSelectedIds(new Set())
                  }}
                  disabled={isPrinting}
                  className="bg-transparent font-bold text-sm text-slate-700 outline-none cursor-pointer max-w-[260px] sm:max-w-[320px] truncate py-0.5"
                  aria-label="Filtrar escalas por coordenador"
                >
                  <option value="all">Todos os coordenadores ({monthReleases.length} escalas)</option>
                  {coordinatorOptions.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.count})
                    </option>
                  ))}
                  {unassignedCount > 0 && (
                    <option value="__unassigned__">Sem coordenador vinculado ({unassignedCount})</option>
                  )}
                </select>
              </div>
            )}
          </div>

          {!loading && releases.length > 0 && (
            <div className="bg-white/90 backdrop-blur p-2 rounded-2xl border border-slate-200/90 shadow-sm flex items-center gap-3 px-4 hover:border-blue-300 transition-colors self-start lg:self-auto">
              <Calendar className="text-blue-700" size={20} />
              <select
                value={selectedMonthYear}
                onChange={(e) => setSelectedMonthYear(e.target.value)}
                disabled={isPrinting}
                className="bg-transparent font-bold text-base text-slate-700 outline-none cursor-pointer min-w-[160px] py-1"
              >
                {monthYearOptions.map(opt => {
                  const [y, m] = opt.split('-').map(Number)
                  return (
                    <option key={opt} value={opt}>
                      {MONTHS[m - 1]} {y}
                    </option>
                  )
                })}
              </select>
            </div>
          )}
        </div>

        {/* BARRA DE IMPRESSÃO EM LOTE — EXCLUSIVA DA COORDENAÇÃO GERAL */}
        {allowBatchPrint && !loading && filteredReleases.length > 0 && (
          <div className="mb-6 bg-gradient-to-r from-blue-50/90 via-blue-50/60 to-sky-50/70 border border-blue-200/80 rounded-2xl px-4 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-sm">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleToggleSelectAllVisible}
                disabled={isPrinting}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-blue-200 text-blue-900 hover:bg-blue-50 text-xs sm:text-sm font-bold shadow-sm transition-all disabled:opacity-50"
              >
                {allVisibleSelected ? (
                  <>
                    <CheckSquare size={16} className="text-blue-700" />
                    Desmarcar todas
                  </>
                ) : (
                  <>
                    <Square size={16} className="text-blue-600" />
                    Selecionar todas ({filteredReleases.length})
                  </>
                )}
              </button>

              <span className="text-xs sm:text-sm font-semibold text-slate-600">
                {selectedVisibleReleases.length > 0 ? (
                  <>
                    <strong className="text-blue-900">{selectedVisibleReleases.length}</strong> de {filteredReleases.length} selecionada(s)
                  </>
                ) : selectedCoordinatorName ? (
                  <>
                    Exibindo <strong className="text-blue-900">{filteredReleases.length}</strong> escala(s) de <strong className="text-blue-900">{selectedCoordinatorName}</strong>
                  </>
                ) : (
                  <>Marque as escalas desejadas ou imprima todas de uma vez</>
                )}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {isPrinting && printQueue.length > 1 ? (
                <div className="flex items-center gap-2.5">
                  <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-blue-700 text-white text-xs sm:text-sm font-black shadow-sm">
                    <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                    <span>Preparando escalas ({loadedCount}/{printQueue.length})...</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCancelBatchPrint}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold transition-colors"
                    title="Cancelar impressão em lote"
                  >
                    <X size={15} />
                    Cancelar
                  </button>
                </div>
              ) : (
                <>
                  {selectedVisibleReleases.length > 0 && (
                    <button
                      type="button"
                      onClick={handlePrintSelected}
                      disabled={isPrinting}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#172f75] via-[#1d4ed8] to-[#2563eb] hover:from-[#13265f] hover:to-[#1d4ed8] text-white text-xs sm:text-sm font-black shadow-sm transition-all active:scale-[0.98] disabled:opacity-50"
                    >
                      <Printer size={16} />
                      <span>Imprimir Selecionadas ({selectedVisibleReleases.length})</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handlePrintAllVisible}
                    disabled={isPrinting}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black shadow-sm transition-all active:scale-[0.98] disabled:opacity-50 ${
                      selectedVisibleReleases.length > 0
                        ? 'bg-white border border-blue-300 text-blue-900 hover:bg-blue-50'
                        : 'bg-gradient-to-r from-[#172f75] via-[#1d4ed8] to-[#0284c7] hover:from-[#13265f] hover:to-[#0369a1] text-white'
                    }`}
                  >
                    <Printer size={16} />
                    <span>
                      {selectedCoordinatorId !== 'all'
                        ? `Imprimir do Coordenador (${filteredReleases.length})`
                        : `Imprimir Todas (${filteredReleases.length})`}
                    </span>
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-slate-500 text-base font-medium">Carregando escalas...</p>
          </div>
        ) : releases.length === 0 ? (
          <div className="text-center py-16 text-slate-400 bg-white/70 backdrop-blur rounded-3xl border border-dashed border-slate-200">
            <FileText size={48} className="mx-auto mb-4 text-slate-300" />
            <p className="text-lg font-medium">Nenhuma escala liberada encontrada.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredReleases.map(release => {
              const releaseIdStr = String(release.id)
              const isChecked = allowBatchPrint && selectedIds.has(releaseIdStr)
              const isGeneratingThis = isPrinting && printingSingleId === releaseIdStr
              const unitCoordNames = allowBatchPrint ? (unitCoordinatorsMap.get(String(release.unit_id || '')) || []) : []

              return (
                <div
                  key={release.id}
                  onClick={allowBatchPrint ? () => toggleSelectRelease(releaseIdStr) : undefined}
                  className={`bg-white/95 backdrop-blur p-4 rounded-2xl border shadow-sm hover:shadow-md transition-all flex items-center justify-between gap-3 group ${
                    allowBatchPrint ? 'cursor-pointer select-none' : ''
                  } ${
                    isChecked || isGeneratingThis
                      ? 'border-blue-500 bg-blue-50/40 ring-2 ring-blue-100'
                      : 'border-slate-200/80 hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {allowBatchPrint && (
                      <div
                        className={`h-5 w-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors ${
                          isChecked
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'bg-white border-slate-300 group-hover:border-blue-400'
                        }`}
                        aria-checked={isChecked}
                        role="checkbox"
                      >
                        {isChecked && (
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="font-black text-sm md:text-base text-slate-900 group-hover:text-blue-900 transition-colors uppercase tracking-tight truncate">
                        {(() => {
                          const num = unitNumbersMap[String(release.unit_id || '')]
                          const title = String(release.unit_name || '')
                          return num ? `${num} - ${title}` : title
                        })()}
                      </h3>
                      <p className="text-slate-500 text-xs font-medium mt-0.5">
                        Liberado em: {release.released_at ? new Date(release.released_at).toLocaleDateString('pt-BR') : '-'}
                      </p>
                      {allowBatchPrint && unitCoordNames.length > 0 && (
                        <p className="text-[11px] font-semibold text-blue-700/85 mt-0.5 truncate">
                          Coord.: {unitCoordNames.join(', ')}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      handlePrintSingle(release)
                    }}
                    disabled={isPrinting}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-black transition-all transform active:scale-95 shadow-sm shrink-0 ${
                      isGeneratingThis
                        ? 'bg-slate-400 cursor-not-allowed'
                        : 'bg-gradient-to-r from-[#1e3a8a] to-[#2563eb] hover:from-[#172f75] hover:to-[#1d4ed8] disabled:opacity-50'
                    }`}
                  >
                    {isGeneratingThis ? (
                      <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></span>
                    ) : (
                      <Download size={18} />
                    )}
                    <span>{isGeneratingThis ? 'GERANDO...' : 'BAIXAR'}</span>
                  </button>
                </div>
              )
            })}

            {filteredReleases.length === 0 && (
              <div className="text-center py-12 text-slate-400 md:col-span-2">
                <p className="text-lg font-medium">Nenhuma escala encontrada para este filtro.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Hidden Print Area (1 ou múltiplas escalas, cada uma em sua própria página) */}
      <div className="hidden print:block bg-white download-print-root">
        {printQueue.map((rel, idx) => (
          <BatchScheduleItem
            key={`${rel.id}-${printRunId}`}
            release={rel}
            portalVariant={portalVariant}
            isLast={idx === printQueue.length - 1}
            onItemLoaded={handleBatchItemLoaded}
            unitNumbersMap={unitNumbersMap}
          />
        ))}
      </div>
    </div>
  )
}
