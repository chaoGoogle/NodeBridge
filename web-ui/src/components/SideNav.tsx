import { memo } from 'react'
import {
  Blocks,
  DatabaseZap,
  LayoutDashboard,
  Settings2,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { GlassButton, GlassCard } from '@/components/liquid-glass'
import type { AdminState } from '@/types'

export type MainTab = 'overview' | 'security' | 'workspace' | 'system'

interface Props {
  activeTab: MainTab
  onSelectTab: (tab: MainTab) => void
  state: AdminState
  onClearCache: () => Promise<void>
}

export const SideNav = memo(function SideNav({
  activeTab,
  onSelectTab,
  state,
  onClearCache,
}: Props) {
  const runningTasks = (state.tasks ?? []).filter((t) => t.status === 'RUNNING').length
  const enabledPlugins = (state.plugins ?? []).filter((p) => p.enabled).length
  const totalPlugins = (state.plugins ?? []).length
  const isRelayOnline = Boolean(
    state.relay?.connected &&
      !state.relay?.disconnected_by_user &&
      (state.relay?.mcp_endpoint || state.relay?.public_url),
  )
  const autostartRunning = Boolean(state.autostart?.running)
  const cache = state.cache

  const navItems: Array<{
    id: MainTab
    label: string
    icon: typeof LayoutDashboard
    badge?: string
    dotColor?: string
  }> = [
    {
      id: 'overview',
      label: '总控台',
      icon: LayoutDashboard,
      badge: runningTasks > 0 ? `${runningTasks}` : undefined,
    },
    {
      id: 'security',
      label: '安全与隧道',
      icon: ShieldCheck,
      dotColor: isRelayOnline ? 'bg-emerald-400' : 'bg-slate-400/60',
    },
    {
      id: 'workspace',
      label: '工作区与插件',
      icon: Blocks,
      badge: totalPlugins > 0 ? `${enabledPlugins}/${totalPlugins}` : undefined,
    },
    {
      id: 'system',
      label: '系统与部署',
      icon: Settings2,
      dotColor: autostartRunning ? 'bg-sky-400' : 'bg-slate-400/60',
    },
  ]

  const hitRateText =
    cache && typeof cache.hit_rate === 'number' ? `${Math.round(cache.hit_rate)}%` : '0%'
  const entriesCount = cache?.entries ?? 0
  const maxEntries = cache?.max_entries ?? 512
  const hitsCount = cache?.hits ?? 0
  const missesCount = cache?.misses ?? 0
  const invalidationsCount = cache?.invalidations ?? 0

  return (
    <aside className="hidden md:flex w-[190px] shrink-0 flex-col min-h-0">
      <GlassCard className="flex h-full min-h-0 flex-col justify-between rounded-2xl p-2.5">
        {/* Persistent Navigation Items */}
        <nav aria-label="主导航栏" className="flex flex-col gap-1">
          <div className="px-2 pb-1.5 pt-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
            导航栏
          </div>
          {navItems.map((item) => {
            const Icon = item.icon
            const active = activeTab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`group flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-sky-500/20 text-sky-600 dark:text-sky-300 shadow-sm ring-1 ring-sky-400/30'
                    : 'text-[var(--foreground)]/80 hover:bg-slate-900/5 dark:hover:bg-white/8 hover:text-[var(--foreground)]'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active
                        ? 'text-sky-500 dark:text-sky-300'
                        : 'text-[var(--muted-foreground)] group-hover:text-[var(--foreground)]'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge ? (
                  <span
                    className={`shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                      active
                        ? 'bg-sky-500/25 text-sky-700 dark:text-sky-200'
                        : 'bg-slate-900/8 dark:bg-white/10 text-[var(--muted-foreground)]'
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : item.dotColor ? (
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${item.dotColor}`} />
                ) : null}
              </button>
            )
          })}
        </nav>

        {/* Smart MCP Cache Telemetry Card */}
        <div className="mt-3 rounded-xl bg-slate-900/5 dark:bg-white/6 p-2.5 border border-[var(--border)]">
          <div className="flex items-center justify-between gap-1.5">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold">
              <DatabaseZap className="h-3.5 w-3.5 text-emerald-400" />
              智能缓存
            </span>
            <span className="font-mono text-[11px] font-semibold text-emerald-500 dark:text-emerald-400">
              {hitRateText}
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[10px] text-[var(--muted-foreground)] font-mono">
            <span>条目 {entriesCount}/{maxEntries}</span>
            <span>命中 {hitsCount}</span>
          </div>
          {(missesCount > 0 || invalidationsCount > 0) && (
            <div className="mt-0.5 flex items-center justify-between text-[10px] text-[var(--muted-foreground)]/80 font-mono">
              <span>未命中 {missesCount}</span>
              <span>失效 {invalidationsCount}</span>
            </div>
          )}
          <div className="mt-2">
            <GlassButton
              size="sm"
              className="w-full justify-center"
              icon={<Trash2 className="h-3 w-3" />}
              disabled={entriesCount === 0}
              onClick={() => void onClearCache()}
            >
              清空缓存
            </GlassButton>
          </div>
        </div>
      </GlassCard>
    </aside>
  )
})
