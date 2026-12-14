'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import {
  Printer, ChevronLeft, ChevronRight, Search, X, SlidersHorizontal, AlertCircle, FileSpreadsheet,
} from 'lucide-react'
import logoHma from '@/public/logo-hma.png'

export interface FolhaEmployee {
  id: string
  name: string
  cpf: string
  role: string
  vinculo: string
  workload: string
}

type PrintFilterMode = 'all' | 'by_role' | 'individual' | 'blank'

interface PeriodDay {
  dayStr: string
  monthAbbr: string
  isWeekend: boolean
}

const MONTHS_FULL = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
]

const MONTHS_ABBR = [
  'JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN',
  'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ',
]

const YEARS = [2024, 2025, 2026, 2027, 2028, 2029, 2030]

function buildPeriodInfo(startMonth: number, startYear: number) {
  const endMonth = startMonth === 12 ? 1 : startMonth + 1
  const endYear = startMonth === 12 ? startYear + 1 : startYear
  const lastDayStart = new Date(startYear, startMonth, 0).getDate()

  const days: PeriodDay[] = []

  // Dia 15 até último dia do mês inicial
  for (let d = 15; d <= lastDayStart; d++) {
    const dow = new Date(startYear, startMonth - 1, d).getDay()
    days.push({
      dayStr: String(d).padStart(2, '0'),
      monthAbbr: MONTHS_ABBR[startMonth - 1],
      isWeekend: dow === 0 || dow === 6,
    })
  }

  // Dia 01 até dia 14 do mês seguinte
  for (let d = 1; d <= 14; d++) {
    const dow = new Date(endYear, endMonth - 1, d).getDay()
    days.push({
      dayStr: String(d).padStart(2, '0'),
      monthAbbr: MONTHS_ABBR[endMonth - 1],
      isWeekend: dow === 0 || dow === 6,
    })
  }

  const startAbbr = MONTHS_ABBR[startMonth - 1]
  const endAbbr = MONTHS_ABBR[endMonth - 1]
  const sheetPeriodLabel =
    startYear === endYear
      ? `${startAbbr}/${endAbbr} - ${startYear}`
      : `${startAbbr}/${String(startYear).slice(-2)} - ${endAbbr}/${String(endYear).slice(-2)}`

  const summaryPeriodLabel =
    startYear === endYear
      ? `${MONTHS_FULL[startMonth - 1].toUpperCase()}/${String(startYear).slice(-2)}–${MONTHS_FULL[endMonth - 1].toUpperCase()}/${String(endYear).slice(-2)}`
      : `${MONTHS_FULL[startMonth - 1].toUpperCase()}/${String(startYear).slice(-2)}–${MONTHS_FULL[endMonth - 1].toUpperCase()}/${String(endYear).slice(-2)}`

  return {
    days,
    sheetPeriodLabel,
    summaryPeriodLabel,
    startMonth,
    startYear,
    endMonth,
    endYear,
  }
}

function escapeHtml(s: string): string {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function renderSheetHtml(
  sheet: { name: string; role: string; workload: string },
  period: ReturnType<typeof buildPeriodInfo>,
  lotacao: string,
  localExercicio: string,
  logoUrl: string,
  isLast: boolean
): string {
  const rowsHtml = period.days
    .map(
      (d) => `
      <tr class="${d.isWeekend ? 'weekend-row' : ''}">
        <td class="col-dia">${d.dayStr}</td>
        <td class="col-mes">${d.monthAbbr}</td>
        <td class="col-hr"></td>
        <td class="col-hr"></td>
        <td class="col-ass"></td>
        <td class="col-hr"></td>
        <td class="col-hr"></td>
        <td class="col-ass"></td>
      </tr>`
    )
    .join('')

  return `
    <div class="fif-page${isLast ? ' last-page' : ''}">
      <div class="fif-header">
        <div class="fif-brand-row">
          <img src="${escapeHtml(logoUrl)}" alt="HMA" class="fif-logo" />
          <div class="fif-brand-divider"></div>
          <div class="fif-brand-text">
            <div class="fif-hospital-name">HOSPITAL MUNICIPAL DE AÇAILÂNDIA</div>
            <div class="fif-hospital-addr">Rua João de Deus, s/n, Getat</div>
          </div>
        </div>
        <div class="fif-header-line"></div>
        <div class="fif-dept">DEPARTAMENTO DE RECURSOS HUMANOS</div>
        <div class="fif-title-wrap">
          <span class="fif-title-box">FOLHA INDIVIDUAL DE FREQUÊNCIA</span>
        </div>
      </div>

      <table class="fif-meta-table">
        <colgroup>
          <col style="width: 12%" />
          <col style="width: 50%" />
          <col style="width: 38%" />
        </colgroup>
        <tr>
          <td class="meta-label">Nome:</td>
          <td class="meta-val meta-name">${escapeHtml(sheet.name)}</td>
          <td class="meta-right"><strong>Mês/Ano:</strong> ${escapeHtml(period.sheetPeriodLabel)}</td>
        </tr>
        <tr>
          <td class="meta-label">Cargo:</td>
          <td class="meta-val">${escapeHtml(sheet.role)}</td>
          <td class="meta-right"><strong>Jornada de Trabalho:</strong> ${escapeHtml(sheet.workload)}</td>
        </tr>
        <tr>
          <td class="meta-label">Lotação:</td>
          <td class="meta-val">${escapeHtml(lotacao)}</td>
          <td class="meta-right"><strong>Local de Exercício:</strong> ${escapeHtml(localExercicio)}</td>
        </tr>
      </table>

      <table class="fif-grid-table">
        <colgroup>
          <col style="width: 5.5%" />
          <col style="width: 6.5%" />
          <col style="width: 9.5%" />
          <col style="width: 9.5%" />
          <col style="width: 25%" />
          <col style="width: 9.5%" />
          <col style="width: 9.5%" />
          <col style="width: 25%" />
        </colgroup>
        <thead>
          <tr>
            <th rowspan="3" class="th-dia">Dia</th>
            <th rowspan="3" class="th-mes">Mês</th>
            <th colspan="3" class="th-group">PLANTÃO DIURNO</th>
            <th colspan="3" class="th-group">PLANTÃO NOTURNO</th>
          </tr>
          <tr>
            <th colspan="2" class="th-sub">HORÁRIO</th>
            <th rowspan="2" class="th-ass">ASSINATURA</th>
            <th colspan="2" class="th-sub">HORÁRIO</th>
            <th rowspan="2" class="th-ass">ASSINATURA</th>
          </tr>
          <tr>
            <th class="th-hr">Entrada</th>
            <th class="th-hr">Saída</th>
            <th class="th-hr">Entrada</th>
            <th class="th-hr">Saída</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>

      <div class="fif-footer">
        <div class="fif-resp">
          Assumo total responsabilidade pelas informações desta FIF. Encaminhe-se a unidade de Recursos Humanos.
        </div>
        <div class="fif-sign-row">
          <div class="fif-date-line">Data: ______ / ______ / ___________</div>
          <div class="fif-boss-sign">
            <div class="fif-boss-line"></div>
            <div class="fif-boss-caption">Chefe Imediato (Ass. e Carimbo)</div>
          </div>
        </div>
      </div>
    </div>
  `
}

export default function FolhaDePontoClient({
  employees,
}: {
  employees: FolhaEmployee[]
}) {
  const [startMonth, setStartMonth] = useState<number>(() => new Date().getMonth() + 1)
  const [startYear, setStartYear] = useState<number>(() => new Date().getFullYear())
  const [filterMode, setFilterMode] = useState<PrintFilterMode>('all')
  const [selectedRole, setSelectedRole] = useState<string>('')
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('')
  const [employeeSearch, setEmployeeSearch] = useState<string>('')
  const [employeeDropdownOpen, setEmployeeDropdownOpen] = useState<boolean>(false)

  // Opções avançadas editáveis
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false)
  const [lotacao, setLotacao] = useState<string>('SEMUS – Secretaria Municipal de Saúde')
  const [localExercicio, setLocalExercicio] = useState<string>('HMA')
  const [customWorkload, setCustomWorkload] = useState<string>('')

  const [previewIndex, setPreviewIndex] = useState<number>(0)
  const [printing, setPrinting] = useState<boolean>(false)
  const pickerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setEmployeeDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', onOutsideClick)
    return () => document.removeEventListener('mousedown', onOutsideClick)
  }, [])

  const period = useMemo(() => buildPeriodInfo(startMonth, startYear), [startMonth, startYear])

  // Lista única de funções/cargos com contagem
  const roleGroups = useMemo(() => {
    const counts = new Map<string, number>()
    for (const emp of employees) {
      const r = emp.role || 'Servidor(a)'
      counts.set(r, (counts.get(r) || 0) + 1)
    }
    return Array.from(counts.entries())
      .map(([role, count]) => ({ role, count }))
      .sort((a, b) => a.role.localeCompare(b.role, 'pt-BR', { sensitivity: 'base' }))
  }, [employees])

  // Busca para o modo "Funcionário individual"
  const filteredEmployeesForPicker = useMemo(() => {
    const q = employeeSearch.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    const qDigits = q.replace(/\D/g, '')
    if (!q) return employees.slice(0, 60)
    return employees
      .filter((e) => {
        const nameNorm = e.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        const roleNorm = e.role.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        const cpfDigits = e.cpf.replace(/\D/g, '')
        return nameNorm.includes(q) || roleNorm.includes(q) || (qDigits.length > 0 && cpfDigits.includes(qDigits))
      })
      .slice(0, 60)
  }, [employees, employeeSearch])

  // Folhas resultantes do filtro atual
  const selectedSheets = useMemo((): { id: string; name: string; role: string; workload: string }[] => {
    if (filterMode === 'blank') {
      return [{ id: 'blank', name: '', role: '', workload: customWorkload.trim() }]
    }
    if (filterMode === 'all') {
      return employees.map((e) => ({
        id: e.id,
        name: e.name,
        role: e.role,
        workload: customWorkload.trim() || e.workload || '',
      }))
    }
    if (filterMode === 'by_role') {
      if (!selectedRole) return []
      return employees
        .filter((e) => e.role === selectedRole)
        .map((e) => ({
          id: e.id,
          name: e.name,
          role: e.role,
          workload: customWorkload.trim() || e.workload || '',
        }))
    }
    // individual
    if (!selectedEmployeeId) return []
    const found = employees.find((e) => e.id === selectedEmployeeId)
    if (!found) return []
    return [{
      id: found.id,
      name: found.name,
      role: found.role,
      workload: customWorkload.trim() || found.workload || '',
    }]
  }, [filterMode, employees, selectedRole, selectedEmployeeId, customWorkload])

  useEffect(() => {
    setPreviewIndex(0)
  }, [filterMode, selectedRole, selectedEmployeeId, startMonth, startYear])

  const safePreviewIndex = Math.min(previewIndex, Math.max(0, selectedSheets.length - 1))
  const currentPreviewSheet = selectedSheets[safePreviewIndex] || null

  const handlePrintSheets = () => {
    if (selectedSheets.length === 0) return
    setPrinting(true)

    try {
      const win = window.open('', '_blank', 'width=960,height=1100')
      if (!win) {
        alert('Permita pop-ups no navegador para abrir a impressão das folhas de ponto.')
        setPrinting(false)
        return
      }

      const logoUrl = `${window.location.origin}/logo-hma.png`
      const pagesHtml = selectedSheets
        .map((sheet, idx) =>
          renderSheetHtml(
            sheet,
            period,
            lotacao.trim() || 'SEMUS – Secretaria Municipal de Saúde',
            localExercicio.trim() || 'HMA',
            logoUrl,
            idx === selectedSheets.length - 1
          )
        )
        .join('')

      const docTitle = `Folha_de_Ponto_${period.sheetPeriodLabel.replace(/[\s/]+/g, '_')}`

      win.document.open()
      win.document.write(`<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(docTitle)}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 8mm 10mm 8mm 10mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #0f172a;
      font-family: Arial, Helvetica, sans-serif;
    }
    .fif-page {
      width: 100%;
      page-break-after: always;
      break-after: page;
    }
    .fif-page.last-page {
      page-break-after: auto;
      break-after: auto;
    }
    .fif-header {
      margin-bottom: 6px;
    }
    .fif-brand-row {
      display: flex;
      align-items: center;
      gap: 12px;
      padding-bottom: 5px;
    }
    .fif-logo {
      height: 44px;
      width: auto;
      object-fit: contain;
    }
    .fif-brand-divider {
      width: 1.5px;
      height: 38px;
      background: #1d4e89;
      flex-shrink: 0;
    }
    .fif-brand-text {
      display: flex;
      flex-direction: column;
      justify-content: center;
    }
    .fif-hospital-name {
      font-size: 20px;
      font-weight: 900;
      color: #16447c;
      letter-spacing: 0.2px;
      line-height: 1.1;
    }
    .fif-hospital-addr {
      font-size: 10px;
      font-weight: 700;
      color: #1d4e89;
      margin-top: 2px;
    }
    .fif-header-line {
      height: 1.5px;
      background: #1d4e89;
      width: 100%;
      margin-bottom: 5px;
    }
    .fif-dept {
      text-align: center;
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.4px;
      color: #1e293b;
      margin-bottom: 5px;
    }
    .fif-title-wrap {
      text-align: center;
      margin-bottom: 6px;
    }
    .fif-title-box {
      display: inline-block;
      border: 1px solid #334155;
      padding: 2px 10px;
      font-family: Georgia, 'Times New Roman', serif;
      font-size: 15.5px;
      font-weight: 700;
      letter-spacing: 0.4px;
      color: #0f172a;
    }
    .fif-meta-table {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
      font-size: 11px;
    }
    .fif-meta-table td {
      border: 1px solid #334155;
      padding: 3px 6px;
      vertical-align: middle;
      height: 21px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .meta-label {
      font-weight: 700;
      color: #0f172a;
    }
    .meta-val {
      color: #0f172a;
    }
    .meta-name {
      font-weight: 700;
      text-transform: uppercase;
    }
    .meta-right {
      color: #0f172a;
    }
    .fif-grid-table {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
      margin-top: -1px;
    }
    .fif-grid-table th,
    .fif-grid-table td {
      border: 1px solid #334155;
      text-align: center;
      vertical-align: middle;
    }
    .fif-grid-table th {
      font-size: 10.5px;
      font-weight: 700;
      color: #0f172a;
      padding: 2px 3px;
      background: #ffffff;
      line-height: 1.15;
    }
    .fif-grid-table .th-mes {
      font-weight: 600;
      font-size: 10px;
    }
    .fif-grid-table .th-hr {
      font-size: 10px;
      padding: 2px;
    }
    .fif-grid-table tbody td {
      height: 20.5px;
      padding: 1px 3px;
      font-size: 11px;
      line-height: 1;
    }
    .fif-grid-table tbody tr.weekend-row td {
      background-color: #b4c6e7 !important;
    }
    .col-dia {
      font-weight: 700;
      font-size: 11.5px;
      color: #0f172a;
    }
    .col-mes {
      font-size: 9.5px;
      font-weight: 600;
      color: #1e293b;
      letter-spacing: 0.2px;
    }
    .fif-footer {
      margin-top: 12px;
      font-size: 10.5px;
      color: #0f172a;
    }
    .fif-resp {
      margin-bottom: 18px;
      padding-left: 16px;
    }
    .fif-sign-row {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      padding: 0 16px;
    }
    .fif-date-line {
      font-size: 11px;
      color: #0f172a;
      padding-bottom: 12px;
    }
    .fif-boss-sign {
      width: 44%;
      text-align: center;
    }
    .fif-boss-line {
      border-top: 1px solid #0f172a;
      margin-bottom: 3px;
    }
    .fif-boss-caption {
      font-size: 11px;
      color: #0f172a;
    }
  </style>
</head>
<body>
  ${pagesHtml}
  <script>
    window.onload = function() {
      setTimeout(function() {
        window.focus();
        window.print();
      }, 350);
    };
  </script>
</body>
</html>`)
      win.document.close()
    } finally {
      setTimeout(() => setPrinting(false), 500)
    }
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Card de Filtros e Impressão (padrão executivo HMA Blue) */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-black uppercase tracking-widest text-blue-700">
              Folha Individual de Frequência (FIF)
            </p>
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
              Configuração e Impressão
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Período oficial do dia 15 ao dia 14 do mês seguinte, com sábados e domingos destacados automaticamente.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-colors ${
                showAdvanced
                  ? 'bg-blue-50 border-blue-300 text-blue-800'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
              title="Personalizar Lotação, Local de Exercício ou Jornada"
            >
              <SlidersHorizontal size={15} />
              <span>Campos fixos</span>
            </button>

            <button
              type="button"
              onClick={handlePrintSheets}
              disabled={selectedSheets.length === 0 || printing}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#172f75] via-[#1d4ed8] to-[#2563eb] hover:from-[#13265f] hover:to-[#1d4ed8] text-white text-sm font-bold shadow-sm transition-all disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Printer size={17} />
              <span>
                {printing
                  ? 'Preparando...'
                  : selectedSheets.length === 1
                    ? 'Imprimir folha'
                    : `Imprimir folhas (${selectedSheets.length})`}
              </span>
            </button>
          </div>
        </div>

        {/* Linha de Filtros */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-1">
          {/* Mês inicial */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Mês inicial
            </label>
            <select
              value={startMonth}
              onChange={(e) => setStartMonth(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            >
              {MONTHS_FULL.map((m, idx) => (
                <option key={m} value={idx + 1}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* Ano inicial */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Ano inicial
            </label>
            <select
              value={startYear}
              onChange={(e) => setStartYear(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            >
              {YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          {/* Modo de Impressão */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Imprimir
            </label>
            <select
              value={filterMode}
              onChange={(e) => {
                const next = e.target.value as PrintFilterMode
                setFilterMode(next)
                if (next !== 'by_role') setSelectedRole('')
                if (next !== 'individual') {
                  setSelectedEmployeeId('')
                  setEmployeeSearch('')
                }
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            >
              <option value="all">Todos os funcionários</option>
              <option value="by_role">Por função/cargo</option>
              <option value="individual">Funcionário individual</option>
              <option value="blank">Folha em branco (modelo)</option>
            </select>
          </div>

          {/* 4º Campo Dinâmico */}
          {filterMode === 'by_role' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Função/cargo
              </label>
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              >
                <option value="">Selecione...</option>
                {roleGroups.map((rg) => (
                  <option key={rg.role} value={rg.role}>
                    {rg.role} ({rg.count})
                  </option>
                ))}
              </select>
            </div>
          )}

          {filterMode === 'individual' && (
            <div ref={pickerRef} className="relative">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Funcionário
              </label>
              <div className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={employeeSearch}
                  onFocus={() => setEmployeeDropdownOpen(true)}
                  onChange={(e) => {
                    setEmployeeSearch(e.target.value)
                    setEmployeeDropdownOpen(true)
                    if (selectedEmployeeId) setSelectedEmployeeId('')
                  }}
                  placeholder="Buscar por nome ou CPF..."
                  className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-8 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
                {(employeeSearch || selectedEmployeeId) && (
                  <button
                    type="button"
                    onClick={() => {
                      setEmployeeSearch('')
                      setSelectedEmployeeId('')
                      setEmployeeDropdownOpen(true)
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-700"
                    title="Limpar busca"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              {employeeDropdownOpen && (
                <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl z-40 max-h-64 overflow-y-auto divide-y divide-slate-100">
                  {filteredEmployeesForPicker.length === 0 ? (
                    <div className="px-3.5 py-3 text-xs text-slate-500 text-center">
                      Nenhum servidor encontrado.
                    </div>
                  ) : (
                    filteredEmployeesForPicker.map((emp) => (
                      <button
                        key={emp.id}
                        type="button"
                        onClick={() => {
                          setSelectedEmployeeId(emp.id)
                          setEmployeeSearch(emp.name)
                          setEmployeeDropdownOpen(false)
                        }}
                        className={`w-full text-left px-3.5 py-2.5 hover:bg-blue-50/70 transition-colors flex flex-col ${
                          emp.id === selectedEmployeeId ? 'bg-blue-50' : ''
                        }`}
                      >
                        <span className="text-xs font-bold text-slate-900 uppercase truncate">{emp.name}</span>
                        <span className="text-[11px] text-slate-500 truncate">
                          {emp.role}{emp.cpf ? ` · CPF ${emp.cpf}` : ''}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Opções avançadas de cabeçalho (opcionais) */}
        {showAdvanced && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">
                Lotação
              </label>
              <input
                type="text"
                value={lotacao}
                onChange={(e) => setLotacao(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">
                Local de Exercício
              </label>
              <input
                type="text"
                value={localExercicio}
                onChange={(e) => setLocalExercicio(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">
                Jornada de Trabalho (opcional)
              </label>
              <input
                type="text"
                value={customWorkload}
                onChange={(e) => setCustomWorkload(e.target.value)}
                placeholder="Ex: 12x36, 40h (vazio = padrão cadastro)"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>
        )}

        {/* Rodapé de contagem */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs font-semibold text-slate-600">
          <div className="flex items-center gap-2">
            <FileSpreadsheet size={15} className="text-blue-700" />
            <span>
              <strong className="text-slate-900">{selectedSheets.length}</strong> folha(s) selecionada(s) ·{' '}
              <span className="text-blue-800 font-bold">{period.summaryPeriodLabel}</span>{' '}
              <span className="text-slate-400">
                (15/{String(period.startMonth).padStart(2, '0')}/{period.startYear} a 14/{String(period.endMonth).padStart(2, '0')}/{period.endYear})
              </span>
            </span>
          </div>

          {selectedSheets.length > 1 && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-500">Pré-visualização:</span>
              <button
                type="button"
                onClick={() => setPreviewIndex((i) => Math.max(0, i - 1))}
                disabled={safePreviewIndex <= 0}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-40 transition-colors"
                title="Folha anterior"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="text-xs font-bold text-slate-800 min-w-[78px] text-center">
                {safePreviewIndex + 1} / {selectedSheets.length}
              </span>
              <button
                type="button"
                onClick={() => setPreviewIndex((i) => Math.min(selectedSheets.length - 1, i + 1))}
                disabled={safePreviewIndex >= selectedSheets.length - 1}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-40 transition-colors"
                title="Próxima folha"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Aviso quando filtro ainda sem funcionários selecionados */}
      {!currentPreviewSheet ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 px-5 py-4 flex items-center gap-3 text-sm font-semibold text-amber-900">
          <AlertCircle size={18} className="text-amber-600 shrink-0" />
          <span>Selecione um filtro com funcionários para visualizar e imprimir as folhas de ponto.</span>
        </div>
      ) : (
        /* Pré-visualização fiel ao modelo oficial A4 HMA */
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-md p-5 sm:p-8 overflow-x-auto">
          <div className="min-w-[720px] max-w-[820px] mx-auto bg-white text-slate-900">
            {/* Cabeçalho Oficial HMA */}
            <div className="flex items-center gap-3.5 pb-2">
              <Image
                src={logoHma}
                alt="Hospital Municipal de Açailândia"
                width={155}
                height={52}
                className="h-12 w-auto object-contain"
                priority
              />
              <div className="w-[1.5px] h-10 bg-[#1d4e89] shrink-0" />
              <div>
                <h3 className="text-[22px] font-black text-[#16447c] leading-tight tracking-tight">
                  HOSPITAL MUNICIPAL DE AÇAILÂNDIA
                </h3>
                <p className="text-[11px] font-bold text-[#1d4e89]">
                  Rua João de Deus, s/n, Getat
                </p>
              </div>
            </div>

            <div className="h-[1.5px] bg-[#1d4e89] w-full mb-1.5" />

            <p className="text-center text-[11px] font-semibold tracking-wide text-slate-800 mb-1.5">
              DEPARTAMENTO DE RECURSOS HUMANOS
            </p>

            <div className="text-center mb-2.5">
              <span className="inline-block border border-slate-700 px-3 py-0.5 font-serif text-[17px] font-bold tracking-wide text-slate-900">
                FOLHA INDIVIDUAL DE FREQUÊNCIA
              </span>
            </div>

            {/* Tabela de Metadados */}
            <table className="w-full border-collapse table-fixed text-[12px]">
              <colgroup>
                <col style={{ width: '12%' }} />
                <col style={{ width: '50%' }} />
                <col style={{ width: '38%' }} />
              </colgroup>
              <tbody>
                <tr>
                  <td className="border border-slate-700 px-2 py-1 font-bold">Nome:</td>
                  <td className="border border-slate-700 px-2 py-1 font-bold uppercase truncate">
                    {currentPreviewSheet.name}
                  </td>
                  <td className="border border-slate-700 px-2 py-1 truncate">
                    <strong>Mês/Ano:</strong> {period.sheetPeriodLabel}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-700 px-2 py-1 font-bold">Cargo:</td>
                  <td className="border border-slate-700 px-2 py-1 truncate">
                    {currentPreviewSheet.role}
                  </td>
                  <td className="border border-slate-700 px-2 py-1 truncate">
                    <strong>Jornada de Trabalho:</strong> {currentPreviewSheet.workload}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-700 px-2 py-1 font-bold">Lotação:</td>
                  <td className="border border-slate-700 px-2 py-1 truncate">
                    {lotacao || 'SEMUS – Secretaria Municipal de Saúde'}
                  </td>
                  <td className="border border-slate-700 px-2 py-1 truncate">
                    <strong>Local de Exercício:</strong> {localExercicio || 'HMA'}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Tabela Principal Dia 15 -> Dia 14 */}
            <table className="w-full border-collapse table-fixed -mt-[1px] text-center">
              <colgroup>
                <col style={{ width: '5.5%' }} />
                <col style={{ width: '6.5%' }} />
                <col style={{ width: '9.5%' }} />
                <col style={{ width: '9.5%' }} />
                <col style={{ width: '25%' }} />
                <col style={{ width: '9.5%' }} />
                <col style={{ width: '9.5%' }} />
                <col style={{ width: '25%' }} />
              </colgroup>
              <thead>
                <tr>
                  <th rowSpan={3} className="border border-slate-700 text-[11.5px] font-bold py-1">
                    Dia
                  </th>
                  <th rowSpan={3} className="border border-slate-700 text-[11px] font-semibold py-1">
                    Mês
                  </th>
                  <th colSpan={3} className="border border-slate-700 text-[11.5px] font-bold py-1">
                    PLANTÃO DIURNO
                  </th>
                  <th colSpan={3} className="border border-slate-700 text-[11.5px] font-bold py-1">
                    PLANTÃO NOTURNO
                  </th>
                </tr>
                <tr>
                  <th colSpan={2} className="border border-slate-700 text-[11px] font-bold py-0.5">
                    HORÁRIO
                  </th>
                  <th rowSpan={2} className="border border-slate-700 text-[11px] font-bold py-0.5">
                    ASSINATURA
                  </th>
                  <th colSpan={2} className="border border-slate-700 text-[11px] font-bold py-0.5">
                    HORÁRIO
                  </th>
                  <th rowSpan={2} className="border border-slate-700 text-[11px] font-bold py-0.5">
                    ASSINATURA
                  </th>
                </tr>
                <tr>
                  <th className="border border-slate-700 text-[10.5px] font-bold py-0.5">Entrada</th>
                  <th className="border border-slate-700 text-[10.5px] font-bold py-0.5">Saída</th>
                  <th className="border border-slate-700 text-[10.5px] font-bold py-0.5">Entrada</th>
                  <th className="border border-slate-700 text-[10.5px] font-bold py-0.5">Saída</th>
                </tr>
              </thead>
              <tbody>
                {period.days.map((d, idx) => (
                  <tr
                    key={`${d.monthAbbr}-${d.dayStr}-${idx}`}
                    style={d.isWeekend ? { backgroundColor: '#b4c6e7' } : undefined}
                  >
                    <td className="border border-slate-700 h-[23px] text-[12px] font-bold">
                      {d.dayStr}
                    </td>
                    <td className="border border-slate-700 h-[23px] text-[10.5px] font-semibold text-slate-800">
                      {d.monthAbbr}
                    </td>
                    <td className="border border-slate-700 h-[23px]" />
                    <td className="border border-slate-700 h-[23px]" />
                    <td className="border border-slate-700 h-[23px]" />
                    <td className="border border-slate-700 h-[23px]" />
                    <td className="border border-slate-700 h-[23px]" />
                    <td className="border border-slate-700 h-[23px]" />
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Rodapé Oficial */}
            <div className="mt-4 px-4 text-[11.5px] text-slate-900">
              <p className="mb-6">
                Assumo total responsabilidade pelas informações desta FIF. Encaminhe-se a unidade de Recursos Humanos.
              </p>
              <div className="flex items-end justify-between gap-6">
                <div className="pb-3 font-medium">
                  Data: ______ / ______ / ___________
                </div>
                <div className="w-[45%] text-center">
                  <div className="border-t border-slate-900 mb-1" />
                  <p className="text-[11.5px]">Chefe Imediato (Ass. e Carimbo)</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
