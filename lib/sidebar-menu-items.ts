// ============================================================
// 🧩 DEFINIÇÕES DO MENU LATERAL (fora de "use server" para client+server)
//    - Usado por actions.ts (server), layout.tsx (RSC) e client components
// ============================================================
export type MenuAccessLevel = 'EVERYONE' | 'COORD_SETOR' | 'COORD_GERAL_ONLY' | 'SELECTED_USERS'

export const SIDEBAR_MENU_ITEMS = [
  { id: 'dashboard',       label: 'Dashboard',          defaultLevel: 'EVERYONE' as MenuAccessLevel },
  { id: 'escala',          label: 'Escala',             defaultLevel: 'COORD_SETOR' as MenuAccessLevel },
  { id: 'servidores',      label: 'Servidores',         defaultLevel: 'COORD_SETOR' as MenuAccessLevel },
  { id: 'folha_ponto',     label: 'Folha de Ponto',     defaultLevel: 'COORD_SETOR' as MenuAccessLevel },
  { id: 'declaracoes',     label: 'Declarações',        defaultLevel: 'COORD_SETOR' as MenuAccessLevel },
  { id: 'relatorios',      label: 'Relatórios',         defaultLevel: 'COORD_SETOR' as MenuAccessLevel },
  { id: 'permultas',       label: 'Permultas',          defaultLevel: 'COORD_GERAL_ONLY' as MenuAccessLevel },
  { id: 'coordenacao',     label: 'Coordenação',        defaultLevel: 'COORD_GERAL_ONLY' as MenuAccessLevel },
  { id: 'logs',            label: 'Logs de Login',      defaultLevel: 'COORD_GERAL_ONLY' as MenuAccessLevel },
  { id: 'trocas',          label: 'Trocas / Permutas',  defaultLevel: 'COORD_SETOR' as MenuAccessLevel },
  { id: 'folgas',          label: 'Faltas e Folgas',    defaultLevel: 'COORD_SETOR' as MenuAccessLevel },
  { id: 'downloads',       label: 'Downloads',          defaultLevel: 'EVERYONE' as MenuAccessLevel },
  { id: 'frases',          label: 'Frases Motivacionais', defaultLevel: 'COORD_GERAL_ONLY' as MenuAccessLevel },
  { id: 'permissoes_menu',  label: 'Permissões do Menu',   defaultLevel: 'SELECTED_USERS' as MenuAccessLevel },
  { id: 'cancelar_escala_passada', label: 'Cancelar Escalas Passadas', defaultLevel: 'SELECTED_USERS' as MenuAccessLevel },
] as const

export type SidebarMenuItemId = typeof SIDEBAR_MENU_ITEMS[number]['id']
export type SidebarReportItemId = 'management' | 'scheduled' | 'unscheduled'

export interface SidebarMenuPermissions {
  items: Record<SidebarMenuItemId, MenuAccessLevel>
  reports: {
    management: MenuAccessLevel
    scheduled: MenuAccessLevel
    unscheduled?: MenuAccessLevel
  }
  selectedUsers?: {
    items?: Partial<Record<SidebarMenuItemId, string[]>>
    reports?: Partial<Record<SidebarReportItemId, string[]>>
  }
  updatedAt?: string
  updatedBy?: string
}

export const DEFAULT_REPORTS_PERMISSIONS = {
  management: 'COORD_GERAL_ONLY' as MenuAccessLevel,
  scheduled: 'COORD_SETOR' as MenuAccessLevel,
  unscheduled: 'COORD_SETOR' as MenuAccessLevel,
}
