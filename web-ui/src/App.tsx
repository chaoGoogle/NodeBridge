import { useCallback, useEffect, useRef, useState } from 'react'
import { KeyRound, Moon, Pause, Play, RefreshCw, Shield, Sun } from 'lucide-react'
import {
  GlassActionButton,
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
  GlassCard,
  GlassTabs,
} from '@/components/liquid-glass'
import { GlassToaster, toast } from '@/components/liquid-glass/glass-toast'
import { apiRequest, getInitialToken, persistToken } from '@/api'
import { ApprovalsPanel } from '@/components/ApprovalsPanel'
import { OverviewTab } from '@/components/OverviewTab'
import { SecurityTab } from '@/components/SecurityTab'
import { WorkspaceTab } from '@/components/WorkspaceTab'
import { SystemTab } from '@/components/SystemTab'
import type { AdminState } from '@/types'

type MainTab = 'overview' | 'security' | 'workspace' | 'system'

export default function App() {
  const [token, setToken] = useState<string>(() => getInitialToken())
  const [tokenDraft, setTokenDraft] = useState<string>(() => getInitialToken())
  const [showAuthModal, setShowAuthModal] = useState<boolean>(() => !getInitialToken())
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const attr = document.documentElement.getAttribute('data-theme')
    return attr === 'light' ? 'light' : 'dark'
  })
  const [activeTab, setActiveTab] = useState<MainTab>('overview')
  const [state, setState] = useState<AdminState>({})
  const [connected, setConnected] = useState(false)
  const lastDigestRef = useRef<string>('')
  const debounceRef = useRef<number | null>(null)

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark'
      const el = document.documentElement
      el.setAttribute('data-theme', next)
      el.classList.toggle('dark', next === 'dark')
      el.style.colorScheme = next
      try {
        localStorage.setItem('nb_theme', next)
      } catch {
        // ignore
      }
      return next
    })
  }, [])

  const refreshState = useCallback(
    async (force = false) => {
      if (!token) return
      try {
        const data = await apiRequest<AdminState>(token, '/api/state')
        const digest = JSON.stringify(data)
        if (force || digest !== lastDigestRef.current) {
          lastDigestRef.current = digest
          setState(data)
        }
        setConnected(true)
        setShowAuthModal(false)
      } catch (err: any) {
        setConnected(false)
        if (err?.status === 401 || err?.status === 403) {
          setShowAuthModal(true)
        }
      }
    },
    [token],
  )

  const scheduleRefresh = useCallback(() => {
    if (debounceRef.current !== null) return
    debounceRef.current = window.setTimeout(() => {
      debounceRef.current = null
      void refreshState(false)
    }, 220)
  }, [refreshState])

  useEffect(() => {
    if (!token) return
    void refreshState(true)

    const es = new EventSource(`/api/events?token=${encodeURIComponent(token)}`)
    es.onopen = () => setConnected(true)
    es.onmessage = () => scheduleRefresh()
    es.onerror = () => setConnected(false)

    const poll = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshState(false)
      }
    }, 8000)

    return () => {
      es.close()
      window.clearInterval(poll)
      if (debounceRef.current !== null) {
        window.clearTimeout(debounceRef.current)
        debounceRef.current = null
      }
    }
  }, [token, refreshState, scheduleRefresh])

  const runAction = useCallback(
    async (fn: () => Promise<any>, okMsg?: string) => {
      try {
        const res = await fn()
        if (okMsg) toast.success(okMsg)
        await refreshState(true)
        return res
      } catch (err: any) {
        toast.error(err?.message || '操作失败')
        throw err
      }
    },
    [refreshState],
  )

  const handleSaveToken = async () => {
    const trimmed = tokenDraft.trim()
    if (!trimmed) {
      toast.error('请输入 Admin Token')
      return
    }
    persistToken(trimmed)
    setToken(trimmed)
    setShowAuthModal(false)
  }

  const isPaused = Boolean(state.pause?.paused)
  const isRelayOnline = Boolean(state.relay?.allow_remote_traffic && state.relay?.public_url)

  return (
    <div className="nb-stage relative flex h-dvh w-screen flex-col overflow-hidden p-3 gap-3">
      <GlassToaster side="bottom" align="end" offset={16} />

      {/* Top Floating Single-Row Liquid Glass Header */}
      <header className="shrink-0">
        <GlassCard className="flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2">
          {/* Brand + Live Status */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-sm">
              <Shield className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold tracking-tight">NodeBridge</span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                    !connected
                      ? 'bg-rose-500/20 text-rose-600 dark:text-rose-300'
                      : isPaused
                        ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                        : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      !connected ? 'bg-rose-500' : isPaused ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                  />
                  {!connected ? '未连接' : isPaused ? '已暂停' : isRelayOnline ? '公网在线' : '本地在线'}
                </span>
              </div>
              <div className="truncate font-mono text-[10px] text-[var(--muted-foreground)]">
                {state.mcp_listen || '127.0.0.1:18765'}
              </div>
            </div>
          </div>

          {/* Center Primary Navigation Tabs (Travelling Liquid Glass Lens) */}
          <div className="hidden md:block">
            <GlassTabs
              aria-label="Console Navigation"
              size="sm"
              value={activeTab}
              onValueChange={(v) => setActiveTab(v as MainTab)}
              options={[
                { value: 'overview', label: '总控台' },
                { value: 'security', label: '安全与隧道' },
                { value: 'workspace', label: '工作区与插件' },
                { value: 'system', label: '系统与部署' },
              ]}
            />
          </div>

          {/* Right Quick Actions Group */}
          <div className="flex items-center gap-2 shrink-0">
            <GlassActionButton
              size="sm"
              material="tinted"
              className={isPaused ? 'bg-emerald-600 text-white' : 'bg-amber-600/90 text-white'}
              pendingLabel="处理中…"
              successLabel={isPaused ? '已恢复' : '已暂停'}
              resetAfter={1800}
              onAction={() =>
                runAction(
                  () =>
                    isPaused
                      ? apiRequest(token, '/api/kill-switch/resume', { method: 'POST' })
                      : apiRequest(token, '/api/kill-switch/pause', {
                          method: 'POST',
                          body: JSON.stringify({ reason: '用户在控制台暂停新任务' }),
                        }),
                )
              }
            >
              <span className="inline-flex items-center gap-1">
                {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                {isPaused ? '恢复' : '暂停'}
              </span>
            </GlassActionButton>

            <GlassButtonGroup size="sm">
              <GlassButtonGroupItem
                aria-label="刷新状态"
                onClick={() => void refreshState(true)}
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </GlassButtonGroupItem>
              <GlassButtonGroupSeparator />
              <GlassButtonGroupItem aria-label="切换明暗主题" onClick={toggleTheme}>
                {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              </GlassButtonGroupItem>
              <GlassButtonGroupSeparator />
              <GlassButtonGroupItem
                aria-label="配置管理令牌"
                onClick={() => {
                  setTokenDraft(token)
                  setShowAuthModal(true)
                }}
              >
                <KeyRound className="h-3.5 w-3.5" />
              </GlassButtonGroupItem>
            </GlassButtonGroup>
          </div>
        </GlassCard>
      </header>

      {/* Mobile Compact Tab Switcher */}
      <div className="md:hidden shrink-0 flex justify-center">
        <GlassTabs
          aria-label="Console Navigation Mobile"
          size="sm"
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as MainTab)}
          options={[
            { value: 'overview', label: '总控' },
            { value: 'security', label: '隧道' },
            { value: 'workspace', label: '工作区' },
            { value: 'system', label: '系统' },
          ]}
        />
      </div>

      {/* Main Single-Screen 2-Column Cockpit (strictly bounded to remaining viewport height) */}
      <main className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-12 overflow-hidden">
        {/* Left Column: Persistent KPI + Live Approvals + Slide-to-Kill */}
        <section className="min-h-0 lg:col-span-5 xl:col-span-4 overflow-hidden">
          <ApprovalsPanel
            state={state}
            onApprove={(id, mins) =>
              runAction(
                () =>
                  apiRequest(token, `/api/approvals/${id}/approve`, {
                    method: 'POST',
                    body: JSON.stringify({ grant_minutes: mins, approver: 'web-console' }),
                  }),
                mins > 0 ? `已批准并授予 ${mins} 分钟临时权限` : '已批准单次执行',
              )
            }
            onReject={(id) =>
              runAction(
                () =>
                  apiRequest(token, `/api/approvals/${id}/reject`, {
                    method: 'POST',
                    body: JSON.stringify({ note: '控制台拒绝', approver: 'web-console' }),
                  }),
                '已拒绝该请求',
              )
            }
            onResolveOAuth={(reqId, approveFlag) =>
              runAction(
                () =>
                  apiRequest(token, `/api/oauth/requests/${reqId}/${approveFlag ? 'approve' : 'deny'}`, {
                    method: 'POST',
                    body: JSON.stringify({
                      read_only: false,
                      allowed_workspaces: [],
                      note: approveFlag ? '控制台批准' : '控制台拒绝',
                    }),
                  }),
                approveFlag ? '已允许 OAuth 客户端接入' : '已拒绝 OAuth 请求',
              )
            }
            onKillAll={() =>
              runAction(
                () =>
                  apiRequest(token, '/api/kill-switch/kill-all', {
                    method: 'POST',
                    body: JSON.stringify({ reason: '用户在控制台触发一键急停' }),
                  }),
                '已触发紧急急停，全部运行中任务已终止',
              )
            }
          />
        </section>

        {/* Right Column: Focused Single-Screen Tab View with Collapsible Secondary Accordions */}
        <section className="min-h-0 lg:col-span-7 xl:col-span-8 overflow-hidden">
          {activeTab === 'overview' && (
            <OverviewTab
              state={state}
              onCancelTask={(id) =>
                runAction(
                  () => apiRequest(token, `/api/tasks/${id}/cancel`, { method: 'POST' }),
                  '已发送终止信号',
                )
              }
              onClearPlan={() =>
                runAction(
                  () => apiRequest(token, '/api/workflow/plan', { method: 'DELETE' }),
                  '已清空执行计划',
                )
              }
              onRevokeGrants={(wsId) =>
                runAction(
                  () =>
                    apiRequest(token, '/api/grants/revoke', {
                      method: 'POST',
                      body: JSON.stringify({ workspace_id: wsId }),
                    }),
                  '已撤销临时授权',
                )
              }
              onToggleSecurityMode={(field, enabled) =>
                runAction(
                  () =>
                    apiRequest(token, '/api/security/mode', {
                      method: 'POST',
                      body: JSON.stringify({ [field]: enabled }),
                    }),
                  '安全模式已更新',
                )
              }
            />
          )}

          {activeTab === 'security' && (
            <SecurityTab
              state={state}
              onConnectRelay={() =>
                runAction(
                  () => apiRequest(token, '/api/relay/connect', { method: 'POST' }),
                  '正在连接公网隧道',
                )
              }
              onDisconnectRelay={() =>
                runAction(
                  () =>
                    apiRequest(token, '/api/relay/disconnect', {
                      method: 'POST',
                      body: JSON.stringify({ reason: '用户在控制台一键断开隧道' }),
                    }),
                  '已断开公网流量',
                )
              }
              onCreatePairingCode={(readOnly) =>
                runAction(
                  () =>
                    apiRequest(token, '/api/oauth/pairing-codes', {
                      method: 'POST',
                      body: JSON.stringify({ read_only: readOnly, allowed_workspaces: [], note: 'web-console' }),
                    }),
                  '已生成新配对码',
                )
              }
              onRevokeClient={(clientId) =>
                runAction(
                  () => apiRequest(token, `/api/oauth/clients/${clientId}/revoke`, { method: 'POST' }),
                  '已吊销该客户端授权',
                )
              }
              onRevokeAllOAuth={() =>
                runAction(
                  () => apiRequest(token, '/api/oauth/revoke-all', { method: 'POST' }),
                  '已吊销全部 OAuth 授权',
                )
              }
            />
          )}

          {activeTab === 'workspace' && (
            <WorkspaceTab
              state={state}
              onPickFolder={async (initialPath) => {
                try {
                  const res = await apiRequest<{ path?: string }>(token, '/api/fs/pick-folder', {
                    method: 'POST',
                    body: JSON.stringify({
                      initial_path: initialPath,
                      title: '选择要授权给 NodeBridge 的本机目录',
                    }),
                  })
                  return res?.path || ''
                } catch (err: any) {
                  toast.error(err?.message || '目录选择取消或不可用')
                  return ''
                }
              }}
              onAddWorkspace={(id, root, readOnly) =>
                runAction(
                  () =>
                    apiRequest(token, '/api/workspaces', {
                      method: 'POST',
                      body: JSON.stringify({ id, root, read_only: readOnly }),
                    }),
                  `已添加工作区 ${id}`,
                )
              }
              onDeleteWorkspace={(id) =>
                runAction(
                  () => apiRequest(token, `/api/workspaces/${encodeURIComponent(id)}`, { method: 'DELETE' }),
                  `已移除工作区 ${id}`,
                )
              }
              onTogglePlugin={(id, enabled) =>
                runAction(
                  () =>
                    apiRequest(token, `/api/plugins/${encodeURIComponent(id)}/toggle`, {
                      method: 'POST',
                      body: JSON.stringify({ enabled }),
                    }),
                  `插件 ${id} 已${enabled ? '启用' : '停用'}`,
                )
              }
              onPluginHealthCheck={() =>
                runAction(
                  () => apiRequest(token, '/api/plugins/health-check', { method: 'POST' }),
                  '插件健康检查已完成',
                )
              }
              onDeleteMemory={(wsId, key) =>
                runAction(
                  () =>
                    apiRequest(
                      token,
                      `/api/workflow/memory?workspace_id=${encodeURIComponent(wsId)}&key=${encodeURIComponent(key)}`,
                      { method: 'DELETE' },
                    ),
                  '已删除项目记忆',
                )
              }
              onViewSkill={async (name) => {
                const res = await apiRequest<{ content?: string }>(
                  token,
                  `/api/workflow/skills?name=${encodeURIComponent(name)}`,
                )
                return res?.content || '(空技能内容)'
              }}
              onDeleteSkill={(name) =>
                runAction(
                  () => apiRequest(token, `/api/workflow/skills?name=${encodeURIComponent(name)}`, { method: 'DELETE' }),
                  `已删除技能 ${name}`,
                )
              }
            />
          )}

          {activeTab === 'system' && (
            <SystemTab
              state={state}
              onRestartService={() =>
                runAction(
                  () => apiRequest(token, '/api/service/restart', { method: 'POST' }),
                  '服务正在重启…',
                )
              }
              onUninstallService={() =>
                runAction(
                  () =>
                    apiRequest(token, '/api/service/uninstall', {
                      method: 'POST',
                      body: JSON.stringify({ purge_env: false }),
                    }),
                  '已卸载开机自启动',
                )
              }
              onLoadLogs={async () => {
                const res = await apiRequest<{ lines?: string[]; content?: string }>(
                  token,
                  '/api/service/logs?lines=120',
                )
                return res?.content || (res?.lines ?? []).join('\n')
              }}
              onSetupCheck={() => apiRequest(token, '/api/setup/check')}
              onInstallCloudflared={() =>
                runAction(
                  () => apiRequest(token, '/api/setup/install-cloudflared', { method: 'POST' }),
                  'cloudflared 安装完成',
                )
              }
              onSubmitDeploy={(payload) =>
                runAction(
                  () =>
                    apiRequest(token, '/api/setup/deploy', {
                      method: 'POST',
                      body: JSON.stringify(payload),
                    }),
                  '公网部署配置已应用',
                )
              }
            />
          )}
        </section>
      </main>

      {/* Admin Token Auth Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-md p-4">
          <div className="w-full max-w-md">
            <GlassCard className="rounded-2xl p-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/20 text-sky-400">
                  <KeyRound className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold">连接 NodeBridge 本地控制台</h2>
                  <p className="text-[11px] text-[var(--muted-foreground)]">
                    请输入终端启动日志中打印的 Admin Token
                  </p>
                </div>
              </div>
              <input
                type="password"
                value={tokenDraft}
                onChange={(e) => setTokenDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void handleSaveToken()
                }}
                placeholder="粘贴 admin_token…"
                className="mt-4 w-full rounded-xl border border-[var(--border-strong)] bg-black/25 px-3 py-2 font-mono text-xs outline-none focus:border-sky-400"
                autoFocus
              />
              <div className="mt-4 flex justify-end gap-2">
                {connected && (
                  <GlassButton size="sm" onClick={() => setShowAuthModal(false)}>
                    取消
                  </GlassButton>
                )}
                <GlassButton
                  size="sm"
                  material="tinted"
                  className="bg-sky-600 text-white"
                  onClick={() => void handleSaveToken()}
                >
                  连接控制台
                </GlassButton>
              </div>
            </GlassCard>
          </div>
        </div>
      )}
    </div>
  )
}
