'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Shield, X, Save, Loader2, Crown, Building2, Users, UserCheck, Search, UserPlus,
  LayoutDashboard, CalendarCheck2, Users2, Repeat2, CalendarRange, ClipboardList,
  Download, ShieldCheck, History, ArrowLeftRight, FileBarChart, FileSpreadsheet,
  Sparkles, Settings, UserX, RotateCcw, FileCheck2, Lock,
} from 'lucide-react'
import type { SidebarMenuItemId, SidebarReportItemId, MenuAccessLevel, SidebarMenuPermissions } from '@/lib/sidebar-menu-items'
import { SIDEBAR_MENU_ITEMS } from '@/lib/sidebar-menu-items'
import { getSidebarPermissions, saveSidebarPermissions, getUsersForPermissionsPicker } from '@/app/actions'

interface PickerUser {
  id: string
  name: string
  cpf: string
  role: string
}

interface LocalSidebarPermCfg {
  items: Record<string, MenuAccessLevel>
  reports: {
    management: MenuAccessLevel
    scheduled: MenuAccessLevel
    unscheduled: MenuAccessLevel
  }
  selectedUsers: {
    items: Record<string, string[]>
    reports: Record<string, string[]>
  }
  updatedAt?: string
  updatedBy?: string
}

interface SidebarPermissionModalProps {
  open: boolean
  onClose: () => void
}

const LEVELS: {
  id: MenuAccessLevel
  shortLabel: string
  label: string
  Icon: any
  activePill: string
  badgeClass: string
  dotColor: string
}[] = [
  {
    id: 'EVERYONE',
    shortLabel: 'Todos',
    label: 'Todos os usuários',
    Icon: Users,
    activePill: 'bg-gradient-to-r from-sky-500 to-cyan-500 text-white shadow-sm',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200/80',
    dotColor: 'bg-sky-500',
  },
  {
    id: 'COORD_SETOR',
    shortLabel: 'Coord. + Geral',
    label: 'Coordenadores + Geral',
    Icon: Building2,
    activePill: 'bg-gradient-to-r from-[#172f75] to-[#2563eb] text-white shadow-sm',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200/80',
    dotColor: 'bg-blue-600',
  },
  {
    id: 'COORD_GERAL_ONLY',
    shortLabel: 'Coord. Geral',
    label: 'Somente Coord. Geral',
    Icon: Crown,
    activePill: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200/80',
    dotColor: 'bg-amber-500',
  },
  {
    id: 'SELECTED_USERS',
    shortLabel: 'Selecionados',
    label: 'Somente Selecionados',
    Icon: UserCheck,
    activePill: 'bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-sm',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
    dotColor: 'bg-emerald-500',
  },
]

const ITEM_DESCRIPTIONS: Record<string, string> = {
  dashboard: 'Painel inicial, plantões do dia e aniversariantes',
  escala: 'Grade mensal, edição e publicação de escalas',
  servidores: 'Cadastro, vínculos e histórico dos profissionais',
  folha_ponto: 'Folha Individual de Frequência (período dia 15 ao dia 14)',
  declaracoes: 'Emissão e arquivo de declarações com QR Code',
  relatorios: 'Acesso ao menu principal de relatórios',
  permultas: 'Gestão de solicitações de permutas',
  coordenacao: 'Faltas, pagamentos e gestão de coordenações',
  logs: 'Histórico de acessos e auditoria de login',
  trocas: 'Acompanhamento de trocas entre servidores',
  folgas: 'Cadastro e aprovação de folgas',
  downloads: 'Consulta e impressão de escalas liberadas',
  frases: 'Frases motivacionais exibidas ao entrar',
  permissoes_menu: 'Controle de visibilidade do menu lateral',
  cancelar_escala_passada: 'Permite cancelar liberação de escalas de meses anteriores (com senha)',
  management: 'Indicadores gerenciais por setor e vínculo',
  scheduled: 'Lista detalhada de profissionais escalados',
  unscheduled: 'Profissionais sem escala e tempo de inatividade',
}

const ICONS_BY_ID: Record<string, any> = {
  dashboard: LayoutDashboard,
  escala: CalendarCheck2,
  servidores: Users2,
  folha_ponto: ClipboardList,
  declaracoes: FileCheck2,
  relatorios: FileBarChart,
  permultas: Repeat2,
  coordenacao: ShieldCheck,
  logs: History,
  trocas: ArrowLeftRight,
  folgas: CalendarRange,
  downloads: Download,
  frases: Sparkles,
  permissoes_menu: Settings,
  cancelar_escala_passada: Lock,
  management: FileBarChart,
  scheduled: FileSpreadsheet,
  unscheduled: UserX,
}

const HMA_HEADER_GRADIENT = 'linear-gradient(95deg, #172f75 0%, #1d4ed8 45%, #2563eb 75%, #0284c7 100%)'

interface PermissionRowCardProps {
  id: string
  label: string
  Icon: any
  level: MenuAccessLevel
  onChange: (v: MenuAccessLevel) => void
  selectedIds: string[]
  usersById: Map<string, PickerUser>
  onOpenUserPicker: () => void
  onRemoveUser: (userId: string) => void
  isReport?: boolean
}

function PermissionRowCard({
  id,
  label,
  Icon,
  level,
  onChange,
  selectedIds,
  usersById,
  onOpenUserPicker,
  onRemoveUser,
  isReport = false,
}: PermissionRowCardProps) {
  const isPermissoesMenuItem = id === 'permissoes_menu'
  const isPastCancelItem = id === 'cancelar_escala_passada'
  const isOwnerLockedItem = isPermissoesMenuItem || isPastCancelItem
  const effectiveLevel: MenuAccessLevel = isOwnerLockedItem ? 'SELECTED_USERS' : level
  const activeLevelDef = LEVELS.find(l => l.id === effectiveLevel) || LEVELS[2]

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:border-blue-300/90 hover:shadow-[0_8px_24px_rgba(23,47,117,0.07)] transition-all duration-200 flex flex-col gap-3.5">
      {/* Linha superior: Ícone + Nome + Descrição + Status */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0 text-white shadow-sm"
            style={{
              backgroundImage: isReport
                ? 'linear-gradient(135deg, #0369a1 0%, #2563eb 100%)'
                : isOwnerLockedItem
                  ? 'linear-gradient(135deg, #059669 0%, #0d9488 100%)'
                  : 'linear-gradient(135deg, #172f75 0%, #2563eb 100%)',
            }}
          >
            <Icon size={19} strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-[15px] font-extrabold text-slate-900 leading-tight truncate">
                {label}
              </h4>
              {isReport && (
                <span className="text-[9.5px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200/70">
                  Relatório
                </span>
              )}
              {isOwnerLockedItem && (
                <span className="text-[9.5px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                  {isPastCancelItem ? 'Bloqueado p/ Todos' : 'Acesso Exclusivo'}
                </span>
              )}
            </div>
            <p className="text-xs font-medium text-slate-500 mt-0.5 truncate">
              {isPastCancelItem
                ? 'Meses passados bloqueados — apenas Fernando + pessoas escolhidas abaixo (com senha)'
                : isPermissoesMenuItem
                  ? 'Somente Fernando Augusto Silva Rodrigues + pessoas escolhidas abaixo'
                  : (ITEM_DESCRIPTIONS[id] || 'Permissão de acesso no menu lateral')}
            </p>
          </div>
        </div>

        <span className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-bold border ${activeLevelDef.badgeClass}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${activeLevelDef.dotColor}`} />
          {isOwnerLockedItem ? `Fernando + ${selectedIds.length}` : activeLevelDef.shortLabel}
          {!isOwnerLockedItem && effectiveLevel === 'SELECTED_USERS' && ` (${selectedIds.length})`}
        </span>
      </div>

      {/* Seletor segmentado limpo de 4 opções (oculto quando exclusivo Fernando + Selecionados) */}
      {!isOwnerLockedItem && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-slate-100/90 border border-slate-200/70">
          {LEVELS.map((lvl) => {
            const isActive = effectiveLevel === lvl.id
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => onChange(lvl.id)}
                className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-[11.5px] font-bold transition-all duration-150 ${
                  isActive
                    ? lvl.activePill
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
                }`}
                title={lvl.label}
              >
                <lvl.Icon size={13.5} strokeWidth={2.4} className="shrink-0" />
                <span className="truncate">{lvl.shortLabel}</span>
              </button>
            )
          })}
        </div>
      )}

      {/* Painel de pessoas selecionadas (aparece quando 4ª opção ativa ou item exclusivo) */}
      {effectiveLevel === 'SELECTED_USERS' && (
        <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-extrabold text-emerald-900">
              {isPastCancelItem
                ? `Fernando Augusto Silva Rodrigues + ${selectedIds.length} autorizado(s)`
                : isPermissoesMenuItem
                  ? `Fernando Augusto Silva Rodrigues + ${selectedIds.length} convidado(s)`
                  : `Pessoas autorizadas (${selectedIds.length})`}
            </span>
            <button
              type="button"
              onClick={onOpenUserPicker}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-sm transition-colors"
            >
              <UserPlus size={13} />
              Selecionar pessoas
            </button>
          </div>

          {selectedIds.length === 0 ? (
            <p className="text-[11px] font-medium text-amber-800 bg-amber-50/90 border border-amber-200/70 rounded-lg px-2.5 py-1.5">
              {isPastCancelItem
                ? 'Bloqueado para todos — apenas Fernando Augusto Silva Rodrigues pode cancelar escalas de meses anteriores. Clique em Selecionar pessoas para autorizar alguém.'
                : isPermissoesMenuItem
                  ? 'Apenas Fernando Augusto Silva Rodrigues vê "Permissões do Menu". Clique em Selecionar pessoas para liberar para mais alguém.'
                  : 'Nenhuma pessoa selecionada — apenas o Acesso Master (Fernando) verá este item. Coordenadores NÃO verão.'}
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-0.5 custom-scrollbar">
              {selectedIds.map((uid) => {
                const u = usersById.get(uid)
                const displayName = u ? u.name : `ID: ${uid.slice(0, 8)}...`
                return (
                  <span
                    key={uid}
                    className="inline-flex items-center gap-1 bg-white border border-emerald-200 text-emerald-900 text-[11px] font-bold pl-2.5 pr-1.5 py-0.5 rounded-full shadow-sm"
                  >
                    <span className="truncate max-w-[160px]">{displayName}</span>
                    <button
                      type="button"
                      onClick={() => onRemoveUser(uid)}
                      className="h-4 w-4 rounded-full hover:bg-emerald-100 text-emerald-700 flex items-center justify-center"
                      title="Remover pessoa"
                    >
                      <X size={10} strokeWidth={3} />
                    </button>
                  </span>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function UserSelectionOverlay({
  title,
  users,
  selectedIds,
  onChangeSelected,
  onClose,
}: {
  title: string
  users: PickerUser[]
  selectedIds: string[]
  onChangeSelected: (nextIds: string[]) => void
  onClose: () => void
}) {
  const [search, setSearch] = useState('')
  const [showOnlySelected, setShowOnlySelected] = useState(false)
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    const qDigits = q.replace(/\D/g, '')
    return users.filter((u) => {
      if (showOnlySelected && !selectedSet.has(u.id)) return false
      if (!q) return true
      const normName = u.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      const normRole = u.role.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      const cpfDigits = u.cpf.replace(/\D/g, '')
      return normName.includes(q) || normRole.includes(q) || (qDigits.length > 0 && cpfDigits.includes(qDigits))
    })
  }, [users, search, showOnlySelected, selectedSet])

  const toggleUser = (uid: string) => {
    const next = new Set(selectedIds)
    if (next.has(uid)) next.delete(uid)
    else next.add(uid)
    onChangeSelected(Array.from(next))
  }

  return (
    <div className="fixed inset-0 z-[10010] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
      <div className="relative bg-white w-full max-w-2xl max-h-[85vh] rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        <div
          className="px-6 py-4 text-white flex items-center justify-between gap-3 shrink-0"
          style={{ backgroundImage: HMA_HEADER_GRADIENT }}
        >
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-100">
              SOMENTE PESSOAS SELECIONADAS
            </p>
            <h3 className="text-lg font-black tracking-tight truncate">
              Selecionar pessoas — {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 flex items-center justify-center text-white shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/80 flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome, CPF ou função..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 font-semibold focus:outline-none focus:ring-4 focus:ring-blue-500/15 focus:border-blue-500"
              autoFocus
            />
          </div>

          <button
            type="button"
            onClick={() => setShowOnlySelected(prev => !prev)}
            className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
              showOnlySelected
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            Selecionados ({selectedIds.length})
          </button>

          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => onChangeSelected([])}
              className="px-3 py-2 rounded-xl text-xs font-bold bg-white text-red-600 border border-red-200 hover:bg-red-50 transition-colors"
            >
              Limpar
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-1.5 bg-slate-50/40 custom-scrollbar">
          {filtered.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-sm font-semibold">
              Nenhuma pessoa encontrada.
            </div>
          ) : (
            filtered.map((u) => {
              const checked = selectedSet.has(u.id)
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => toggleUser(u.id)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                    checked
                      ? 'bg-emerald-50/80 border-emerald-400 shadow-sm'
                      : 'bg-white border-slate-200/80 hover:border-blue-300 hover:bg-blue-50/20'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`h-5 w-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors ${
                        checked
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white border-slate-300'
                      }`}
                    >
                      {checked && (
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-slate-900 truncate uppercase">{u.name}</p>
                      <p className="text-[11px] font-medium text-slate-500 truncate">
                        {u.role || 'Sem função'}{u.cpf ? ` • CPF: ${u.cpf}` : ''}
                      </p>
                    </div>
                  </div>
                  {checked && (
                    <span className="shrink-0 text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                      Autorizado
                    </span>
                  )}
                </button>
              )
            })
          )}
        </div>

        <div className="px-6 py-4 bg-white border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <p className="text-xs font-bold text-slate-600">
            <strong className="text-emerald-700">{selectedIds.length}</strong> pessoa(s) selecionada(s) para <strong>{title}</strong>
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl text-white font-black text-xs uppercase tracking-wider shadow-sm transition-all active:scale-95"
            style={{ backgroundImage: HMA_HEADER_GRADIENT }}
          >
            Concluir seleção
          </button>
        </div>
      </div>
    </div>
  )
}

export default function SidebarPermissionModal({ open, onClose }: SidebarPermissionModalProps) {
  const [initialLoading, setInitialLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null)
  const [form, setForm] = useState<LocalSidebarPermCfg | null>(null)
  const [allUsers, setAllUsers] = useState<PickerUser[]>([])
  const [activeTab, setActiveTab] = useState<'all' | 'menu' | 'reports'>('all')
  const [levelFilter, setLevelFilter] = useState<'ALL' | MenuAccessLevel>('ALL')
  const [searchText, setSearchText] = useState('')
  const [pickerTarget, setPickerTarget] = useState<{
    scope: 'items' | 'reports'
    key: string
    label: string
  } | null>(null)

  const usersById = useMemo(() => {
    const m = new Map<string, PickerUser>()
    allUsers.forEach(u => m.set(u.id, u))
    return m
  }, [allUsers])

  const loadInitial = useCallback(async () => {
    setInitialLoading(true)
    try {
      const [data, users] = await Promise.all([
        getSidebarPermissions(),
        getUsersForPermissionsPicker(),
      ])
      setAllUsers(users || [])
      setForm({
        items: { ...data.items },
        reports: {
          management: data.reports.management,
          scheduled: data.reports.scheduled,
          unscheduled: data.reports.unscheduled || data.reports.scheduled || 'COORD_SETOR',
        },
        selectedUsers: {
          items: { ...(data.selectedUsers?.items || {}) } as Record<string, string[]>,
          reports: { ...(data.selectedUsers?.reports || {}) } as Record<string, string[]>,
        },
        updatedAt: data.updatedAt,
        updatedBy: data.updatedBy,
      })
    } finally {
      setInitialLoading(false)
    }
  }, [])

  useEffect(() => {
    if (open) {
      loadInitial()
      setToast(null)
      setPickerTarget(null)
      setActiveTab('all')
      setLevelFilter('ALL')
      setSearchText('')
    }
  }, [open, loadInitial])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3800)
    return () => clearTimeout(t)
  }, [toast])

  const updateItem = (id: SidebarMenuItemId, v: MenuAccessLevel) => {
    setForm(prev => prev ? ({ ...prev, items: { ...prev.items, [id]: v } }) : prev)
  }

  const updateReport = (sub: SidebarReportItemId, v: MenuAccessLevel) => {
    setForm(prev => prev ? ({ ...prev, reports: { ...prev.reports, [sub]: v } }) : prev)
  }

  const updateSelectedUsers = (scope: 'items' | 'reports', key: string, nextIds: string[]) => {
    setForm(prev => {
      if (!prev) return prev
      return {
        ...prev,
        selectedUsers: {
          ...prev.selectedUsers,
          [scope]: {
            ...prev.selectedUsers[scope],
            [key]: nextIds,
          },
        },
      }
    })
  }

  const removeSelectedUser = (scope: 'items' | 'reports', key: string, userId: string) => {
    if (!form) return
    const current = form.selectedUsers[scope][key] || []
    updateSelectedUsers(scope, key, current.filter(id => id !== userId))
  }

  const handleSave = async () => {
    if (!form) return
    setSaving(true)
    try {
      const res = await saveSidebarPermissions(form as unknown as SidebarMenuPermissions)
      if (res.success) {
        setToast({ type: 'ok', msg: res.message })
        setTimeout(onClose, 900)
      } else {
        setToast({ type: 'err', msg: res.message })
      }
    } catch (e: any) {
      setToast({ type: 'err', msg: `Erro: ${e?.message || String(e)}` })
    } finally {
      setSaving(false)
    }
  }

  const resetToDefaults = () => {
    if (!form) return
    const defaultsMap = Object.fromEntries(
      (SIDEBAR_MENU_ITEMS as unknown as { id: SidebarMenuItemId; defaultLevel: MenuAccessLevel }[]).map(m => [m.id, m.defaultLevel])
    ) as Record<SidebarMenuItemId, MenuAccessLevel>
    setForm({
      ...form,
      items: defaultsMap,
      reports: { management: 'COORD_GERAL_ONLY', scheduled: 'COORD_SETOR', unscheduled: 'COORD_SETOR' },
      selectedUsers: { items: {}, reports: {} },
    })
  }

  const reportDefs: { id: SidebarReportItemId; label: string }[] = useMemo(
    () => [
      { id: 'management', label: 'Relatório Gerencial' },
      { id: 'scheduled', label: 'Relatório de Escalados' },
      { id: 'unscheduled', label: 'Não Escalados' },
    ],
    []
  )

  const levelCounts = useMemo(() => {
    const counts: Record<MenuAccessLevel, number> = {
      EVERYONE: 0,
      COORD_SETOR: 0,
      COORD_GERAL_ONLY: 0,
      SELECTED_USERS: 0,
    }
    if (!form) return counts
    for (const item of SIDEBAR_MENU_ITEMS) {
      const lv = (form.items[item.id] ?? 'COORD_GERAL_ONLY') as MenuAccessLevel
      if (counts[lv] !== undefined) counts[lv]++
    }
    for (const rep of reportDefs) {
      const lv = form.reports[rep.id]
      if (counts[lv] !== undefined) counts[lv]++
    }
    return counts
  }, [form, reportDefs])

  const normalizedSearch = searchText.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

  const visibleMenuItems = useMemo(() => {
    if (!form || activeTab === 'reports') return []
    return (SIDEBAR_MENU_ITEMS as unknown as { id: SidebarMenuItemId; label: string }[]).filter((item) => {
      const lv = (form.items[item.id] ?? 'COORD_GERAL_ONLY') as MenuAccessLevel
      if (levelFilter !== 'ALL' && lv !== levelFilter) return false
      if (normalizedSearch) {
        const hay = `${item.label} ${ITEM_DESCRIPTIONS[item.id] || ''}`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        if (!hay.includes(normalizedSearch)) return false
      }
      return true
    })
  }, [form, activeTab, levelFilter, normalizedSearch])

  const visibleReportItems = useMemo(() => {
    if (!form || activeTab === 'menu') return []
    return reportDefs.filter((rep) => {
      const lv = form.reports[rep.id]
      if (levelFilter !== 'ALL' && lv !== levelFilter) return false
      if (normalizedSearch) {
        const hay = `${rep.label} ${ITEM_DESCRIPTIONS[rep.id] || ''}`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        if (!hay.includes(normalizedSearch)) return false
      }
      return true
    })
  }, [form, activeTab, levelFilter, normalizedSearch, reportDefs])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div className="relative w-full max-w-6xl max-h-[92vh] rounded-3xl bg-slate-50 shadow-[0_30px_90px_-15px_rgba(23,47,117,0.4)] border border-white/30 overflow-hidden flex flex-col">
        {/* TOPO AZUL HMA UNIFICADO */}
        <div
          className="relative px-6 sm:px-8 py-5 sm:py-6 text-white shrink-0 overflow-hidden"
          style={{ backgroundImage: HMA_HEADER_GRADIENT }}
        >
          <div className="pointer-events-none absolute inset-0 opacity-25 bg-[radial-gradient(circle_at_90%_15%,rgba(255,255,255,0.45),transparent_48%)]" />
          <div className="relative z-10 flex items-start justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-white/15 border border-white/25 backdrop-blur-sm flex items-center justify-center shrink-0 shadow-md">
                <Shield size={26} strokeWidth={2.2} className="text-white" />
              </div>
              <div className="min-w-0">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-blue-100/90">
                  HMA • CONTROLE DE ACESSO
                </p>
                <h2 className="text-xl sm:text-2xl font-black tracking-tight leading-tight mt-0.5">
                  Permissões do Menu Lateral
                </h2>
                <p className="text-xs sm:text-[13px] font-medium text-blue-100/90 mt-1">
                  Defina quem visualiza cada menu e relatório. Em &quot;Selecionados&quot;, apenas o Acesso Master (Fernando) e as pessoas escolhidas verão o item.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {form?.updatedAt && (
                <span className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/20 px-3 py-1 text-[11px] font-semibold text-blue-50 backdrop-blur-sm">
                  Atualizado em {new Date(form.updatedAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                </span>
              )}
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="h-10 w-10 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 flex items-center justify-center text-white transition-all active:scale-95 disabled:opacity-50"
                aria-label="Fechar"
              >
                <X size={20} strokeWidth={2.4} />
              </button>
            </div>
          </div>
        </div>

        {/* BARRA DE RESUMO, ABAS E BUSCA */}
        {!initialLoading && form && (
          <div className="px-6 sm:px-8 py-3.5 bg-white border-b border-slate-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shrink-0">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200/70">
                {([
                  { id: 'all', label: `Todos (${SIDEBAR_MENU_ITEMS.length + reportDefs.length})` },
                  { id: 'menu', label: `Menu (${SIDEBAR_MENU_ITEMS.length})` },
                  { id: 'reports', label: `Relatórios (${reportDefs.length})` },
                ] as const).map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      activeTab === tab.id
                        ? 'bg-gradient-to-r from-[#172f75] to-[#2563eb] text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="hidden sm:flex items-center gap-1.5 flex-wrap">
                {LEVELS.map(lvl => {
                  const active = levelFilter === lvl.id
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => setLevelFilter(prev => prev === lvl.id ? 'ALL' : lvl.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-bold border transition-all ${
                        active
                          ? lvl.activePill + ' border-transparent'
                          : `${lvl.badgeClass} opacity-85 hover:opacity-100`
                      }`}
                      title={`Filtrar por: ${lvl.label}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-white' : lvl.dotColor}`} />
                      {lvl.shortLabel}: {levelCounts[lvl.id]}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="relative w-full lg:w-64">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Filtrar item do menu..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-xs sm:text-sm font-semibold text-slate-700 focus:outline-none focus:ring-4 focus:ring-blue-500/15 focus:border-blue-500 transition-all"
              />
            </div>
          </div>
        )}

        {/* CONTEÚDO PRINCIPAL */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-6 custom-scrollbar">
          {initialLoading || !form ? (
            <div className="flex flex-col items-center justify-center py-24 gap-3">
              <div
                className="h-14 w-14 rounded-2xl flex items-center justify-center shadow-lg"
                style={{ backgroundImage: HMA_HEADER_GRADIENT }}
              >
                <Loader2 size={28} className="text-white animate-spin" />
              </div>
              <p className="text-sm font-extrabold text-slate-700">Carregando permissões e servidores...</p>
            </div>
          ) : (
            <div className="space-y-7">
              {visibleMenuItems.length > 0 && (
                <section>
                  <div className="flex items-center gap-2.5 mb-3.5 px-1">
                    <div className="h-5 w-1 rounded-full bg-gradient-to-b from-[#172f75] to-[#0284c7]" />
                    <h3 className="text-xs font-black uppercase tracking-[0.18em] text-slate-600">
                      Itens do Menu Principal ({visibleMenuItems.length})
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {visibleMenuItems.map((item) => (
                      <PermissionRowCard
                        key={item.id}
                        id={item.id}
                        label={item.label}
                        Icon={ICONS_BY_ID[item.id] ?? ClipboardList}
                        level={(form.items[item.id] ?? 'COORD_GERAL_ONLY') as MenuAccessLevel}
                        onChange={(v) => updateItem(item.id, v)}
                        selectedIds={form.selectedUsers.items[item.id] || []}
                        usersById={usersById}
                        onOpenUserPicker={() => setPickerTarget({ scope: 'items', key: item.id, label: item.label })}
                        onRemoveUser={(uid) => removeSelectedUser('items', item.id, uid)}
                      />
                    ))}
                  </div>
                </section>
              )}

              {visibleReportItems.length > 0 && (
                <section>
                  <div className="flex items-center gap-2.5 mb-3.5 px-1">
                    <div className="h-5 w-1 rounded-full bg-gradient-to-b from-[#0369a1] to-[#2563eb]" />
                    <h3 className="text-xs font-black uppercase tracking-[0.18em] text-slate-600">
                      Relatórios Específicos ({visibleReportItems.length})
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {visibleReportItems.map((rep) => (
                      <PermissionRowCard
                        key={rep.id}
                        id={rep.id}
                        label={rep.label}
                        Icon={ICONS_BY_ID[rep.id] ?? FileBarChart}
                        level={form.reports[rep.id]}
                        onChange={(v) => updateReport(rep.id, v)}
                        selectedIds={form.selectedUsers.reports[rep.id] || []}
                        usersById={usersById}
                        onOpenUserPicker={() => setPickerTarget({ scope: 'reports', key: rep.id, label: rep.label })}
                        onRemoveUser={(uid) => removeSelectedUser('reports', rep.id, uid)}
                        isReport
                      />
                    ))}
                  </div>
                </section>
              )}

              {visibleMenuItems.length === 0 && visibleReportItems.length === 0 && (
                <div className="text-center py-14 bg-white rounded-2xl border border-dashed border-slate-200 text-slate-400 text-sm font-semibold">
                  Nenhum item encontrado com os filtros aplicados.
                </div>
              )}
            </div>
          )}
        </div>

        {/* TOAST */}
        {toast && (
          <div className="absolute left-1/2 -translate-x-1/2 top-24 z-50 pointer-events-none">
            <div
              className={`rounded-2xl px-5 py-3.5 shadow-xl border flex items-center gap-3 pointer-events-auto ${
                toast.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              <span className="text-xs font-black">{toast.msg}</span>
            </div>
          </div>
        )}

        {/* FOOTER */}
        <div className="px-6 sm:px-8 py-4 border-t border-slate-200/80 bg-white flex flex-col-reverse sm:flex-row items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={resetToDefaults}
            disabled={saving || initialLoading || !form}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 border border-slate-200 hover:bg-slate-50 hover:text-slate-900 transition-colors disabled:opacity-50"
          >
            <RotateCcw size={14} />
            Restaurar padrões
          </button>

          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-5 py-2.5 rounded-xl text-xs font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || initialLoading || !form}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-white shadow-md hover:shadow-lg transition-all active:scale-[0.98] disabled:opacity-50"
              style={{ backgroundImage: HMA_HEADER_GRADIENT }}
            >
              {saving ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  Salvando...
                </>
              ) : (
                <>
                  <Save size={15} />
                  Salvar permissões
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Sub-Modal de Seleção de Pessoas */}
      {pickerTarget && form && (
        <UserSelectionOverlay
          title={pickerTarget.label}
          users={allUsers}
          selectedIds={form.selectedUsers[pickerTarget.scope][pickerTarget.key] || []}
          onChangeSelected={(nextIds) => updateSelectedUsers(pickerTarget.scope, pickerTarget.key, nextIds)}
          onClose={() => setPickerTarget(null)}
        />
      )}
    </div>
  )
}
