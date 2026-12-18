import { memo } from 'react'
import { Check, Clock, History, ShieldAlert, ShieldCheck, X, Zap } from 'lucide-react'
import {
  GlassButton,
  GlassCard,
  GlassCounter,
  GlassSlideToConfirm,
} from '@/components/liquid-glass'
import { formatTime } from '@/api'
import type { AdminState, ApprovalRequest, OAuthPendingRequest } from '@/types'

interface Props {
  state: AdminState
  onApprove: (id: string, mins: number) => Promise<void>
  onReject: (id: string) => Promise<void>
  onResolveOAuth: (reqId: string, approve: boolean) => Promise<void>
  onKillAll: () => Promise<void>
}

function DiffPreview({ diff }: { diff: string }) {
  const lines = diff.split('\n').slice(0, 24)
  return (
    <pre className="mt-2 max-h-32 overflow-auto rounded-lg bg-black/30 p-2 font-mono text-[11px] leading-relaxed nb-scroll">
      {lines.map((line, idx) => {
        const cls = line.startsWith('+')
          ? 'text-emerald-400'
          : line.startsWith('-')
            ? 'text-rose-400'
            : line.startsWith('@@')
              ? 'text-sky-400'
              : 'text-slate-300'
        return (
          <div key={idx} className={cls}>
            {line}
          </div>
        )
      })}
    </pre>
  )
}

const ApprovalCard = memo(function ApprovalCard({
  req,
  onApprove,
  onReject,
}: {
  req: ApprovalRequest
  onApprove: (id: string, mins: number) => Promise<void>
  onReject: (id: string) => Promise<void>
}) {
  return (
    <div className="nb-row rounded-xl p-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="rounded-md bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-400">
            {req.risk_level || 'L1'}
          </span>
          <span className="truncate font-mono font-semibold">{req.tool}</span>
        </div>
        {req.workspace_id && (
          <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-[var(--muted-foreground)]">
            {req.workspace_id}
          </span>
        )}
      </div>

      {(req.summary || req.reason) && (
        <p className="mt-1.5 text-[11px] text-[var(--muted-foreground)] line-clamp-2">
          {req.summary || req.reason}
        </p>
      )}

      {req.command_preview && (
        <pre className="mt-1.5 max-h-20 overflow-auto rounded-lg bg-black/25 p-2 font-mono text-[11px] text-sky-300 nb-scroll">
          {req.command_preview}
        </pre>
      )}
      {req.diff_preview && <DiffPreview diff={req.diff_preview} />}

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <GlassButton
          size="sm"
          material="tinted"
          className="bg-emerald-600 text-white"
          icon={<Check className="h-3.5 w-3.5" />}
          onClick={() => void onApprove(req.id, 0)}
        >
          批准单次
        </GlassButton>
        {req.allow_batch_ttl && (
          <GlassButton
            size="sm"
            icon={<Clock className="h-3.5 w-3.5" />}
            onClick={() => void onApprove(req.id, 15)}
          >
            15分钟
          </GlassButton>
        )}
        <GlassButton
          size="sm"
          material="tinted"
          className="bg-rose-600/90 text-white"
          icon={<X className="h-3.5 w-3.5" />}
          onClick={() => void onReject(req.id)}
        >
          拒绝
        </GlassButton>
      </div>
    </div>
  )
})

const OAuthCard = memo(function OAuthCard({
  req,
  onResolve,
}: {
  req: OAuthPendingRequest
  onResolve: (id: string, approve: boolean) => Promise<void>
}) {
  return (
    <div className="nb-row rounded-xl p-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-sky-400">OAuth 客户端接入</span>
        <span className="font-mono text-[10px] text-[var(--muted-foreground)]">
          {req.client_name || req.client_id}
        </span>
      </div>
      {req.redirect_uri && (
        <p className="mt-1 truncate font-mono text-[10px] text-[var(--muted-foreground)]">
          {req.redirect_uri}
        </p>
      )}
      <div className="mt-2 flex items-center gap-1.5">
        <GlassButton
          size="sm"
          material="tinted"
          className="bg-sky-600 text-white"
          onClick={() => void onResolve(req.id, true)}
        >
          允许接入
        </GlassButton>
        <GlassButton
          size="sm"
          material="tinted"
          className="bg-rose-600/90 text-white"
          onClick={() => void onResolve(req.id, false)}
        >
          拒绝
        </GlassButton>
      </div>
    </div>
  )
})

function formatHistoryBadge(req: ApprovalRequest): { label: string; className: string } {
  const status = (req.status || '').toUpperCase()
  const approver = (req.approver || '').toLowerCase()
  if (status === 'REJECTED') {
    return { label: '已拒绝', className: 'bg-rose-500/20 text-rose-600 dark:text-rose-300' }
  }
  if (status === 'TIMED_OUT') {
    return { label: '已超时', className: 'bg-amber-500/20 text-amber-700 dark:text-amber-300' }
  }
  if (status === 'CANCELLED') {
    return { label: '已取消', className: 'bg-slate-500/20 text-slate-600 dark:text-slate-300' }
  }
  if (approver === 'full-permissions-mode') {
    return { label: '全权限放行', className: 'bg-sky-500/20 text-sky-600 dark:text-sky-300' }
  }
  if (req.decision_note?.includes('限时批量授权')) {
    return { label: '授权放行', className: 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300' }
  }
  return { label: '已批准', className: 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300' }
}

const ApprovalHistoryRow = memo(function ApprovalHistoryRow({ req }: { req: ApprovalRequest }) {
  const badge = formatHistoryBadge(req)
  const detail = req.summary || req.target_path || req.decision_note || req.reason
  return (
    <div className="nb-row rounded-xl px-2.5 py-2 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="shrink-0 rounded-md bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-600 dark:text-amber-400">
            {req.risk_level || 'L1'}
          </span>
          <span className="truncate font-mono font-semibold text-[11px]">{req.tool}</span>
          {req.workspace_id && (
            <span className="shrink-0 text-[10px] text-[var(--muted-foreground)]">
              @{req.workspace_id}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${badge.className}`}>
            {badge.label}
          </span>
          <span className="font-mono text-[10px] text-[var(--muted-foreground)]">
            {formatTime(req.resolved_at || req.created_at)}
          </span>
        </div>
      </div>
      {detail && (
        <p className="mt-1 truncate text-[10px] text-[var(--muted-foreground)]">
          {detail}
        </p>
      )}
    </div>
  )
})

export const ApprovalsPanel = memo(function ApprovalsPanel({
  state,
  onApprove,
  onReject,
  onResolveOAuth,
  onKillAll,
}: Props) {
  const pending = state.pending ?? []
  const oauthPending = state.oauth_pending ?? []
  const totalPending = pending.length + oauthPending.length
  const runningTasks = (state.tasks ?? []).filter((t) => t.status === 'RUNNING').length
  const workspacesCount = (state.workspaces ?? []).length
  const auditCount = (state.audit ?? []).length
  const isFullPerms = Boolean(state.security_mode?.full_permissions)
  const isPaused = Boolean(state.pause?.paused)

  const recentHistory: ApprovalRequest[] =
    (state.approval_history && state.approval_history.length > 0
      ? state.approval_history
      : (state.audit ?? [])
          .filter(
            (ev) =>
              !ev.tool.startsWith('admin.') &&
              ((ev.risk_level && ev.risk_level !== 'L0') || ev.decision !== 'AUTO_ALLOW'),
          )
          .slice(0, 15)
          .map((ev) => ({
            id: ev.event_id,
            tool: ev.tool,
            workspace_id: ev.workspace_id,
            risk_level: ev.risk_level || 'L1',
            summary: ev.args_summary,
            status:
              ev.decision === 'REJECTED'
                ? 'REJECTED'
                : ev.decision === 'TIMED_OUT'
                  ? 'TIMED_OUT'
                  : ev.decision === 'CANCELLED' || ev.decision === 'PAUSED'
                    ? 'CANCELLED'
                    : 'APPROVED',
            approver: ev.approver || (ev.decision === 'AUTO_ALLOW_FULL_PERMISSIONS' ? 'full-permissions-mode' : ''),
            decision_note: ev.error || ev.decision,
            resolved_at: ev.timestamp,
          }))).slice(0, 15)

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {/* Compact 4-Metric Liquid Glass KPI Strip */}
      <GlassCard className="shrink-0 rounded-2xl p-3">
        <div className="grid grid-cols-4 gap-2 text-center">
          <div className="rounded-xl bg-slate-900/5 dark:bg-white/8 py-1.5 px-1">
            <div className="text-[11px] font-medium text-[var(--muted-foreground)]">待审批</div>
            <div className="mt-0.5 text-lg font-semibold text-amber-500 dark:text-amber-400">
              <GlassCounter value={totalPending} />
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/5 dark:bg-white/8 py-1.5 px-1">
            <div className="text-[11px] font-medium text-[var(--muted-foreground)]">运行任务</div>
            <div className="mt-0.5 text-lg font-semibold text-sky-600 dark:text-sky-400">
              <GlassCounter value={runningTasks} />
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/5 dark:bg-white/8 py-1.5 px-1">
            <div className="text-[11px] font-medium text-[var(--muted-foreground)]">工作区</div>
            <div className="mt-0.5 text-lg font-semibold text-emerald-600 dark:text-emerald-400">
              <GlassCounter value={workspacesCount} />
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/5 dark:bg-white/8 py-1.5 px-1">
            <div className="text-[11px] font-medium text-[var(--muted-foreground)]">近期审计</div>
            <div className="mt-0.5 text-lg font-semibold text-[var(--foreground)]">
              <GlassCounter value={auditCount} />
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Priority Approvals Deck (fills remaining left-column height cleanly) */}
      <GlassCard className="flex min-h-0 flex-1 flex-col rounded-2xl p-3.5">
        <div className="flex shrink-0 items-center justify-between gap-2 pb-2.5 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            {totalPending > 0 ? (
              <ShieldAlert className="h-4 w-4 text-amber-400" />
            ) : (
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
            )}
            <span className="text-sm font-semibold">实时审批队列</span>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
              totalPending > 0
                ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                : isPaused
                  ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                  : isFullPerms
                    ? 'bg-sky-500/20 text-sky-700 dark:text-sky-300'
                    : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
            }`}
          >
            {totalPending > 0
              ? `${totalPending} 待处理`
              : isPaused
                ? '已暂停'
                : isFullPerms
                  ? '全权限放行'
                  : '空闲'}
          </span>
        </div>

        <div className="mt-2.5 flex-1 min-h-0 overflow-y-auto space-y-2 pr-1 nb-scroll">
          {isFullPerms && totalPending === 0 && (
            <div className="flex items-center gap-2 rounded-xl bg-sky-500/10 border border-sky-400/20 px-2.5 py-2 text-[11px] text-sky-700 dark:text-sky-300">
              <Zap className="h-3.5 w-3.5 shrink-0 text-sky-500 dark:text-sky-400" />
              <span className="truncate">完全权限已开启 · 敏感操作自动放行并记入下方记录</span>
            </div>
          )}

          {totalPending > 0 && (
            <>
              {oauthPending.map((req) => (
                <OAuthCard key={req.id} req={req} onResolve={onResolveOAuth} />
              ))}
              {pending.map((req) => (
                <ApprovalCard
                  key={req.id}
                  req={req}
                  onApprove={onApprove}
                  onReject={onReject}
                />
              ))}
            </>
          )}

          {recentHistory.length > 0 ? (
            <div className="space-y-1.5 pt-0.5">
              <div className="flex items-center justify-between px-1 text-[10px] font-medium text-[var(--muted-foreground)]">
                <span className="flex items-center gap-1">
                  <History className="h-3 w-3" />
                  近期审批记录
                </span>
                <span className="font-mono">{recentHistory.length} 条</span>
              </div>
              {recentHistory.map((req) => (
                <ApprovalHistoryRow key={req.id} req={req} />
              ))}
            </div>
          ) : totalPending === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-6">
              <ShieldCheck className="h-9 w-9 text-emerald-400/70 mb-2" />
              <p className="text-xs font-medium">全部就绪 · 当前无待审批请求</p>
              <p className="mt-1 text-[11px] text-[var(--muted-foreground)]">
                L1/L2 敏感写操作与 OAuth 接入将实时推送至此
              </p>
            </div>
          ) : null}
        </div>

        {/* Deliberate Slide-to-Confirm Emergency Kill-All */}
        <div className="mt-3 shrink-0 pt-2.5 border-t border-[var(--border)]">
          <GlassSlideToConfirm
            size="sm"
            pendingLabel="正在急停…"
            successLabel="已触发急停"
            errorLabel="急停失败"
            fillClassName="bg-rose-600/80"
            onConfirm={onKillAll}
          >
            右滑触发紧急急停 (Kill-All)
          </GlassSlideToConfirm>
        </div>
      </GlassCard>
    </div>
  )
})
