'use client'

import React, { useMemo, useState } from 'react'
import { X, Printer, Search, Users, Briefcase, UserX, Clock, Calendar } from 'lucide-react'

export interface RegisteredReportNurse {
  id: string
  name: string
  cpf?: string
  role?: string
  roleLabel: string
  vinculoDisplay: string
  workload: string
  birthDateBr: string
  sector?: string
}

type ReportFilterMode = 'ALL' | 'BY_ROLE' | 'NO_ROLE'

function escapeHtml(s: string): string {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function formatCpfDisplay(raw?: string): string {
  const s = String(raw || '').trim()
  if (!s || s.startsWith('TEMP-')) return '—'
  const digits = s.replace(/\D/g, '')
  if (digits.length === 11) {
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`
  }
  return s
}

export default function RegisteredStaffReportModal({
  isOpen,
  onClose,
  nurses,
}: {
  isOpen: boolean
  onClose: () => void
  nurses: RegisteredReportNurse[]
}) {
  const [filterMode, setFilterMode] = useState<ReportFilterMode>('ALL')
  const [selectedRoleLabel, setSelectedRoleLabel] = useState<string>('')
  const [searchText, setSearchText] = useState<string>('')

  const roleGroups = useMemo(() => {
    const counts = new Map<string, number>()
    for (const n of nurses) {
      const hasRole = Boolean(String(n.role || '').trim())
      if (!hasRole) continue
      const label = n.roleLabel || String(n.role).trim()
      counts.set(label, (counts.get(label) || 0) + 1)
    }
    return Array.from(counts.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR', { sensitivity: 'base' }))
  }, [nurses])

  const noRoleCount = useMemo(
    () => nurses.filter((n) => !String(n.role || '').trim()).length,
    [nurses]
  )

  const filteredRows = useMemo(() => {
    let list = nurses
    if (filterMode === 'NO_ROLE') {
      list = list.filter((n) => !String(n.role || '').trim())
    } else if (filterMode === 'BY_ROLE') {
      if (!selectedRoleLabel) return []
      list = list.filter((n) => Boolean(String(n.role || '').trim()) && (n.roleLabel || String(n.role).trim()) === selectedRoleLabel)
    }

    const q = searchText.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    if (q) {
      const qDigits = q.replace(/\D/g, '')
      list = list.filter((n) => {
        const nameNorm = String(n.name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        const roleNorm = String(n.roleLabel || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        const cpfDigits = String(n.cpf || '').replace(/\D/g, '')
        return nameNorm.includes(q) || roleNorm.includes(q) || (qDigits.length > 0 && cpfDigits.includes(qDigits))
      })
    }

    return [...list].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }))
  }, [nurses, filterMode, selectedRoleLabel, searchText])

  const kpis = useMemo(() => {
    const withWorkload = filteredRows.filter((n) => Boolean(n.workload)).length
    const withBirth = filteredRows.filter((n) => Boolean(n.birthDateBr)).length
    const withoutRole = filteredRows.filter((n) => !String(n.role || '').trim()).length
    return { total: filteredRows.length, withWorkload, withBirth, withoutRole }
  }, [filteredRows])

  if (!isOpen) return null

  const filterTitleLabel =
    filterMode === 'ALL'
      ? 'Todos os Servidores Cadastrados'
      : filterMode === 'NO_ROLE'
        ? 'Servidores Sem Função Cadastrada'
        : `Servidores por Função: ${selectedRoleLabel || 'Selecione uma função'}`

  const handleGeneratePdf = () => {
    if (filteredRows.length === 0) return
    const win = window.open('', '_blank', 'width=1100,height=850')
    if (!win) {
      alert('Permita pop-ups no navegador para gerar o PDF do relatório.')
      return
    }

    const origin = window.location.origin
    const nowStr = new Date().toLocaleString('pt-BR', { timeZone: 'America/Fortaleza' })

    const rowsHtml = filteredRows
      .map(
        (n, idx) => `
        <tr>
          <td class="c-idx">${idx + 1}</td>
          <td class="c-name">${escapeHtml(n.name)}</td>
          <td class="c-cpf">${escapeHtml(formatCpfDisplay(n.cpf))}</td>
          <td class="c-role">${escapeHtml(String(n.role || '').trim() ? n.roleLabel : 'Sem função')}</td>
          <td class="c-vinc">${escapeHtml(n.vinculoDisplay || '—')}</td>
          <td class="c-ch">${escapeHtml(n.workload || '—')}</td>
          <td class="c-nasc">${escapeHtml(n.birthDateBr || '—')}</td>
        </tr>`
      )
      .join('')

    const fileTitle = `Relatorio_Servidores_${filterMode === 'BY_ROLE' ? selectedRoleLabel : filterMode}`.replace(/[^a-zA-Z0-9_-]+/g, '_')

    win.document.open()
    win.document.write(`<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(fileTitle)}</title>
  <style>
    @page { size: A4 landscape; margin: 10mm 10mm 12mm 10mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: 'Segoe UI', Arial, Helvetica, sans-serif; color: #0f172a; margin: 0; padding: 0; background: #fff; }
    .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #172f75; padding-bottom: 8px; margin-bottom: 10px; }
    .header-left { display: flex; align-items: center; gap: 12px; }
    .logo-hma { height: 42px; width: auto; object-fit: contain; }
    .logo-semus { height: 42px; width: auto; object-fit: contain; }
    .org-title { font-size: 13px; font-weight: 800; color: #172f75; line-height: 1.25; }
    .org-sub { font-size: 10px; color: #475569; line-height: 1.3; }
    .report-banner { background: linear-gradient(90deg, #172f75 0%, #1d4ed8 60%, #0284c7 100%); color: #fff; padding: 9px 14px; border-radius: 8px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
    .report-title { font-size: 14px; font-weight: 800; letter-spacing: 0.2px; }
    .report-meta { font-size: 10px; opacity: 0.92; text-align: right; }
    .kpis { display: flex; gap: 8px; margin-bottom: 10px; }
    .kpi { flex: 1; border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 10px; background: #f8fafc; }
    .kpi-label { font-size: 9px; font-weight: 700; text-transform: uppercase; color: #64748b; }
    .kpi-val { font-size: 15px; font-weight: 800; color: #172f75; margin-top: 1px; }
    table { width: 100%; border-collapse: collapse; font-size: 10px; }
    thead th { background: #1e3a8a; color: #ffffff; font-weight: 700; text-transform: uppercase; font-size: 9px; letter-spacing: 0.3px; padding: 6px 6px; border: 1px solid #1e3a8a; text-align: left; }
    tbody td { padding: 5px 6px; border: 1px solid #cbd5e1; vertical-align: middle; }
    tbody tr:nth-child(even) td { background: #f8fafc; }
    .c-idx { width: 4%; text-align: center; color: #64748b; font-weight: 700; }
    .c-name { width: 29%; font-weight: 700; color: #0f172a; text-transform: uppercase; }
    .c-cpf { width: 13%; text-align: center; font-family: monospace; font-size: 9.5px; }
    .c-role { width: 20%; font-weight: 600; color: #1e293b; }
    .c-vinc { width: 14%; text-align: center; font-size: 9px; font-weight: 700; color: #1d4ed8; }
    .c-ch { width: 9%; text-align: center; font-weight: 700; color: #0f766e; }
    .c-nasc { width: 11%; text-align: center; font-weight: 600; }
    .footer { margin-top: 10px; padding-top: 6px; border-top: 1px solid #cbd5e1; display: flex; justify-content: space-between; font-size: 9.5px; color: #64748b; }
  </style>
</head>
<body>
  <div class="header">
    <div class="header-left">
      <img src="${origin}/logo-hma.png" alt="HMA" class="logo-hma" />
      <div>
        <div class="org-title">HOSPITAL MUNICIPAL DE AÇAILÂNDIA — HMA</div>
        <div class="org-sub">PREFEITURA MUNICIPAL DE AÇAILÂNDIA · SECRETARIA MUNICIPAL DE SAÚDE / SEMUS</div>
        <div class="org-sub">DEPARTAMENTO DE RECURSOS HUMANOS</div>
      </div>
    </div>
    <img src="${origin}/logo-prefeitura.png" alt="Secretaria de Saúde" class="logo-semus" />
  </div>

  <div class="report-banner">
    <div class="report-title">${escapeHtml(filterTitleLabel)}</div>
    <div class="report-meta">Gerado em: ${escapeHtml(nowStr)}<br/>Total listado: ${filteredRows.length} servidor(es)</div>
  </div>

  <div class="kpis">
    <div class="kpi"><div class="kpi-label">Total Listado</div><div class="kpi-val">${kpis.total}</div></div>
    <div class="kpi"><div class="kpi-label">Com Carga Horária</div><div class="kpi-val">${kpis.withWorkload}</div></div>
    <div class="kpi"><div class="kpi-label">Com Data Nasc.</div><div class="kpi-val">${kpis.withBirth}</div></div>
    <div class="kpi"><div class="kpi-label">Sem Função</div><div class="kpi-val">${kpis.withoutRole}</div></div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="text-align:center;">#</th>
        <th>Nome do Servidor</th>
        <th style="text-align:center;">CPF</th>
        <th>Função / Cargo</th>
        <th style="text-align:center;">Vínculo</th>
        <th style="text-align:center;">Carga Horária</th>
        <th style="text-align:center;">Nascimento</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>

  <div class="footer">
    <span>Sistema de Gestão de Escalas e Servidores — HMA Açailândia/MA</span>
    <span>Total de registros: ${filteredRows.length}</span>
  </div>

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
  }

  return (
    <div className="fixed inset-0 z-[9998] flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
        {/* Cabeçalho HMA Blue */}
        <div
          className="px-6 py-4 text-white flex items-center justify-between gap-4 shrink-0"
          style={{ backgroundImage: 'linear-gradient(95deg, #172f75 0%, #1d4ed8 50%, #0284c7 100%)' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Users size={20} className="text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-widest text-blue-100">
                HMA · SERVIDORES CADASTRADOS
              </p>
              <h3 className="text-lg font-extrabold leading-tight truncate">
                Relatório de Cadastrados
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleGeneratePdf}
              disabled={filteredRows.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-[#172f75] hover:bg-blue-50 text-xs font-extrabold uppercase tracking-wide shadow-sm transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Printer size={15} />
              <span>Gerar PDF ({filteredRows.length})</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-blue-100 hover:text-white hover:bg-white/15 transition-colors"
              title="Fechar"
            >
              <X size={19} />
            </button>
          </div>
        </div>

        {/* Barra de Filtros */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 space-y-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setFilterMode('ALL')
                setSelectedRoleLabel('')
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                filterMode === 'ALL'
                  ? 'bg-[#1d4ed8] text-white border-[#1d4ed8] shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Users size={14} />
              Todos os cadastrados ({nurses.length})
            </button>

            <button
              type="button"
              onClick={() => setFilterMode('BY_ROLE')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                filterMode === 'BY_ROLE'
                  ? 'bg-[#1d4ed8] text-white border-[#1d4ed8] shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Briefcase size={14} />
              Por função/cargo
            </button>

            <button
              type="button"
              onClick={() => {
                setFilterMode('NO_ROLE')
                setSelectedRoleLabel('')
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                filterMode === 'NO_ROLE'
                  ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                  : 'bg-white text-amber-800 border-amber-200 hover:bg-amber-50'
              }`}
            >
              <UserX size={14} />
              Sem função ({noRoleCount})
            </button>

            {filterMode === 'BY_ROLE' && (
              <select
                value={selectedRoleLabel}
                onChange={(e) => setSelectedRoleLabel(e.target.value)}
                className="min-w-[230px] rounded-xl border border-blue-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="">Selecione a função/cargo...</option>
                {roleGroups.map((rg) => (
                  <option key={rg.label} value={rg.label}>
                    {rg.label} ({rg.count})
                  </option>
                ))}
              </select>
            )}

            <div className="relative flex-1 min-w-[200px] ml-auto">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Buscar nome ou CPF..."
                className="w-full rounded-xl border border-slate-300 bg-white pl-8 pr-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          {/* KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="bg-white rounded-xl border border-slate-200 px-3.5 py-2 flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase">Total Listado</span>
              <span className="text-base font-black text-[#172f75]">{kpis.total}</span>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 px-3.5 py-2 flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase inline-flex items-center gap-1">
                <Clock size={12} className="text-emerald-600" /> Carga Horária
              </span>
              <span className="text-base font-black text-emerald-700">{kpis.withWorkload}</span>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 px-3.5 py-2 flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase inline-flex items-center gap-1">
                <Calendar size={12} className="text-blue-600" /> Data Nasc.
              </span>
              <span className="text-base font-black text-blue-700">{kpis.withBirth}</span>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 px-3.5 py-2 flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase">Sem Função</span>
              <span className="text-base font-black text-amber-700">{kpis.withoutRole}</span>
            </div>
          </div>
        </div>

        {/* Tabela de Pré-visualização */}
        <div className="flex-1 overflow-auto">
          {filterMode === 'BY_ROLE' && !selectedRoleLabel ? (
            <div className="py-16 text-center text-sm font-semibold text-slate-500">
              Selecione uma função/cargo acima para listar e gerar o PDF.
            </div>
          ) : filteredRows.length === 0 ? (
            <div className="py-16 text-center text-sm font-semibold text-slate-500">
              Nenhum servidor encontrado para este filtro.
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-100 sticky top-0 z-10 border-b border-slate-200">
                <tr className="text-[11px] font-extrabold uppercase tracking-wide text-slate-600">
                  <th className="px-3 py-2.5 text-center w-12">#</th>
                  <th className="px-3 py-2.5">Nome</th>
                  <th className="px-3 py-2.5 text-center">CPF</th>
                  <th className="px-3 py-2.5">Função / Cargo</th>
                  <th className="px-3 py-2.5 text-center">Vínculo</th>
                  <th className="px-3 py-2.5 text-center">Carga Horária</th>
                  <th className="px-3 py-2.5 text-center">Nascimento</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredRows.map((n, idx) => (
                  <tr key={n.id} className="hover:bg-blue-50/40">
                    <td className="px-3 py-2 text-center text-slate-400 font-bold">{idx + 1}</td>
                    <td className="px-3 py-2 font-bold text-slate-900 uppercase">{n.name}</td>
                    <td className="px-3 py-2 text-center font-mono text-[11px] text-slate-600">{formatCpfDisplay(n.cpf)}</td>
                    <td className="px-3 py-2 font-semibold text-slate-700">
                      {String(n.role || '').trim() ? (
                        n.roleLabel
                      ) : (
                        <span className="inline-flex px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                          Sem função
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-center">
                      <span className="text-[10px] font-bold uppercase text-blue-700">
                        {n.vinculoDisplay || '—'}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-center">
                      {n.workload ? (
                        <span className="inline-flex px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-[11px]">
                          {n.workload}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-center font-semibold text-slate-700">
                      {n.birthDateBr || <span className="text-slate-400">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
