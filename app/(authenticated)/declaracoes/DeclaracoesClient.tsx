'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import { QRCodeSVG } from 'qrcode.react'
import {
  Search, Printer, FileCheck2, RotateCcw, Trash2, Eye, X, CheckCircle2,
  FileText, Edit3, Clock, ShieldCheck, UserCheck,
} from 'lucide-react'
import { createDeclaration, deleteDeclaration, type ServerDeclaration } from '@/app/actions'
import logoHma from '@/public/logo-hma.png'
import logoPrefeitura from '@/public/logo-prefeitura.png'

interface NurseOption {
  id: string
  name: string
  cpf: string
  role: string
  vinculo: string
  admissionDate: string
  coren: string
  crm: string
}

const MONTHS_PT = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
]

function formatTodayAcailandia(): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Fortaleza',
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    }).formatToParts(new Date())
    const day = Number(parts.find(p => p.type === 'day')?.value)
    const monthIdx = Number(parts.find(p => p.type === 'month')?.value) - 1
    const year = parts.find(p => p.type === 'year')?.value
    if (day && monthIdx >= 0 && monthIdx < 12 && year) {
      return `Açailândia - MA, ${day} de ${MONTHS_PT[monthIdx]} de ${year}`
    }
  } catch (_) { /* fallback */ }
  const now = new Date()
  return `Açailândia - MA, ${now.getDate()} de ${MONTHS_PT[now.getMonth()]} de ${now.getFullYear()}`
}

function formatDateBr(isoDate: string): string {
  if (!isoDate) return ''
  const [y, m, d] = isoDate.slice(0, 10).split('-')
  if (y && m && d) return `${d}/${m}/${y}`
  return ''
}

function formatCpfDisplay(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '')
  if (digits.length === 11) {
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`
  }
  return raw || 'não informado'
}

function buildDefaultDeclarationText(nurse: NurseOption): string {
  const cpfFormatted = formatCpfDisplay(nurse.cpf)
  const roleLabel = (nurse.role || 'Servidor(a)').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim()
  const vinculoPart = nurse.vinculo ? `, sob o vínculo de ${nurse.vinculo}` : ''
  const admBr = formatDateBr(nurse.admissionDate)
  const admPart = admBr ? `, admitido(a) em ${admBr}` : ''

  return `Declaramos, para os devidos fins que se fizerem necessários, que ${nurse.name.toUpperCase()}, inscrito(a) no CPF sob o nº ${cpfFormatted}, exerce a função de ${roleLabel}${vinculoPart}${admPart}, lotado(a) no Hospital Municipal de Açailândia — HMA, unidade vinculada à Secretaria Municipal de Saúde (SEMUS) da Prefeitura Municipal de Açailândia — MA, encontrando-se em pleno exercício de suas atividades.\n\nPor ser expressão da verdade, firmamos a presente declaração.`
}

function escapeHtml(s: string) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export default function DeclaracoesClient({
  nurses,
  initialDeclarations,
  isAdmin,
}: {
  nurses: NurseOption[]
  initialDeclarations: ServerDeclaration[]
  isAdmin: boolean
}) {
  const [declarations, setDeclarations] = useState<ServerDeclaration[]>(initialDeclarations || [])
  const [nurseSearch, setNurseSearch] = useState('')
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [selectedNurse, setSelectedNurse] = useState<NurseOption | null>(null)

  const [docTitle, setDocTitle] = useState('DECLARAÇÃO')
  const [textMode, setTextMode] = useState<'default' | 'custom'>('default')
  const [bodyText, setBodyText] = useState('')
  const [dateLocation, setDateLocation] = useState(() => formatTodayAcailandia())
  const [signerTitle, setSignerTitle] = useState('Coordenação de Recursos Humanos (RH)')
  const [signerOrg, setSignerOrg] = useState('Hospital Municipal de Açailândia — HMA')

  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null)
  const [historySearch, setHistorySearch] = useState('')
  const [viewingDecl, setViewingDecl] = useState<ServerDeclaration | null>(null)
  const [origin, setOrigin] = useState('')

  // QR SVG oculto dedicado para capturar o SVG vetorial exato da declaração a imprimir
  const [printQrTarget, setPrintQrTarget] = useState<ServerDeclaration | null>(null)
  const printQrRef = useRef<HTMLDivElement | null>(null)
  const pickerWrapRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin)
    }
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(t)
  }, [toast])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (pickerWrapRef.current && !pickerWrapRef.current.contains(e.target as Node)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const filteredNurses = useMemo(() => {
    const q = nurseSearch.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    const qDigits = q.replace(/\D/g, '')
    if (!q) return nurses.slice(0, 60)
    return nurses.filter(n => {
      const normName = n.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      const normRole = n.role.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      const cpfDigits = n.cpf.replace(/\D/g, '')
      return normName.includes(q) || normRole.includes(q) || (qDigits.length > 0 && cpfDigits.includes(qDigits))
    }).slice(0, 60)
  }, [nurses, nurseSearch])

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    if (!q) return declarations
    return declarations.filter(d => {
      const hay = `${d.code} ${d.verifyToken} ${d.nurseName} ${d.nurseCpf} ${d.nurseRole} ${d.bodyText}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
      return hay.includes(q)
    })
  }, [declarations, historySearch])

  const handleSelectNurse = (nurse: NurseOption) => {
    setSelectedNurse(nurse)
    setNurseSearch(nurse.name)
    setDropdownOpen(false)
    setTextMode('default')
    setBodyText(buildDefaultDeclarationText(nurse))
  }

  const handleRestoreDefault = () => {
    if (!selectedNurse) return
    setTextMode('default')
    setBodyText(buildDefaultDeclarationText(selectedNurse))
  }

  const openPrintWindow = (decl: ServerDeclaration, qrSvgMarkup: string) => {
    const win = window.open('', '_blank', 'width=900,height=1050')
    if (!win) {
      setToast({ type: 'err', msg: 'Permita pop-ups no navegador para abrir a impressão.' })
      return
    }

    const baseOrigin = origin || window.location.origin
    const verifyUrl = `${baseOrigin}/validar-declaracao/${encodeURIComponent(decl.verifyToken)}`
    const paragraphsHtml = decl.bodyText
      .split(/\n+/)
      .map(p => p.trim())
      .filter(Boolean)
      .map(p => `<p class="body-p">${escapeHtml(p)}</p>`)
      .join('')

    win.document.write(`
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(decl.code)}_${escapeHtml(decl.nurseName.replace(/\s+/g, '_'))}</title>
        <style>
          @page { size: A4 portrait; margin: 16mm 18mm 14mm 18mm; }
          * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          body {
            font-family: 'Segoe UI', Arial, Helvetica, sans-serif;
            color: #0f172a;
            margin: 0;
            padding: 0;
            background: #fff;
          }
          .page {
            width: 100%;
            min-height: 262mm;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
          }
          .header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 16px;
            padding-bottom: 14px;
            border-bottom: 2.5px solid #172f75;
          }
          .header img {
            height: 48px;
            width: auto;
            object-fit: contain;
          }
          .header-center {
            text-align: center;
            flex: 1;
            line-height: 1.35;
          }
          .header-center .l1 { font-size: 12px; font-weight: 800; color: #0f172a; text-transform: uppercase; letter-spacing: 0.4px; }
          .header-center .l2 { font-size: 10.5px; font-weight: 600; color: #334155; text-transform: uppercase; }
          .header-center .l3 { font-size: 11px; font-weight: 800; color: #1d4ed8; text-transform: uppercase; }
          .meta-bar {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-top: 10px;
            font-size: 10.5px;
            color: #475569;
            font-weight: 600;
          }
          .protocol-badge {
            background: #eff6ff;
            border: 1px solid #bfdbfe;
            color: #1e3a8a;
            padding: 3px 10px;
            border-radius: 999px;
            font-weight: 800;
            font-size: 10.5px;
          }
          .content-area {
            flex: 1;
            padding: 28px 6px 20px 6px;
          }
          .doc-title {
            text-align: center;
            font-size: 22px;
            font-weight: 900;
            letter-spacing: 4px;
            color: #172f75;
            margin: 10px 0 34px 0;
            text-transform: uppercase;
          }
          .body-p {
            font-size: 14px;
            line-height: 1.95;
            text-align: justify;
            text-indent: 36px;
            margin: 0 0 18px 0;
            color: #1e293b;
          }
          .date-line {
            margin-top: 38px;
            text-align: right;
            font-size: 13.5px;
            font-weight: 600;
            color: #1e293b;
          }
          .signature-block {
            margin-top: 64px;
            text-align: center;
          }
          .signature-line {
            width: 310px;
            border-top: 1.5px solid #0f172a;
            margin: 0 auto 8px auto;
          }
          .signer-title {
            font-size: 13px;
            font-weight: 800;
            color: #0f172a;
            text-transform: uppercase;
          }
          .signer-org {
            font-size: 11.5px;
            font-weight: 600;
            color: #475569;
            margin-top: 2px;
          }
          .footer-auth {
            margin-top: 30px;
            padding-top: 12px;
            border-top: 1px solid #cbd5e1;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 16px;
          }
          .auth-text {
            font-size: 9.5px;
            color: #475569;
            line-height: 1.5;
          }
          .auth-text strong { color: #0f172a; }
          .auth-code {
            display: inline-block;
            margin-top: 3px;
            font-family: monospace;
            font-size: 10.5px;
            font-weight: 800;
            color: #1e3a8a;
            background: #eff6ff;
            padding: 2px 7px;
            border-radius: 4px;
            border: 1px solid #bfdbfe;
          }
          .qr-box {
            padding: 5px;
            border: 1px solid #cbd5e1;
            border-radius: 8px;
            background: #fff;
            display: flex;
            align-items: center;
            justify-content: center;
          }
        </style>
      </head>
      <body>
        <div class="page">
          <div>
            <div class="header">
              <img src="${escapeHtml(baseOrigin)}/logo-hma.png" alt="HMA" />
              <div class="header-center">
                <div class="l1">Prefeitura Municipal de Açailândia</div>
                <div class="l2">Secretaria Municipal de Saúde — SEMUS</div>
                <div class="l3">Hospital Municipal de Açailândia — HMA</div>
              </div>
              <img src="${escapeHtml(baseOrigin)}/logo-prefeitura.png" alt="Secretaria de Saúde" />
            </div>

            <div class="meta-bar">
              <span class="protocol-badge">Protocolo: ${escapeHtml(decl.code)}</span>
              <span>Emitido em: ${new Date(decl.issuedAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</span>
            </div>

            <div class="content-area">
              <h1 class="doc-title">${escapeHtml(decl.title || 'DECLARAÇÃO')}</h1>
              ${paragraphsHtml}
              <div class="date-line">${escapeHtml(decl.dateLocation)}</div>

              <div class="signature-block">
                <div class="signature-line"></div>
                <div class="signer-title">${escapeHtml(decl.signerTitle)}</div>
                <div class="signer-org">${escapeHtml(decl.signerOrg)}</div>
              </div>
            </div>
          </div>

          <div class="footer-auth">
            <div class="auth-text">
              <strong>Documento emitido eletronicamente pelo Sistema de Gestão do HMA.</strong><br/>
              A autenticidade desta declaração pode ser confirmada apontando a câmera para o QR Code ao lado ou acessando:<br/>
              <span>${escapeHtml(verifyUrl)}</span><br/>
              <span class="auth-code">Código de Verificação: ${escapeHtml(decl.verifyToken)}</span>
            </div>
            <div class="qr-box">${qrSvgMarkup}</div>
          </div>
        </div>
      </body>
      </html>
    `)
    win.document.close()
    setTimeout(() => {
      win.focus()
      win.print()
    }, 450)
  }

  // Dispara a impressão assim que o QR SVG oculto de printQrTarget estiver montado no DOM
  useEffect(() => {
    if (!printQrTarget) return
    const timer = setTimeout(() => {
      const svgEl = printQrRef.current?.querySelector('svg')
      const svgMarkup = svgEl ? svgEl.outerHTML : ''
      openPrintWindow(printQrTarget, svgMarkup)
      setPrintQrTarget(null)
    }, 80)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [printQrTarget])

  const handleEmitAndPrint = async () => {
    if (!selectedNurse) {
      setToast({ type: 'err', msg: 'Selecione o nome do servidor primeiro.' })
      return
    }
    if (!bodyText.trim()) {
      setToast({ type: 'err', msg: 'Digite o texto da declaração.' })
      return
    }
    setSubmitting(true)
    try {
      const res = await createDeclaration({
        nurseId: selectedNurse.id,
        nurseName: selectedNurse.name,
        nurseCpf: selectedNurse.cpf,
        nurseRole: selectedNurse.role,
        nurseVinculo: selectedNurse.vinculo,
        title: docTitle,
        bodyText,
        isCustomText: textMode === 'custom',
        dateLocation,
        signerTitle,
        signerOrg,
      })

      if (res.success && res.declaration) {
        setDeclarations(prev => [res.declaration!, ...prev])
        setToast({ type: 'ok', msg: `Declaração ${res.declaration.code} salva e pronta para impressão!` })
        setPrintQrTarget(res.declaration)
      } else {
        setToast({ type: 'err', msg: res.message || 'Erro ao emitir declaração.' })
      }
    } catch (e: any) {
      setToast({ type: 'err', msg: e?.message || 'Erro inesperado ao emitir declaração.' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (decl: ServerDeclaration) => {
    if (!confirm(`Deseja excluir a declaração ${decl.code} de ${decl.nurseName}?`)) return
    const res = await deleteDeclaration(decl.id)
    if (res.success) {
      setDeclarations(prev => prev.filter(d => d.id !== decl.id))
      if (viewingDecl?.id === decl.id) setViewingDecl(null)
      setToast({ type: 'ok', msg: 'Declaração excluída.' })
    } else {
      setToast({ type: 'err', msg: res.message || 'Erro ao excluir.' })
    }
  }

  const previewVerifyUrl = `${origin || 'https://hma.vercel.app'}/validar-declaracao/PREVIA`

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-[100] rounded-2xl px-4 py-3 shadow-xl border text-xs sm:text-sm font-bold flex items-center gap-2.5 ${
            toast.type === 'ok'
              ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
              : 'bg-red-50 text-red-800 border-red-200'
          }`}
        >
          <CheckCircle2 size={17} className={toast.type === 'ok' ? 'text-emerald-600' : 'text-red-600'} />
          <span>{toast.msg}</span>
        </div>
      )}

      {/* AREA PRINCIPAL: EMISSÃO (ESQUERDA) + PRÉ-VISUALIZAÇÃO A4 (DIREITA) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* FORMULÁRIO DE EMISSÃO */}
        <div className="xl:col-span-5 bg-white/95 rounded-3xl border border-slate-200/80 shadow-[0_4px_20px_rgba(15,23,42,0.04)] p-6 space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-[#172f75] to-[#2563eb] text-white shadow-sm">
              <FileCheck2 size={20} />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 tracking-tight">Nova Declaração</h2>
              <p className="text-xs text-slate-500 font-medium">Selecione o servidor e emita em 1 clique</p>
            </div>
          </div>

          {/* 1. SELECIONAR SERVIDOR */}
          <div ref={pickerWrapRef} className="relative">
            <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
              1. Selecionar Servidor
            </label>
            <div className="relative">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={nurseSearch}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  setNurseSearch(e.target.value)
                  setDropdownOpen(true)
                }}
                placeholder="Digite o nome ou CPF do servidor..."
                className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-200/90 bg-white text-sm font-semibold text-slate-800 focus:outline-none focus:ring-4 focus:ring-blue-500/15 focus:border-blue-500 transition-all"
              />
              {nurseSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setNurseSearch('')
                    setSelectedNurse(null)
                    setBodyText('')
                    setDropdownOpen(true)
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            {dropdownOpen && (
              <div className="absolute z-40 mt-1.5 w-full max-h-64 overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-xl py-1.5 custom-scrollbar">
                {filteredNurses.length === 0 ? (
                  <p className="px-4 py-3 text-xs font-semibold text-slate-400 text-center">Nenhum servidor encontrado.</p>
                ) : (
                  filteredNurses.map(n => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => handleSelectNurse(n)}
                      className={`w-full text-left px-4 py-2.5 hover:bg-blue-50/70 transition-colors flex flex-col border-b border-slate-50 last:border-0 ${
                        selectedNurse?.id === n.id ? 'bg-blue-50' : ''
                      }`}
                    >
                      <span className="text-xs font-extrabold text-slate-900 uppercase">{n.name}</span>
                      <span className="text-[11px] font-medium text-slate-500">
                        {n.role || 'Sem função'}{n.vinculo ? ` • ${n.vinculo}` : ''}{n.cpf ? ` • CPF: ${n.cpf}` : ''}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}

            {selectedNurse && (
              <div className="mt-2.5 rounded-2xl bg-blue-50/70 border border-blue-200/70 px-3.5 py-2.5 flex items-center gap-2.5">
                <UserCheck size={17} className="text-blue-700 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-black text-blue-950 truncate uppercase">{selectedNurse.name}</p>
                  <p className="text-[11px] font-semibold text-blue-800/80 truncate">
                    {selectedNurse.role || '-'}{selectedNurse.vinculo ? ` • ${selectedNurse.vinculo}` : ''} • CPF: {formatCpfDisplay(selectedNurse.cpf)}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* 2. MODO DE TEXTO: PADRÃO OU PERSONALIZADO */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-black uppercase tracking-wider text-slate-700">
                2. Modelo de Texto
              </label>
              <div className="inline-flex p-0.5 rounded-xl bg-slate-100 border border-slate-200/80">
                <button
                  type="button"
                  onClick={() => {
                    setTextMode('default')
                    if (selectedNurse) setBodyText(buildDefaultDeclarationText(selectedNurse))
                  }}
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-[11px] font-bold transition-all ${
                    textMode === 'default'
                      ? 'bg-gradient-to-r from-[#172f75] to-[#2563eb] text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileText size={12} />
                  Texto Padrão
                </button>
                <button
                  type="button"
                  onClick={() => setTextMode('custom')}
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-[11px] font-bold transition-all ${
                    textMode === 'custom'
                      ? 'bg-gradient-to-r from-[#172f75] to-[#2563eb] text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Edit3 size={12} />
                  Personalizado
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Título do Documento</label>
                <input
                  type="text"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 uppercase focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Local e Data</label>
                <input
                  type="text"
                  value={dateLocation}
                  onChange={(e) => setDateLocation(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold text-slate-500">Corpo da Declaração</label>
                {selectedNurse && (
                  <button
                    type="button"
                    onClick={handleRestoreDefault}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:text-blue-900"
                  >
                    <RotateCcw size={11} />
                    Restaurar padrão
                  </button>
                )}
              </div>
              <textarea
                rows={7}
                value={bodyText}
                onChange={(e) => {
                  setBodyText(e.target.value)
                  setTextMode('custom')
                }}
                placeholder="Selecione um servidor acima para preencher automaticamente o texto padrão, ou escreva seu próprio texto personalizado..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-800 leading-relaxed focus:outline-none focus:ring-4 focus:ring-blue-500/15 focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Assinatura (Linha 1)</label>
                <input
                  type="text"
                  value={signerTitle}
                  onChange={(e) => setSignerTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Assinatura (Linha 2)</label>
                <input
                  type="text"
                  value={signerOrg}
                  onChange={(e) => setSignerOrg(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          {/* BOTÃO EMITIR */}
          <button
            type="button"
            onClick={handleEmitAndPrint}
            disabled={submitting || !selectedNurse || !bodyText.trim()}
            className="w-full py-3.5 px-5 rounded-2xl text-white font-black text-sm uppercase tracking-wider shadow-md hover:shadow-lg transition-all active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2.5"
            style={{ backgroundImage: 'linear-gradient(95deg, #172f75 0%, #1d4ed8 50%, #0284c7 100%)' }}
          >
            {submitting ? (
              <>
                <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                Salvando e preparando...
              </>
            ) : (
              <>
                <Printer size={18} />
                Emitir, Salvar e Imprimir Declaração
              </>
            )}
          </button>
        </div>

        {/* PRÉ-VISUALIZAÇÃO DO MODELO OFICIAL (A4) */}
        <div className="xl:col-span-7 bg-white/95 rounded-3xl border border-slate-200/80 shadow-[0_4px_20px_rgba(15,23,42,0.04)] p-5 sm:p-7">
          <div className="flex items-center justify-between mb-4">
            <span className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">
              Pré-visualização do Documento Oficial
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-200/70 px-3 py-1 rounded-full">
              <ShieldCheck size={13} />
              Assinatura RH + QR Code
            </span>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white shadow-inner p-6 sm:p-9 min-h-[540px] flex flex-col justify-between">
            <div>
              {/* Cabeçalho Institucional (mesmo padrão dos relatórios/escalas) */}
              <div className="flex items-center justify-between gap-3 pb-4 border-b-2 border-[#172f75]">
                <Image src={logoHma} alt="HMA" width={120} height={39} className="h-9 sm:h-11 w-auto object-contain shrink-0" />
                <div className="text-center leading-tight flex-1 min-w-0">
                  <p className="text-[10px] sm:text-xs font-extrabold text-slate-900 uppercase">Prefeitura Municipal de Açailândia</p>
                  <p className="text-[9px] sm:text-[10.5px] font-semibold text-slate-600 uppercase">Secretaria Municipal de Saúde — SEMUS</p>
                  <p className="text-[9.5px] sm:text-[11px] font-extrabold text-blue-700 uppercase">Hospital Municipal de Açailândia — HMA</p>
                </div>
                <Image src={logoPrefeitura} alt="Secretaria de Saúde" width={120} height={39} className="h-9 sm:h-11 w-auto object-contain shrink-0" />
              </div>

              <div className="mt-2.5 flex items-center justify-between text-[10.5px] text-slate-500 font-semibold">
                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200 font-extrabold">
                  Protocolo: gerado ao emitir
                </span>
                <span>{textMode === 'custom' ? 'Texto Personalizado' : 'Texto Padrão'}</span>
              </div>

              <h3 className="mt-7 mb-6 text-center text-lg sm:text-xl font-black tracking-[0.22em] text-[#172f75] uppercase">
                {docTitle || 'DECLARAÇÃO'}
              </h3>

              {bodyText.trim() ? (
                <div className="space-y-4 text-xs sm:text-sm text-slate-800 leading-relaxed text-justify">
                  {bodyText.split(/\n+/).map((p, i) => (
                    <p key={i} className="indent-8">
                      {p}
                    </p>
                  ))}
                </div>
              ) : (
                <div className="py-12 text-center text-slate-400 text-sm font-medium border border-dashed border-slate-200 rounded-2xl">
                  Selecione um servidor à esquerda para visualizar a declaração preenchida automaticamente.
                </div>
              )}

              <p className="mt-8 text-right text-xs sm:text-sm font-semibold text-slate-800">
                {dateLocation}
              </p>

              {/* Local para assinatura da Coordenação de RH */}
              <div className="mt-12 text-center">
                <div className="w-64 sm:w-72 border-t border-slate-800 mx-auto mb-1.5" />
                <p className="text-xs font-extrabold text-slate-900 uppercase">{signerTitle}</p>
                <p className="text-[11px] font-semibold text-slate-500">{signerOrg}</p>
              </div>
            </div>

            {/* Rodapé com QR Code de autenticidade */}
            <div className="mt-8 pt-4 border-t border-slate-200 flex items-center justify-between gap-4">
              <div className="text-[10px] text-slate-500 leading-relaxed">
                <p className="font-bold text-slate-700">Documento emitido pelo Sistema de Gestão do HMA.</p>
                <p>Aponte a câmera para o QR Code ao lado para validar a autenticidade desta declaração.</p>
                <span className="inline-block mt-1 font-mono text-[10px] font-extrabold text-blue-800 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                  Código: HMA-XXXXXXXX
                </span>
              </div>
              <div className="p-1.5 rounded-xl border border-slate-200 bg-white shrink-0">
                <QRCodeSVG value={previewVerifyUrl} size={68} level="M" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* HISTÓRICO DE DECLARAÇÕES EMITIDAS */}
      <div className="bg-white/95 rounded-3xl border border-slate-200/80 shadow-[0_4px_20px_rgba(15,23,42,0.04)] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 mb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-200/70">
              <Clock size={19} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                  Declarações Emitidas e Salvas
                </h2>
                <span className="bg-blue-50 text-blue-700 border border-blue-200/70 text-xs px-2.5 py-0.5 rounded-full font-black">
                  {declarations.length}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Todas as declarações emitidas ficam arquivadas e podem ser reimpressas ou validadas pelo QR Code.
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-72">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Buscar servidor, protocolo ou CPF..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 focus:outline-none focus:ring-4 focus:ring-blue-500/15 focus:border-blue-500"
            />
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="text-center py-12 text-slate-400 bg-slate-50/60 rounded-2xl border border-dashed border-slate-200 text-sm font-semibold">
            {declarations.length === 0
              ? 'Nenhuma declaração emitida ainda. Selecione um servidor acima para emitir a primeira.'
              : 'Nenhuma declaração encontrada para essa busca.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-[11px] font-black uppercase tracking-wider border-y border-slate-200/70">
                  <th className="px-4 py-3 text-left">Protocolo / Código</th>
                  <th className="px-4 py-3 text-left">Servidor</th>
                  <th className="px-4 py-3 text-left">Tipo</th>
                  <th className="px-4 py-3 text-left">Emissão</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHistory.map((d) => (
                  <tr key={d.id} className="hover:bg-blue-50/30 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-black text-blue-900 text-xs">{d.code}</div>
                      <div className="font-mono text-[10.5px] text-slate-500">{d.verifyToken}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900 text-xs sm:text-sm uppercase">{d.nurseName}</div>
                      <div className="text-[11px] text-slate-500 font-medium">
                        {d.nurseRole}{d.nurseVinculo && d.nurseVinculo !== '-' ? ` • ${d.nurseVinculo}` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${
                          d.isCustomText
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-blue-50 text-blue-800 border-blue-200'
                        }`}
                      >
                        {d.isCustomText ? 'Personalizado' : 'Padrão'}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-600">
                      <div className="font-semibold">
                        {new Date(d.issuedAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate max-w-[160px]">Por: {d.issuedBy}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingDecl(d)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
                          title="Visualizar"
                        >
                          <Eye size={14} />
                          Ver
                        </button>
                        <button
                          type="button"
                          onClick={() => setPrintQrTarget(d)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-colors"
                          title="Reimprimir / PDF"
                        >
                          <Printer size={14} />
                          Imprimir
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => handleDelete(d)}
                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 hover:text-red-700 transition-colors"
                            title="Excluir"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL VISUALIZAR DECLARAÇÃO SALVA */}
      {viewingDecl && (
        <div className="fixed inset-0 z-[9995] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="relative bg-white w-full max-w-3xl max-h-[90vh] rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
            <div
              className="px-6 py-4 text-white flex items-center justify-between gap-3 shrink-0"
              style={{ backgroundImage: 'linear-gradient(95deg, #172f75 0%, #1d4ed8 55%, #0284c7 100%)' }}
            >
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-100">
                  {viewingDecl.code} • {viewingDecl.verifyToken}
                </p>
                <h3 className="text-base sm:text-lg font-black uppercase truncate">{viewingDecl.nurseName}</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPrintQrTarget(viewingDecl)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-blue-900 hover:bg-blue-50 text-xs font-black shadow-sm"
                >
                  <Printer size={15} />
                  Imprimir / PDF
                </button>
                <button
                  type="button"
                  onClick={() => setViewingDecl(null)}
                  className="h-9 w-9 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 flex items-center justify-center text-white"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-slate-50/50">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
                <div className="flex items-center justify-between gap-3 pb-4 border-b-2 border-[#172f75]">
                  <Image src={logoHma} alt="HMA" width={120} height={39} className="h-10 w-auto object-contain" />
                  <div className="text-center leading-tight flex-1">
                    <p className="text-xs font-extrabold text-slate-900 uppercase">Prefeitura Municipal de Açailândia</p>
                    <p className="text-[10.5px] font-semibold text-slate-600 uppercase">Secretaria Municipal de Saúde — SEMUS</p>
                    <p className="text-[11px] font-extrabold text-blue-700 uppercase">Hospital Municipal de Açailândia — HMA</p>
                  </div>
                  <Image src={logoPrefeitura} alt="Secretaria de Saúde" width={120} height={39} className="h-10 w-auto object-contain" />
                </div>

                <h4 className="my-6 text-center text-xl font-black tracking-[0.22em] text-[#172f75] uppercase">
                  {viewingDecl.title}
                </h4>

                <div className="space-y-4 text-sm text-slate-800 leading-relaxed text-justify">
                  {viewingDecl.bodyText.split(/\n+/).map((p, i) => (
                    <p key={i} className="indent-8">{p}</p>
                  ))}
                </div>

                <p className="mt-8 text-right text-sm font-semibold text-slate-800">{viewingDecl.dateLocation}</p>

                <div className="mt-12 text-center">
                  <div className="w-72 border-t border-slate-800 mx-auto mb-1.5" />
                  <p className="text-xs font-extrabold text-slate-900 uppercase">{viewingDecl.signerTitle}</p>
                  <p className="text-[11px] font-semibold text-slate-500">{viewingDecl.signerOrg}</p>
                </div>

                <div className="mt-8 pt-4 border-t border-slate-200 flex items-center justify-between gap-4">
                  <div className="text-[10.5px] text-slate-500 leading-relaxed">
                    <p className="font-bold text-slate-700">Autenticidade verificável via QR Code</p>
                    <p>Protocolo: <strong>{viewingDecl.code}</strong> • Código: <strong className="font-mono text-blue-800">{viewingDecl.verifyToken}</strong></p>
                  </div>
                  <div className="p-1.5 rounded-xl border border-slate-200 bg-white shrink-0">
                    <QRCodeSVG
                      value={`${origin || 'https://hma.vercel.app'}/validar-declaracao/${encodeURIComponent(viewingDecl.verifyToken)}`}
                      size={72}
                      level="M"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CONTAINER OCULTO PARA GERAR O SVG VETORIAL DO QR CODE NA IMPRESSÃO */}
      {printQrTarget && (
        <div ref={printQrRef} className="fixed -left-[9999px] -top-[9999px] pointer-events-none" aria-hidden="true">
          <QRCodeSVG
            value={`${origin || (typeof window !== 'undefined' ? window.location.origin : '')}/validar-declaracao/${encodeURIComponent(printQrTarget.verifyToken)}`}
            size={84}
            level="M"
          />
        </div>
      )}
    </div>
  )
}
