'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import type { StaticImageData } from 'next/image'
import logoHma from '@/public/logo-hma.png'
import logoSamu from '@/public/logo_samu.png'
import logoPrefeitura from '@/public/logo-prefeitura.png'
import { usePathname } from 'next/navigation'
import { ChevronLeft, ChevronRight, FileBarChart, FileSpreadsheet, FileCheck2, UserX, LogOut, LayoutDashboard, CalendarCheck2, Users2, Repeat2, CalendarRange, ClipboardList, Download, ShieldCheck, History, ArrowLeftRight, Pause, Sparkles, Settings } from 'lucide-react'
import { SidebarReportLink, useReportLauncher } from './ReportLauncher'
import { useReportsPermissionModal } from './ReportsPermissionModalProvider'
import type { SidebarMenuItemId } from '@/lib/sidebar-menu-items'

export default function Sidebar({
  user,
  initialEditableUnits = [],
  basePath = '',
  portalLabel = 'HMA',
  showPortalBadge = true,
  logoutAction,
  canSeeReports = true,
  reportPerms,
  menuPerms,
}: {
  user: any
  initialEditableUnits?: { id: string, title: string }[]
  basePath?: string
  portalLabel?: string
  showPortalBadge?: boolean
  logoutAction: (formData: FormData) => void | Promise<void>
  canSeeReports?: boolean
  reportPerms?: { management: boolean; scheduled: boolean; unscheduled: boolean }
  menuPerms?: Record<SidebarMenuItemId, boolean>
}) {
  const pathname = usePathname()
  const { open: openPermissionsModal } = useReportsPermissionModal()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [editableUnits, setEditableUnits] = useState<{ id: string, title: string }[]>(initialEditableUnits)
  const isSamuPortal = basePath === '/samu'
  const portalLogo: StaticImageData = isSamuPortal ? logoSamu : logoHma
  const withBasePath = useCallback((path: string) => `${basePath}${path}`, [basePath])
  const coordPath = withBasePath('/coordenacao')
  const folgasPath = withBasePath('/folgas')
  const escalaPath = withBasePath('/escala')

  // ================================================================
  // 🎨 THEME HMA AZUL (moderno, com gradiente e profundidade)
  // ================================================================
  const HMA_BLUE_DEEP = '#1e3a8a'
  const HMA_BLUE_PRIMARY = '#2563eb'
  const HMA_BLUE_SOFT = '#3b82f6'
  const HMA_BLUE_PALE = '#dbeafe'

  const theme = isSamuPortal
    ? {
        bgSidebar: 'bg-gradient-to-b from-white via-white to-rose-50/50',
        topGradient: `linear-gradient(90deg, #dc2626 0%, #ef4444 40%, #f97316 100%)`,
        active: {
          box: 'shadow-[0_4px_14px_rgba(220,38,38,0.15)] bg-gradient-to-r from-rose-50 via-red-50 to-orange-50 border border-red-200/60',
          text: 'text-red-900',
          iconBox: 'bg-gradient-to-br from-red-500 to-orange-500 text-white shadow-md',
          accentBar: 'from-red-500 via-rose-500 to-orange-400',
        },
        hover: {
          box: 'hover:bg-slate-100/60 text-slate-600 hover:text-slate-800',
          iconBox: 'bg-slate-100 text-slate-500 group-hover:bg-red-100 group-hover:text-red-700',
        },
        badge: 'bg-red-500/10 text-red-700 border border-red-200/50',
        avatar: 'bg-gradient-to-br from-red-500 to-rose-600 text-white shadow-sm',
        role: 'text-red-600',
        section: 'text-red-600',
        divider: 'border-red-100/60',
      }
    : {
        bgSidebar: 'bg-gradient-to-b from-white via-white to-blue-50/45',
        topGradient: `linear-gradient(95deg, #172f75 0%, #1d4ed8 45%, #2563eb 75%, #0284c7 100%)`,
        active: {
          box: `shadow-[0_4px_14px_rgba(29,78,216,0.12)] border border-blue-200/80`,
          bgActive: `linear-gradient(110deg, #eff6ff 0%, #ffffff 42%, #f0f9ff 100%)`,
          text: 'text-blue-900',
          iconBox: `shadow-[0_3px_10px_rgba(29,78,216,0.28)] text-white`,
          iconBg: `linear-gradient(135deg, #172f75 0%, #1d4ed8 55%, #0284c7 100%)`,
          accentBar: `from-[#172f75] via-[#2563eb] to-[#0284c7]`,
        },
        hover: {
          box: 'hover:bg-slate-100/70 text-slate-600 hover:text-slate-800',
          iconBox: 'bg-slate-100 text-slate-500 group-hover:bg-blue-100 group-hover:text-blue-700',
        },
        badge: 'bg-blue-500/10 text-blue-800 border border-blue-200/60',
        avatar: `text-white shadow-[0_3px_10px_rgba(37,99,235,0.25)]`,
        avatarBg: `linear-gradient(135deg, ${HMA_BLUE_DEEP} 0%, ${HMA_BLUE_PRIMARY} 100%)`,
        role: 'text-blue-700',
        section: 'text-blue-700',
        divider: 'border-blue-100/70',
      }

  // Força a re-renderização para garantir que o botão de logout apareça
  const role = user?.role || ''
  const roleDisplayMap: Record<string, string> = {
    COORDENACAO_GERAL: 'Coordenação Geral',
    ADMIN: 'Administrador',
    COORDENADOR: 'Coordenador',
    ENFERMEIRO: 'Enfermeiro(a)',
    TECNICO: 'Técnico(a) de Enfermagem',
    MEDICO: 'Médico(a)',
  }
  const roleDisplay = roleDisplayMap[String(role).toUpperCase()] || role
  const isAdmin = role === 'ADMIN' || role === 'COORDENACAO_GERAL' || String(user?.cpf || '').replace(/\D/g, '') === '02170025367'
  const canSeeScaleMenu = isAdmin || editableUnits.length > 0

  useEffect(() => {
    setEditableUnits(initialEditableUnits)
  }, [initialEditableUnits])

  // Helper: pode ver este item? (pode ser undefined -> true por default)
  const canSee = (id: SidebarMenuItemId): boolean => {
    if (!menuPerms) return true
    const val = menuPerms[id]
    return typeof val === 'boolean' ? val : true
  }

  // ==================== ÍCONES MODERNOS LUCIDE ====================
  const Icons = {
    dashboard: <LayoutDashboard size={19} strokeWidth={2} />,
    escala: <CalendarCheck2 size={19} strokeWidth={2} />,
    servidores: <Users2 size={19} strokeWidth={2} />,
    folha_ponto: <ClipboardList size={19} strokeWidth={2} />,
    declaracoes: <FileCheck2 size={19} strokeWidth={2} />,
    permultas: <Repeat2 size={19} strokeWidth={2} />,
    folgas: <CalendarRange size={19} strokeWidth={2} />,
    faltas: <ClipboardList size={19} strokeWidth={2} />,
    downloads: <Download size={19} strokeWidth={2} />,
    coordenacao: <ShieldCheck size={19} strokeWidth={2} />,
    logs: <History size={19} strokeWidth={2} />,
    trocas: <ArrowLeftRight size={19} strokeWidth={2} />,
    pause: <Pause size={19} strokeWidth={2} />,
    frases: <Sparkles size={19} strokeWidth={2} />,
    permissoes_menu: <Settings size={19} strokeWidth={2} />,
  }

  // ==================== DEFINIÇÃO ESTRUTURADA DOS MENUS ====================
  interface MenuItemDef {
    name: string
    id: SidebarMenuItemId
    href: string
    icon: JSX.Element
    submenu?: { name: string; href: string }[]
    badge?: string
    onClick?: (closeMobile: () => void) => void
  }

  const buildMainMenu = (): MenuItemDef[] => {
    const items: MenuItemDef[] = []
    const hasExplicitPerms = Boolean(menuPerms)

    if (canSee('dashboard')) {
      items.push({ name: 'Dashboard', id: 'dashboard', href: withBasePath('/dashboard'), icon: Icons.dashboard })
    }

    if (hasExplicitPerms ? canSee('escala') : (canSee('escala') && canSeeScaleMenu)) {
      items.push({ name: 'Escala', id: 'escala', href: escalaHref, icon: Icons.escala })
    }

    if (canSee('servidores')) {
      items.push({ name: 'Servidores', id: 'servidores', href: withBasePath('/servidores'), icon: Icons.servidores })
    }

    if (canSee('folha_ponto') && (hasExplicitPerms || isAdmin || role === 'COORDENADOR')) {
      items.push({ name: 'Folha de Ponto', id: 'folha_ponto', href: withBasePath('/folha-de-ponto'), icon: Icons.folha_ponto })
    }

    if (canSee('declaracoes') && (hasExplicitPerms || isAdmin || role === 'COORDENADOR')) {
      items.push({ name: 'Declarações', id: 'declaracoes', href: withBasePath('/declaracoes'), icon: Icons.declaracoes })
    }

    if (canSee('relatorios') && canSeeReports) {
      // Submenu será renderizado abaixo via SidebarReportLink
      items.push({ name: 'Relatórios', id: 'relatorios', href: withBasePath('/dashboard#reports'), icon: Icons.coordenacao })
    }

    if (canSee('permultas') && (hasExplicitPerms || isAdmin || role === 'COORDENADOR')) {
      items.push({ name: 'Permultas', id: 'permultas', href: withBasePath('/trocas'), icon: Icons.permultas })
    }

    if (canSee('trocas') && (hasExplicitPerms || isAdmin || role === 'COORDENADOR')) {
      items.push({ name: 'Trocas / Permutas', id: 'trocas', href: withBasePath('/trocas'), icon: Icons.trocas })
    }

    if (canSee('folgas') && (hasExplicitPerms || isAdmin || role === 'COORDENADOR')) {
      items.push({ name: 'Faltas e Folgas', id: 'folgas', href: folgasPath, icon: Icons.folgas })
    }

    if (canSee('coordenacao') && (hasExplicitPerms || isAdmin || role === 'COORDENADOR')) {
      const submenu: MenuItemDef['submenu'] = []
      if (isAdmin) {
        submenu.push({ name: 'Faltas', href: withBasePath('/coordenacao?tab=falta') })
        submenu.push({ name: 'Solicitações de Pagamentos', href: withBasePath('/coordenacao?tab=pagamento') })
        submenu.push({ name: 'Outras Solicitações', href: withBasePath('/coordenacao?tab=outros') })
        submenu.push({ name: 'Folgas', href: withBasePath('/folgas') })
        submenu.push({ name: 'Gestão de Coordenações', href: withBasePath('/coordenacao/gestao') })
      } else if (role === 'COORDENADOR') {
        submenu.push({ name: 'Faltas', href: withBasePath('/coordenacao?tab=falta') })
        submenu.push({ name: 'Solicitações de Pagamentos', href: withBasePath('/coordenacao?tab=pagamento') })
        submenu.push({ name: 'Outras Solicitações', href: withBasePath('/coordenacao?tab=outros') })
        submenu.push({ name: 'Folgas', href: withBasePath('/folgas') })
      } else {
        submenu.push({ name: 'Faltas', href: withBasePath('/coordenacao') })
        submenu.push({ name: 'Folgas', href: withBasePath('/folgas') })
      }
      items.push({ name: 'Coordenação', id: 'coordenacao', href: coordPath, icon: Icons.coordenacao, submenu })
    }

    if (canSee('downloads')) {
      items.push({ name: 'Escalas Liberadas', id: 'downloads', href: withBasePath('/downloads'), icon: Icons.downloads })
    }

    if (canSee('frases') && (hasExplicitPerms || isAdmin)) {
      items.push({ name: 'Frases Motivacionais', id: 'frases', href: withBasePath('/frases-motivacionais'), icon: Icons.frases })
    }

    if (canSee('permissoes_menu') && (hasExplicitPerms || isAdmin)) {
      items.push({
        name: 'Permissões do Menu',
        id: 'permissoes_menu',
        href: '#',
        icon: Icons.permissoes_menu,
        onClick: () => openPermissionsModal(),
      })
    }

    if (canSee('logs') && (hasExplicitPerms || isAdmin)) {
      items.push({ name: 'Logs de Login', id: 'logs', href: withBasePath('/logs?label=Logs%20de%20Login'), icon: Icons.logs })
    }

    return items
  }

  const escalaHref = escalaPath
  const navItems = buildMainMenu()

  // ================================================================
  // 🎯 HELPERS DE CLASSE PARA NAV ITEMS (MODERNO, COM DEPTH)
  // ================================================================
  const getItemClass = (isActive: boolean, isCollapsedView: boolean) => {
    const pad = isCollapsedView ? 'justify-center px-2 py-2.5' : 'px-3.5 py-2.5'
    const base = `group relative flex items-center rounded-2xl transition-all duration-300 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:ring-offset-1 focus-visible:ring-offset-white overflow-hidden`
    if (isActive) {
      return `${base} ${pad} ${theme.active.box} ${theme.active.text}`
    }
    return `${base} ${pad} ${theme.hover.box}`
  }

  const getIconBoxClass = (isActive: boolean) => {
    const base = `w-9 h-9 rounded-xl shrink-0 flex items-center justify-center transition-all duration-300`
    if (isActive) return `${base}`
    return `${base} ${theme.hover.iconBox}`
  }

  const getSubItemClass = (isActive: boolean) => {
    const base = `ml-12 flex items-center gap-2.5 px-3 py-2 text-[12.5px] font-semibold rounded-xl transition-all duration-200 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 focus-visible:ring-offset-1 focus-visible:ring-offset-white`
    if (isActive) return `${base} bg-blue-50 text-blue-900 border border-blue-200/60 shadow-sm`
    return `${base} text-slate-500 hover:bg-slate-100 hover:text-slate-800`
  }

  const isPathActiveFor = (item: MenuItemDef): boolean => {
    const itemPath = item.href.split('?')[0]
    if (itemPath === coordPath) {
      return pathname === coordPath || pathname.startsWith(coordPath) || pathname === folgasPath
    }
    if (itemPath === escalaPath) {
      return pathname.startsWith(escalaPath)
    }
    if (itemPath === withBasePath('/servidores')) {
      return pathname.startsWith(withBasePath('/servidores'))
    }
    if (itemPath === withBasePath('/dashboard')) {
      return pathname === withBasePath('/dashboard')
    }
    return pathname.startsWith(itemPath)
  }

  const IconStyle = { isSamu: isSamuPortal }

  return (
    <>
      {/* ============================================================ */}
      {/* 📱 MOBILE NAVBAR (LOGO + TEXTO ABAIXO + BOTÃO ABRIR MENU)    */}
      {/* ============================================================ */}
      <div className={`flex md:!hidden ${theme.bgSidebar} border-b ${theme.divider} p-3 sticky top-0 z-30 justify-between items-start shadow-sm w-full bg-white`}>
        <div className="flex flex-col items-start gap-1.5 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Image src={portalLogo} alt={`${portalLabel} Logo`} width={319} height={103} className="w-20 h-auto object-contain shrink-0" priority />
          </div>
          {!isSamuPortal && (
            <p className="text-[10.5px] font-black tracking-tight text-blue-900 leading-tight pl-0.5">
              Hospital Municipal
              <br />
              de Açailândia
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setIsMobileMenuOpen(true)}
          className={`p-2.5 h-10 w-10 rounded-xl flex items-center justify-center transition-all duration-200 active:scale-95 border border-slate-200/70 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 shadow-sm`}
          aria-label="Abrir menu"
        >
          <svg className="w-5 h-5" width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.3} d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
      </div>

      {/* ============================================================ */}
      {/* 📱 MOBILE DRAWER (Header limpo: só logo + fechar)            */}
      {/* ============================================================ */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px] transition-opacity duration-200"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <div className={`relative flex flex-col w-72 max-w-[85vw] h-full bg-white shadow-2xl transform transition-transform duration-300 ease-out border-r ${theme.divider}`}>
            {/* Header (LOGO + TEXTO CENTRALIZADOS / FECHAR DIREITA) */}
            <div className={`relative flex items-center justify-center px-4 pt-10 pb-6 border-b ${theme.divider} bg-white`}>
              <div className="flex flex-col items-center text-center gap-2.5 min-w-0">
                <Image src={portalLogo} alt={`${portalLabel} Logo`} width={319} height={103} className="w-40 h-auto object-contain shrink-0" priority />
                {!isSamuPortal && (
                  <p className="text-[11px] font-black tracking-tight text-blue-900 leading-tight text-center">
                    Hospital Municipal
                    <br />
                    de Açailândia
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                className="absolute right-3 top-3 p-2 h-9 w-9 rounded-xl flex items-center justify-center transition-all duration-200 active:scale-95 hover:bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-200/60 bg-white shadow-sm"
                aria-label="Fechar menu"
              >
                <svg className="w-5 h-5" width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.3} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Barra gradiente status */}
            <div className="px-4 pt-3.5 pb-2 bg-white">
              <div
                className="h-1.5 w-full rounded-full shadow-inner"
                style={{ backgroundImage: theme.topGradient }}
              />
            </div>

            {/* NAV */}
            <nav className="flex-1 overflow-y-auto py-3 space-y-1 px-2.5 custom-scrollbar">
              {role === 'COORDENADOR' && user?.section_title && (
                <div className={`px-2 pt-2 pb-1 text-[10.5px] font-black uppercase tracking-[0.12em] ${theme.section}`}>
                  Coordenador · {user.section_title}
                </div>
              )}
              {navItems.map((item) => {
                const isActive = isPathActiveFor(item)
                const isRelatorios = item.id === 'relatorios'
                const isCoord = item.id === 'coordenacao'
                const hasCustomClick = typeof item.onClick === 'function'
                const closeMobile = () => setIsMobileMenuOpen(false)
                const commonInner = (
                  <>
                    {isActive && (
                      <div
                        className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-7 rounded-r-full bg-gradient-to-b"
                        style={{ backgroundImage: theme.topGradient }}
                      />
                    )}
                    <div
                      className={getIconBoxClass(isActive)}
                      style={isActive && !IconStyle.isSamu ? { backgroundImage: theme.active.iconBg, boxShadow: '0 3px 10px rgba(37,99,235,0.25)' } : undefined}
                    >
                      {item.icon}
                    </div>
                    <div className="ml-3 flex-1 flex items-center gap-2 min-w-0">
                      <span className={`truncate font-bold text-[14px] leading-none ${isActive ? theme.active.text : ''}`}>
                        {item.name}
                      </span>
                      {item.badge && (
                        <span className={`shrink-0 text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md border ${theme.badge}`}>
                          {item.badge}
                        </span>
                      )}
                    </div>
                  </>
                )
                return (
                  <div key={item.id}>
                    {hasCustomClick ? (
                      <button
                        type="button"
                        onClick={() => { item.onClick?.(closeMobile); closeMobile() }}
                        className={getItemClass(isActive, false) + ' w-full'}
                        aria-current={isActive ? 'page' : undefined}
                        style={isActive && !IconStyle.isSamu ? { backgroundImage: theme.active.bgActive } : undefined}
                      >
                        {commonInner}
                      </button>
                    ) : (
                      <a
                        href={item.href}
                        onClick={() => { if (!isRelatorios) closeMobile() }}
                        className={getItemClass(isActive, false)}
                        aria-current={isActive ? 'page' : undefined}
                        style={isActive && !IconStyle.isSamu ? { backgroundImage: theme.active.bgActive } : undefined}
                      >
                        {commonInner}
                      </a>
                    )}

                    {/* Submenu Relatórios */}
                    {isRelatorios && !isCollapsed && (
                      <div className="mt-1.5 space-y-1">
                        {(!reportPerms || reportPerms.management) && (
                          <SidebarReportLink
                            kind="management"
                            label="Relatório Gerencial"
                            Icon={FileBarChart}
                            iconClass=""
                            submenu
                            compact
                            containerClass="ml-10"
                            onClick={() => setIsMobileMenuOpen(false)}
                          />
                        )}
                        {(!reportPerms || reportPerms.scheduled) && (
                          <SidebarReportLink
                            kind="scheduled"
                            label="Relatório de Escalados"
                            Icon={FileSpreadsheet}
                            iconClass=""
                            submenu
                            compact
                            containerClass="ml-10"
                            onClick={() => setIsMobileMenuOpen(false)}
                          />
                        )}
                        {(!reportPerms || reportPerms.unscheduled) && (
                          <SidebarReportLink
                            kind="unscheduled"
                            label="Não Escalados"
                            Icon={UserX}
                            iconClass=""
                            submenu
                            compact
                            containerClass="ml-10"
                            onClick={() => setIsMobileMenuOpen(false)}
                          />
                        )}
                      </div>
                    )}

                    {/* Submenu Coordenação */}
                    {isCoord && !isCollapsed && item.submenu?.map((subItem) => {
                      const subPath = subItem.href.split('?')[0]
                      const isSubActive = pathname === subPath || (subPath === coordPath && pathname.startsWith(coordPath))
                      return (
                        <a
                          key={subItem.href}
                          href={subItem.href}
                          onClick={() => setIsMobileMenuOpen(false)}
                          className={getSubItemClass(isSubActive)}
                          aria-current={isSubActive ? 'page' : undefined}
                        >
                          <span className="truncate">{subItem.name}</span>
                        </a>
                      )
                    })}
                  </div>
                )
              })}
            </nav>

            {/* Footer usuário + logout */}
            <div className={`p-3.5 border-t ${theme.divider} ${isSamuPortal ? 'bg-rose-50/40' : 'bg-gradient-to-t from-blue-50/40 to-transparent'}`}>
              <div className="flex items-center mb-3 px-1">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black shrink-0 ${theme.avatar}`}
                  style={!isSamuPortal ? { backgroundImage: theme.avatarBg } : undefined}
                >
                  {user?.name?.charAt(0) || 'U'}
                </div>
                <div className="ml-3 overflow-hidden min-w-0 flex-1">
                  <p className="text-[13.5px] font-bold text-slate-900 truncate leading-tight">{user?.name || 'Usuário'}</p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{user?.cpf || ''}</p>
                  <p className={`text-[10.5px] truncate font-extrabold tracking-wide mt-0.5 ${theme.role}`}>
                    {roleDisplay}
                  </p>
                </div>
              </div>
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 text-[13px] font-bold text-red-600 bg-gradient-to-b from-red-50 to-red-50/60 hover:from-red-100 hover:to-red-50 border border-red-200/60 rounded-2xl transition-all duration-200 active:scale-[0.98] shadow-sm"
                >
                  <LogOut size={16} strokeWidth={2.3} />
                  Sair da Conta
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* 💻 DESKTOP SIDEBAR (MODERNO, AZUL HMA)                       */}
      {/* ============================================================ */}
      <div className={`hidden md:flex flex-col ${isCollapsed ? 'w-[84px]' : 'w-[272px]'} h-full ${theme.bgSidebar} border-r ${theme.divider} sticky top-0 z-40 pointer-events-auto transition-all duration-300 ease-out`}>
        {/* Header com LOGO + TEXTO ABAIXO + botão colapsar */}
        <div className={`relative px-4 ${isCollapsed ? 'pt-5 pb-4' : 'min-h-[136px] flex items-center justify-center pt-7 pb-4'} bg-white border-b ${theme.divider}`}>
          {!isCollapsed ? (
            <div className="flex items-center justify-center w-full">
              {/* LOGO + TEXTO CENTRALIZADOS */}
              <div className="relative z-10 flex flex-col items-center text-center gap-2">
                <Image src={portalLogo} alt={`${portalLabel} Logo`} width={319} height={103} className="w-44 h-auto object-contain" priority />
                {!isSamuPortal && (
                  <div className="leading-tight text-center">
                    <p className="text-[11.5px] font-black tracking-tight text-blue-900">
                      Hospital Municipal
                    </p>
                    <p className="text-[11.5px] font-black tracking-tight text-blue-700">
                      de Açailândia
                    </p>
                  </div>
                )}
              </div>

              {/* BOTÃO RECOLHER — fixado no canto superior direito */}
              <button
                type="button"
                onClick={() => setIsCollapsed(true)}
                className="absolute right-3 top-3 z-10 p-1.5 h-8 w-8 rounded-xl flex items-center justify-center transition-all duration-200 active:scale-90 hover:bg-blue-50 text-slate-500 hover:text-blue-800 border border-slate-200/70 bg-white shadow-sm"
                title="Recolher menu"
                aria-label="Recolher menu"
              >
                <ChevronLeft size={17} strokeWidth={2.3} />
              </button>
            </div>
          ) : (
            // === COLAPSADO: centraliza logo, texto minúsculo, botão expandir ABAIXO ===
            <div className="flex flex-col items-center justify-start gap-2.5">
              <Image src={portalLogo} alt={`${portalLabel} Logo`} width={319} height={103} className="w-12 h-auto object-contain shrink-0" priority />
              {!isSamuPortal && (
                <p className="text-[8.5px] font-black tracking-tight text-blue-800 leading-[1.05] text-center">
                  Hospital
                  <br />
                  Municipal
                  <br />
                  Açailândia
                </p>
              )}

              {/* BOTÃO EXPANDIR — sempre aparece no colapsado (abaixo da logo, posição normal não flutuante) */}
              <button
                type="button"
                onClick={() => setIsCollapsed(false)}
                className="p-2 h-8 w-8 rounded-xl flex items-center justify-center transition-all duration-200 active:scale-90 hover:bg-slate-100 text-slate-500 hover:text-slate-800 border border-slate-200/60 bg-white shadow-sm"
                title="Expandir menu"
                aria-label="Expandir menu"
              >
                <ChevronRight size={16} strokeWidth={2.4} />
              </button>
            </div>
          )}
        </div>

        {/* Barra gradiente topo */}
        <div className={`${isCollapsed ? 'px-4' : 'px-5'} mt-3 mb-3`}>
          <div
            className="h-1 w-full rounded-full opacity-90"
            style={{ backgroundImage: theme.topGradient }}
          />
        </div>

        {/* NAVIGATION */}
        <nav className="flex-1 space-y-1 px-2.5 overflow-y-auto min-h-0 custom-scrollbar relative z-10 pointer-events-auto">
          {role === 'COORDENADOR' && user?.section_title && !isCollapsed && (
            <div className={`px-3 pt-1 pb-1.5 text-[10px] font-black uppercase tracking-[0.14em] ${theme.section}`}>
              Coordenador · {user.section_title}
            </div>
          )}
          {navItems.map((item) => {
            const isActive = isPathActiveFor(item)
            const isRelatorios = item.id === 'relatorios'
            const isCoord = item.id === 'coordenacao'
            const hasCustomClick = typeof item.onClick === 'function'
            const closeMobile = () => setIsMobileMenuOpen(false)
            const sharedBars = (
              <>
                {isActive && (
                  <div
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-[3.5px] h-8 rounded-r-full"
                    style={{ backgroundImage: theme.topGradient }}
                  />
                )}
                <div
                  className={getIconBoxClass(isActive)}
                  style={isActive && !IconStyle.isSamu ? { backgroundImage: theme.active.iconBg } : undefined}
                >
                  {item.icon}
                </div>
                {!isCollapsed && (
                  <div className="ml-3 flex-1 flex items-center gap-2 min-w-0">
                    <span className={`truncate font-bold text-[14px] leading-none ${isActive ? theme.active.text : ''}`}>
                      {item.name}
                    </span>
                    {item.badge && (
                      <span className={`shrink-0 text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md border ${theme.badge}`}>
                        {item.badge}
                      </span>
                    )}
                  </div>
                )}
              </>
            )
            return (
              <div key={item.id} className="relative">
                {hasCustomClick ? (
                  <button
                    type="button"
                    onClick={() => item.onClick?.(closeMobile)}
                    className={getItemClass(isActive, isCollapsed) + ' w-full'}
                    title={isCollapsed ? item.name : ''}
                    aria-current={isActive ? 'page' : undefined}
                    style={isActive && !IconStyle.isSamu ? { backgroundImage: theme.active.bgActive } : undefined}
                  >
                    {sharedBars}
                  </button>
                ) : (
                  <a
                    href={item.href}
                    className={getItemClass(isActive, isCollapsed)}
                    title={isCollapsed ? item.name : ''}
                    aria-current={isActive ? 'page' : undefined}
                    style={isActive && !IconStyle.isSamu ? { backgroundImage: theme.active.bgActive } : undefined}
                  >
                    {sharedBars}
                  </a>
                )}

                {/* Submenu Relatórios */}
                {isRelatorios && !isCollapsed && (
                  <div className="mt-1.5 ml-7 pl-3 border-l-2 border-blue-100/90 space-y-1">
                    {(!reportPerms || reportPerms.management) && (
                      <SidebarReportLink
                        kind="management"
                        label="Relatório Gerencial"
                        Icon={FileBarChart}
                        iconClass=""
                        submenu
                        compact
                        containerClass=""
                      />
                    )}
                    {(!reportPerms || reportPerms.scheduled) && (
                      <SidebarReportLink
                        kind="scheduled"
                        label="Relatório de Escalados"
                        Icon={FileSpreadsheet}
                        iconClass=""
                        submenu
                        compact
                        containerClass=""
                      />
                    )}
                    {(!reportPerms || reportPerms.unscheduled) && (
                      <SidebarReportLink
                        kind="unscheduled"
                        label="Não Escalados"
                        Icon={UserX}
                        iconClass=""
                        submenu
                        compact
                        containerClass=""
                      />
                    )}
                  </div>
                )}

                {/* Submenu Coordenação */}
                {isCoord && !isCollapsed && item.submenu?.map((subItem) => {
                  const subPath = subItem.href.split('?')[0]
                  const isSubActive = pathname === subPath || (subPath === coordPath && pathname.startsWith(coordPath))
                  return (
                    <a
                      key={subItem.href}
                      href={subItem.href}
                      className={getSubItemClass(isSubActive)}
                      aria-current={isSubActive ? 'page' : undefined}
                    >
                      <span className="truncate">{subItem.name}</span>
                    </a>
                  )
                })}
              </div>
            )
          })}
        </nav>

        {/* Footer: Usuário + Sair */}
        <div className={`mt-auto pt-3 border-t ${theme.divider} p-3 relative overflow-hidden bg-gradient-to-t from-blue-50/50 via-white to-white`}>
          <div className={`relative z-10 flex items-center mb-2.5 ${isCollapsed ? 'justify-center' : 'p-2 rounded-2xl bg-white border border-slate-200/75 shadow-sm'}`}>
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center font-black shrink-0 ${theme.avatar}`}
              style={!isSamuPortal ? { backgroundImage: theme.avatarBg } : undefined}
            >
              {user?.name?.charAt(0) || 'U'}
            </div>
            {!isCollapsed && (
              <div className="ml-2.5 overflow-hidden min-w-0 flex-1">
                <p className="text-[12.5px] font-extrabold text-slate-900 truncate leading-tight">{user?.name || 'Usuário'}</p>
                <p className={`text-[10.5px] truncate font-bold mt-0.5 ${theme.role}`}>
                  {roleDisplay}
                </p>
              </div>
            )}
          </div>
          <form action={logoutAction} className="relative z-10">
            <button
              type="submit"
              className={`w-full flex items-center ${isCollapsed ? 'justify-center' : 'justify-center gap-2 px-3.5'} py-2.5 text-[12.5px] font-bold text-red-600 bg-red-50/75 hover:bg-red-100/80 border border-red-200/60 rounded-xl transition-all duration-200 active:scale-[0.98]`}
              title={isCollapsed ? 'Sair da Conta' : ''}
            >
              <LogOut size={15} strokeWidth={2.3} />
              {!isCollapsed && 'Sair da Conta'}
            </button>
          </form>
        </div>
      </div>
    </>
  )
}
