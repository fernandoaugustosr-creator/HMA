'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { X, Search, ExternalLink, Clock, Printer, UserX, ArrowUpDown, Trash2 } from 'lucide-react'
import Image from 'next/image'
import { deleteNurse } from '@/app/actions'
import logoHma from '@/public/logo-hma.png'
import logoPrefeitura from '@/public/logo-prefeitura.png'
import { printHtmlInHiddenIframe, resolveAssetUrl } from '@/lib/print-html'

export interface UnscheduledStaffRow {
  id: string
  name: string
  cpf: string
  role: string
  roleGroup: 'ENF' | 'TEC' | 'AUX' | 'MED' | 'OUTROS'
  vinculo: string
  isBaixado: boolean
  phone: string
  monthsWithoutSchedule: number | null
  timeWithoutLabel: string
  lastScheduledLabel: string | null
  lastSector: string
}

export interface UnscheduledStaffReportData {
  month: number
  year: number
  totalRegistered: number
  totalScheduled: number
  totalUnscheduled: number
  rows: UnscheduledStaffRow[]
}

const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
]

function escapeHtml(s: string) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function getDurationBadgeClass(months: number | null): string {
  if (months === null) {
    return 'bg-rose-50 text-rose-700 border-rose-200'
  }
  if (months >= 6) {
    return 'bg-red-50 text-red-700 border-red-200'
  }
  if (months >= 2) {
    return 'bg-amber-50 text-amber-800 border-amber-200'
  }
  return 'bg-blue-50 text-blue-700 border-blue-200'
}

export default function UnscheduledStaffReport({
  data,
  monthName,
  year,
  onClose,
  onChangePeriod,
  loadingPeriod = false,
}: {
  data: UnscheduledStaffReportData
  monthName: string
  year: number
  onClose: () => void
  onChangePeriod?: (month: number, year: number) => void
  loadingPeriod?: boolean
}) {
  const [searchTerm, setSearchTerm] = useState('')
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'ENF' | 'TEC' | 'AUX' | 'MED' | 'OUTROS'>('ALL')
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'BAIXADO'>('ACTIVE')
  const [timeFilter, setTimeFilter] = useState<'ALL' | 'NEVER' | '3M' | '6M' | '12M'>('ALL')
  const [sortBy, setSortBy] = useState<'TIME_DESC' | 'NAME_ASC'>('TIME_DESC')
  const [deletedIds, setDeletedIds] = useState<Set<string>>(new Set())
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null)

  useEffect(() => {
    if (!feedback) return
    const t = setTimeout(() => setFeedback(null), 3500)
    return () => clearTimeout(t)
  }, [feedback])

  const remainingRows = useMemo(
    () => data.rows.filter(r => !deletedIds.has(r.id)),
    [data.rows, deletedIds]
  )

  const handleDeleteNurse = async (row: UnscheduledStaffRow) => {
    if (deletingId) return
    const confirmed = window.confirm(
      `Tem certeza que deseja EXCLUIR PERMANENTEMENTE "${row.name}" do banco de dados?\n\nEsta ação removerá o cadastro e não pode ser desfeita.`
    )
    if (!confirmed) return

    setDeletingId(row.id)
    try {
      const res = await deleteNurse(row.id)
      if (res?.success) {
        setDeletedIds(prev => {
          const next = new Set(prev)
          next.add(row.id)
          return next
        })
        setFeedback({ type: 'ok', msg: `${row.name} excluído(a) permanentemente do banco de dados.` })
      } else {
        setFeedback({ type: 'err', msg: res?.message || 'Erro ao excluir servidor.' })
      }
    } catch (e: any) {
      setFeedback({ type: 'err', msg: e?.message || 'Erro inesperado ao excluir servidor.' })
    } finally {
      setDeletingId(null)
    }
  }

  const activeRowsCount = useMemo(
    () => remainingRows.filter(r => !r.isBaixado).length,
    [remainingRows]
  )
  const neverScheduledCount = useMemo(
    () => remainingRows.filter(r => !r.isBaixado && r.monthsWithoutSchedule === null).length,
    [remainingRows]
  )

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    const list = remainingRows.filter(r => {
      if (statusFilter === 'ACTIVE' && r.isBaixado) return false
      if (statusFilter === 'BAIXADO' && !r.isBaixado) return false
      if (roleFilter !== 'ALL' && r.roleGroup !== roleFilter) return false
      if (timeFilter === 'NEVER' && r.monthsWithoutSchedule !== null) return false
      if (timeFilter === '3M' && (r.monthsWithoutSchedule === null || r.monthsWithoutSchedule < 3)) return false
      if (timeFilter === '6M' && (r.monthsWithoutSchedule === null || r.monthsWithoutSchedule < 6)) return false
      if (timeFilter === '12M' && (r.monthsWithoutSchedule === null || r.monthsWithoutSchedule < 12)) return false
      if (q) {
        const normName = r.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        const normRole = r.role.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        const normCpf = r.cpf.replace(/\D/g, '')
        if (!normName.includes(q) && !normRole.includes(q) && !normCpf.includes(q.replace(/\D/g, '') || '__nomatch__')) {
          return false
        }
      }
      return true
    })

    list.sort((a, b) => {
      if (sortBy === 'NAME_ASC') {
        return a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' })
      }
      const sa = a.monthsWithoutSchedule === null ? 999999 : a.monthsWithoutSchedule
      const sb = b.monthsWithoutSchedule === null ? 999999 : b.monthsWithoutSchedule
      if (sb !== sa) return sb - sa
      return a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' })
    })

    return list
  }, [remainingRows, searchTerm, roleFilter, statusFilter, timeFilter, sortBy])

  const yearOptions = useMemo(() => {
    const cur = new Date().getFullYear()
    return [cur - 2, cur - 1, cur, cur + 1, cur + 2]
  }, [])

  const handlePrint = () => {
    const logoHmaUrl = resolveAssetUrl(logoHma.src)
    const logoPrefeituraUrl = resolveAssetUrl(logoPrefeitura.src)
    const rowsHtml = filteredRows.map((r, idx) => `
      <tr>
        <td style="text-align:center;color:#64748b;font-weight:700;">${idx + 1}</td>
        <td style="font-weight:700;color:#0f172a;">${escapeHtml(r.name)}${r.isBaixado ? ' <span style="color:#b45309;font-size:10px;">(BAIXADO)</span>' : ''}</td>
        <td style="font-weight:700;color:${r.monthsWithoutSchedule === null || r.monthsWithoutSchedule >= 6 ? '#b91c1c' : '#1d4ed8'};">
          ${escapeHtml(r.timeWithoutLabel)}
          ${r.lastScheduledLabel ? `<div style="font-size:10px;color:#64748b;font-weight:500;">Última: ${escapeHtml(r.lastScheduledLabel)}${r.lastSector ? ` • ${escapeHtml(r.lastSector)}` : ''}</div>` : ''}
        </td>
        <td>${escapeHtml(r.role)}</td>
        <td>${escapeHtml(r.vinculo)}</td>
        <td>${escapeHtml(r.phone)}</td>
      </tr>
    `).join('')

    const docTitle = `Relatorio_Nao_Escalados_${monthName}_${year}`
    const html = `
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(docTitle)}</title>
        <style>
          @page { size: A4 landscape; margin: 10mm; }
          * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          body { font-family: Arial, sans-serif; color: #0f172a; margin: 0; }
          .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #1d4ed8; padding-bottom: 10px; margin-bottom: 14px; }
          .header img { height: 42px; object-fit: contain; }
          .title-box { text-align: center; }
          .title-box h1 { margin: 0; font-size: 16px; color: #172f75; text-transform: uppercase; }
          .title-box p { margin: 3px 0 0; font-size: 11px; color: #475569; }
          table { width: 100%; border-collapse: collapse; font-size: 11px; }
          th { background: #172f75; color: #fff; text-align: left; padding: 6px 8px; text-transform: uppercase; font-size: 10px; }
          td { border-bottom: 1px solid #e2e8f0; padding: 6px 8px; vertical-align: top; }
          tr:nth-child(even) td { background: #f8fafc; }
        </style>
      </head>
      <body>
        <div class="header">
          <img src="${escapeHtml(logoHmaUrl)}" alt="HMA" />
          <div class="title-box">
            <h1>Relatório de Profissionais Não Escalados</h1>
            <p>Hospital Municipal de Açailândia • Referência: ${escapeHtml(monthName)} / ${year} • Total exibido: ${filteredRows.length}</p>
          </div>
          <img src="${escapeHtml(logoPrefeituraUrl)}" alt="Secretaria de Saúde" />
        </div>
        <table>
          <thead>
            <tr>
              <th style="width:36px;text-align:center;">#</th>
              <th>Profissional</th>
              <th>Tempo sem Escalar</th>
              <th>Função</th>
              <th>Vínculo</th>
              <th>Telefone</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </body>
      </html>
    `
    printHtmlInHiddenIframe(html, docTitle)
  }

  return (
    <div className="fixed inset-0 z-[9995] flex items-center justify-center p-2 sm:p-4 bg-slate-950/60 backdrop-blur-sm">
      <div className="relative bg-white w-full max-w-6xl max-h-[92vh] rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        {/* TOPO AZUL HMA */}
        <div
          className="px-6 py-5 text-white flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0"
          style={{ backgroundImage: 'linear-gradient(95deg, #172f75 0%, #1d4ed8 45%, #2563eb 75%, #0284c7 100%)' }}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="h-11 w-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <UserX size={22} className="text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-blue-100/90">
                HMA • RELATÓRIO DE NÃO ESCALADOS
              </p>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight leading-tight">
                Profissionais Não Escalados — {monthName} {year}
              </h2>
              <p className="text-xs text-blue-100/90 mt-0.5">
                Clique no nome ou em <strong>Abrir Cadastro</strong> para acessar o cadastro do servidor.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onChangePeriod && (
              <div className="flex items-center gap-1.5 bg-white/15 border border-white/25 rounded-xl px-2.5 py-1.5 backdrop-blur-sm">
                <select
                  value={data.month}
                  onChange={(e) => onChangePeriod(Number(e.target.value), data.year)}
                  disabled={loadingPeriod}
                  className="bg-transparent text-white font-bold text-xs outline-none cursor-pointer"
                >
                  {MONTH_NAMES.map((m, idx) => (
                    <option key={m} value={idx + 1} className="text-slate-900">
                      {m}
                    </option>
                  ))}
                </select>
                <select
                  value={data.year}
                  onChange={(e) => onChangePeriod(data.month, Number(e.target.value))}
                  disabled={loadingPeriod}
                  className="bg-transparent text-white font-bold text-xs outline-none cursor-pointer"
                >
                  {yearOptions.map(y => (
                    <option key={y} value={y} className="text-slate-900">
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-blue-900 hover:bg-blue-50 font-black text-xs shadow-sm transition-colors"
            >
              <Printer size={15} />
              Imprimir / PDF
            </button>

            <button
              type="button"
              onClick={onClose}
              className="h-9 w-9 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 flex items-center justify-center text-white transition-colors"
              aria-label="Fechar relatório"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* KPIs RESUMO */}
        <div className="px-6 py-3.5 bg-slate-50/90 border-b border-slate-200/80 grid grid-cols-2 md:grid-cols-4 gap-3 shrink-0">
          <div className="bg-white rounded-2xl border border-slate-200/80 px-4 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total Cadastrados</p>
            <p className="text-xl font-black text-slate-900">{Math.max(0, data.totalRegistered - deletedIds.size)}</p>
          </div>
          <div className="bg-white rounded-2xl border border-emerald-200/70 px-4 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Escalados em {monthName}</p>
            <p className="text-xl font-black text-emerald-700">{data.totalScheduled}</p>
          </div>
          <div className="bg-white rounded-2xl border border-blue-200/80 px-4 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700">Não Escalados (Ativos)</p>
            <p className="text-xl font-black text-blue-800">{activeRowsCount}</p>
          </div>
          <div className="bg-white rounded-2xl border border-rose-200/80 px-4 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-rose-700">Nunca Escalados (Ativos)</p>
            <p className="text-xl font-black text-rose-700">{neverScheduledCount}</p>
          </div>
        </div>

        {feedback && (
          <div
            className={`mx-6 mt-3 px-4 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 shrink-0 ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            <span>{feedback.msg}</span>
            <button type="button" onClick={() => setFeedback(null)} className="opacity-70 hover:opacity-100">
              <X size={14} />
            </button>
          </div>
        )}

        {/* BARRA DE FILTROS */}
        <div className="px-6 py-3.5 bg-white border-b border-slate-100 flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="relative flex-1 min-w-[220px]">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por nome, função ou CPF..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-800 font-medium focus:outline-none focus:ring-4 focus:ring-blue-500/15 focus:border-blue-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm font-bold text-slate-700 bg-white focus:outline-none focus:border-blue-500"
          >
            <option value="ACTIVE">Apenas Ativos ({activeRowsCount})</option>
            <option value="ALL">Todos ({remainingRows.length})</option>
            <option value="BAIXADO">Com Baixa ({remainingRows.length - activeRowsCount})</option>
          </select>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as any)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm font-bold text-slate-700 bg-white focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">Todas as funções</option>
            <option value="ENF">Enfermeiros</option>
            <option value="TEC">Técnicos</option>
            <option value="AUX">Auxiliares</option>
            <option value="MED">Médicos</option>
            <option value="OUTROS">Outros</option>
          </select>

          <select
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value as any)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm font-bold text-slate-700 bg-white focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">Qualquer tempo</option>
            <option value="NEVER">Nunca escalado</option>
            <option value="3M">3+ meses sem escalar</option>
            <option value="6M">6+ meses sem escalar</option>
            <option value="12M">1+ ano sem escalar</option>
          </select>

          <button
            type="button"
            onClick={() => setSortBy(prev => prev === 'TIME_DESC' ? 'NAME_ASC' : 'TIME_DESC')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 text-xs font-bold text-slate-700 hover:text-blue-800 transition-colors"
            title="Alternar ordenação"
          >
            <ArrowUpDown size={14} />
            {sortBy === 'TIME_DESC' ? 'Mais tempo' : 'Nome A–Z'}
          </button>
        </div>

        {/* LISTA DE NÃO ESCALADOS */}
        <div className="flex-1 overflow-y-auto px-6 py-4 bg-slate-50/40 custom-scrollbar">
          {loadingPeriod ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-500">
              <div className="animate-spin rounded-full h-9 w-9 border-b-2 border-blue-600 mb-3" />
              <p className="text-sm font-semibold">Atualizando período...</p>
            </div>
          ) : filteredRows.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-200 text-slate-400">
              <UserX size={40} className="mx-auto mb-3 opacity-40" />
              <p className="text-sm font-semibold text-slate-500">Nenhum profissional encontrado com os filtros atuais.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredRows.map((row, idx) => {
                const editHref = `/servidores?edit=${encodeURIComponent(row.id)}`
                return (
                  <div
                    key={row.id}
                    className="bg-white rounded-2xl border border-slate-200/80 hover:border-blue-300 hover:shadow-sm transition-all px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-black text-slate-400 w-7 shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <a
                          href={editHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-extrabold text-sm sm:text-[15px] text-slate-900 hover:text-blue-700 hover:underline transition-colors uppercase tracking-tight"
                          title="Abrir cadastro do servidor em nova aba"
                        >
                          {row.name}
                        </a>

                        {/* TEMPO SEM ESCALAR NA FRENTE DO NOME */}
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-black px-2.5 py-0.5 rounded-full border ${getDurationBadgeClass(row.monthsWithoutSchedule)}`}
                        >
                          <Clock size={12} />
                          {row.timeWithoutLabel}
                        </span>

                        {row.isBaixado && (
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-300">
                            Baixado
                          </span>
                        )}
                      </div>

                      <div className="mt-1 pl-9 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 font-medium">
                        <span className="font-bold text-slate-700">{row.role}</span>
                        {row.vinculo && row.vinculo !== '-' && (
                          <span className="text-blue-700 font-semibold">{row.vinculo}</span>
                        )}
                        {row.lastScheduledLabel ? (
                          <span>
                            Última escala: <strong className="text-slate-700">{row.lastScheduledLabel}</strong>
                            {row.lastSector ? ` • ${row.lastSector}` : ''}
                          </span>
                        ) : (
                          <span className="text-rose-600/90">Sem registro anterior em escalas</span>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 pl-9 sm:pl-0 flex items-center gap-2">
                      <a
                        href={editHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-600 text-blue-800 hover:text-white border border-blue-200 hover:border-blue-600 text-xs font-black transition-all shadow-sm"
                      >
                        <span>Abrir Cadastro</span>
                        <ExternalLink size={13} />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleDeleteNurse(row)}
                        disabled={deletingId === row.id}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-600 text-red-700 hover:text-white border border-red-200 hover:border-red-600 text-xs font-black transition-all shadow-sm disabled:opacity-50"
                        title="Excluir permanentemente do banco de dados"
                      >
                        {deletingId === row.id ? (
                          <span className="animate-spin h-3.5 w-3.5 border-2 border-current border-t-transparent rounded-full" />
                        ) : (
                          <Trash2 size={13} />
                        )}
                        <span>{deletingId === row.id ? 'Excluindo...' : 'Excluir'}</span>
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* RODAPÉ */}
        <div className="px-6 py-3.5 bg-white border-t border-slate-200/80 flex items-center justify-between gap-3 shrink-0">
          <p className="text-xs font-semibold text-slate-500">
            Exibindo <strong className="text-slate-800">{filteredRows.length}</strong> de {remainingRows.length} profissionais não escalados em {monthName}/{year}.
          </p>
          <div className="hidden sm:flex items-center gap-4 opacity-80">
            <Image src={logoHma} alt="HMA" width={90} height={29} className="h-6 w-auto object-contain" />
            <Image src={logoPrefeitura} alt="Secretaria de Saúde" width={90} height={29} className="h-6 w-auto object-contain" />
          </div>
        </div>
      </div>
    </div>
  )
}
