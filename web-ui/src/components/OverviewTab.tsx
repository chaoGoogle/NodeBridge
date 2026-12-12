import { memo, useState } from 'react'
import { Activity, KeyRound, ListChecks, Shield, Square, Terminal, Trash2 } from 'lucide-react'
import { GlassButton, GlassCard, GlassTabs } from '@/components/liquid-glass'
import { Switch } from '@/components/liquid-glass/controls/Switch'
import { formatTime } from '@/api'
import type { AdminState } from '@/types'

interface Props {
  state: AdminState
  onCancelTask: (id: string) => Promise<void>
  onClearPlan: () => Promise<void>
  onRevokeGrants: (wsId: string) => Promise<void>
  onToggleSecurityMode: (field: 'full_permissions' | 'allow_all_dirs', enabled: boolean) => Promise<void>
}

export const OverviewTab = memo(function OverviewTab({
  state,
  onCancelTask,
  onClearPlan,
  onRevokeGrants,
  onToggleSecurityMode,
}: Props) {
  const [feedMode, setFeedMode] = useState<'audit' | 'tasks'>('audit')
  const tasks = state.tasks ?? []
  const audits = state.audit ?? []
  const grants = state.grants ?? []
  const plan = state.plan
  const sec = state.security_mode ?? {}

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {/* Primary Live Feed Card (Audit / Tasks switcher inside single screen) */}
      <GlassCard className="flex min-h-0 flex-1 flex-col rounded-2xl p-3.5">
        <div className="flex shrink-0 items-center justify-between gap-2 pb-2.5 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            {feedMode === 'audit' ? (
              <Activity className="h-4 w-4 text-sky-400" />
            ) : (
              <Terminal className="h-4 w-4 text-emerald-400" />
            )}
            <span className="text-sm font-semibold">
              {feedMode === 'audit' ? '实时审计流' : '终端任务队列'}
            </span>
          </div>
          <GlassTabs
            aria-label="Feed view"
            size="sm"
            value={feedMode}
            onValueChange={(v) => setFeedMode(v as 'audit' | 'tasks')}
            options={[
              { value: 'audit', label: `审计 (${audits.length})` },
              { value: 'tasks', label: `任务 (${tasks.length})` },
            ]}
          />
        </div>

        <div className="mt-2.5 flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1 nb-scroll">
          {feedMode === 'audit' ? (
            audits.length === 0 ? (
              <div className="py-10 text-center text-xs text-[var(--muted-foreground)]">
                暂无审计记录
              </div>
            ) : (
              audits.map((ev) => (
                <div
                  key={ev.event_id}
                  className="nb-row flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-sky-400">{ev.tool}</span>
                      <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px]">
                        {ev.decision}
                      </span>
                      {ev.workspace_id && (
                        <span className="truncate text-[10px] text-[var(--muted-foreground)]">
                          @{ev.workspace_id}
                        </span>
                      )}
                    </div>
                    {(ev.args_summary || ev.error) && (
                      <p className="mt-0.5 truncate font-mono text-[10px] text-[var(--muted-foreground)]">
                        {ev.error ? `ERR: ${ev.error}` : ev.args_summary}
                      </p>
                    )}
                  </div>
                  <div className="shrink-0 text-right font-mono text-[10px] text-[var(--muted-foreground)]">
                    <div className={ev.status === 'FAILED' ? 'text-rose-400' : 'text-emerald-400'}>
                      {ev.status}
                    </div>
                    <div>{formatTime(ev.timestamp)}</div>
                  </div>
                </div>
              ))
            )
          ) : tasks.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--muted-foreground)]">
              暂无后台终端任务
            </div>
          ) : (
            tasks.map((t) => (
              <div key={t.id} className="nb-row rounded-xl px-3 py-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          t.status === 'RUNNING'
                            ? 'bg-sky-500/20 text-sky-400'
                            : t.status === 'SUCCEEDED'
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : 'bg-rose-500/20 text-rose-400'
                        }`}
                      >
                        {t.status}
                      </span>
                      <span className="truncate font-mono font-medium">
                        {t.executable || t.command || t.tool_name || 'task'}{' '}
                        {(t.args ?? []).join(' ')}
                      </span>
                    </div>
                    {(t.output_summary || t.output_tail) && (
                      <p className="mt-1 truncate font-mono text-[10px] text-[var(--muted-foreground)]">
                        {t.output_summary || t.output_tail}
                      </p>
                    )}
                  </div>
                  {t.status === 'RUNNING' && (
                    <GlassButton
                      size="sm"
                      material="tinted"
                      className="bg-rose-600/90 text-white"
                      icon={<Square className="h-3 w-3" />}
                      onClick={() => void onCancelTask(t.id)}
                    >
                      终止
                    </GlassButton>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </GlassCard>

      {/* Bottom-Right Expanded 3-Card Grid: Directly Visible Without Folding */}
      <div className="grid shrink-0 grid-cols-1 gap-3 md:grid-cols-3">
        {/* Card 1: Security Mode Quick Controls */}
        <GlassCard className="flex flex-col justify-between rounded-2xl p-3.5">
          <div className="flex items-center gap-1.5 pb-2 border-b border-[var(--border)]">
            <Shield className="h-3.5 w-3.5 text-amber-400" />
            <span className="text-xs font-semibold">安全模式控制</span>
          </div>
          <div className="mt-2.5 flex flex-col gap-2.5 text-xs">
            <Switch
              size="sm"
              label="完全权限（跳过审批）"
              checked={Boolean(sec.full_permissions)}
              onChange={(v) => void onToggleSecurityMode('full_permissions', v)}
            />
            <Switch
              size="sm"
              label="允许访问所有目录"
              checked={Boolean(sec.allow_all_dirs)}
              onChange={(v) => void onToggleSecurityMode('allow_all_dirs', v)}
            />
          </div>
        </GlassCard>

        {/* Card 2: Current Execution Plan */}
        <GlassCard className="flex flex-col rounded-2xl p-3.5 max-h-36">
          <div className="flex shrink-0 items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
            <div className="flex items-center gap-1.5">
              <ListChecks className="h-3.5 w-3.5 text-sky-400" />
              <span className="text-xs font-semibold">
                执行计划 ({plan?.steps?.length ?? 0})
              </span>
            </div>
            {Boolean(plan?.steps?.length) && (
              <GlassButton
                size="sm"
                icon={<Trash2 className="h-3 w-3" />}
                onClick={() => void onClearPlan()}
              >
                清空
              </GlassButton>
            )}
          </div>
          <div className="mt-2 flex-1 min-h-0 overflow-y-auto space-y-1 pr-1 nb-scroll text-xs">
            {!plan?.steps?.length ? (
              <p className="text-[11px] text-[var(--muted-foreground)]">AI 尚未写入分步计划</p>
            ) : (
              plan.steps.map((s, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="truncate">
                    {idx + 1}. {s.title}
                  </span>
                  <span className="shrink-0 font-mono text-[10px] text-sky-400">{s.status}</span>
                </div>
              ))
            )}
          </div>
        </GlassCard>

        {/* Card 3: Active Batch Grants */}
        <GlassCard className="flex flex-col rounded-2xl p-3.5 max-h-36">
          <div className="flex shrink-0 items-center gap-1.5 pb-2 border-b border-[var(--border)]">
            <KeyRound className="h-3.5 w-3.5 text-emerald-400" />
            <span className="text-xs font-semibold">临时授权 ({grants.length})</span>
          </div>
          <div className="mt-2 flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1 nb-scroll text-xs">
            {grants.length === 0 ? (
              <p className="text-[11px] text-[var(--muted-foreground)]">当前无临时批量授权</p>
            ) : (
              grants.map((g) => (
                <div key={g.workspace_id} className="flex items-center justify-between gap-1.5 text-[11px]">
                  <span className="truncate font-mono">
                    {g.workspace_id} · {formatTime(g.expires_at)}
                  </span>
                  <GlassButton size="sm" onClick={() => void onRevokeGrants(g.workspace_id)}>
                    撤销
                  </GlassButton>
                </div>
              ))
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  )
})
