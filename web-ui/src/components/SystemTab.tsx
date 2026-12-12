import { memo, useState } from 'react'
import { Cloud, FileText, Power, RefreshCw, Rocket, Server, Trash2 } from 'lucide-react'
import { GlassActionButton, GlassButton, GlassCard, GlassTabs } from '@/components/liquid-glass'
import type { AdminState } from '@/types'

interface Props {
  state: AdminState
  onStopService: () => Promise<void>
  onRestartService: () => Promise<void>
  onUninstallService: () => Promise<void>
  onLoadLogs: () => Promise<string>
  onSetupCheck: () => Promise<any>
  onInstallCloudflared: () => Promise<void>
  onSubmitDeploy: (payload: Record<string, any>) => Promise<void>
}

export const SystemTab = memo(function SystemTab({
  state,
  onStopService,
  onRestartService,
  onUninstallService,
  onLoadLogs,
  onSetupCheck,
  onInstallCloudflared,
  onSubmitDeploy,
}: Props) {
  const [subView, setSubView] = useState<'deploy' | 'logs'>('deploy')
  const [logs, setLogs] = useState('')
  const [checkResult, setCheckResult] = useState<string>('')
  const [relayMode, setRelayMode] = useState<'cloudflared_quick' | 'cloudflared_named' | 'external'>('cloudflared_quick')
  const [publicURL, setPublicURL] = useState('')
  const [tunnelToken, setTunnelToken] = useState('')

  const auto = state.autostart

  const handleLoadLogs = async () => {
    const txt = await onLoadLogs()
    setLogs(txt || '(暂无日志输出)')
  }

  const handleCheck = async () => {
    const res = await onSetupCheck()
    setCheckResult(JSON.stringify(res, null, 2))
  }

  const handleDeploy = async () => {
    const payload: Record<string, any> = { relay_mode: relayMode }
    if (publicURL.trim()) payload.public_url = publicURL.trim()
    if (tunnelToken.trim()) payload.tunnel_token = tunnelToken.trim()
    await onSubmitDeploy(payload)
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {/* Primary Service & Autostart Card */}
      <GlassCard className="shrink-0 rounded-2xl p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Server className="h-4 w-4 text-sky-400" />
            <span className="text-sm font-semibold">本机守护进程与自启动</span>
          </div>
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${auto?.running ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300' : 'bg-slate-500/20 text-slate-700 dark:text-slate-300'}`}>{auto?.installed ? (auto.running ? '运行中' : '已安装') : '前台模式'}</span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          <div className="nb-row rounded-xl p-2.5">
            <div className="text-[10px] text-[var(--muted-foreground)]">设备标识</div>
            <div className="mt-0.5 truncate font-mono font-medium">{state.device_id || '—'}</div>
          </div>
          <div className="nb-row rounded-xl p-2.5">
            <div className="text-[10px] text-[var(--muted-foreground)]">MCP 本地监听</div>
            <div className="mt-0.5 truncate font-mono font-medium">{state.mcp_listen || '—'}</div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <GlassActionButton
            size="sm"
            material="tinted"
            className="bg-sky-600 text-white"
            pendingLabel="重启中…"
            successLabel="已重启"
            resetAfter={2500}
            onAction={onRestartService}
          >
            <span className="inline-flex items-center gap-1.5">
              <RefreshCw className="h-3.5 w-3.5" /> 重启服务
            </span>
          </GlassActionButton>
          <GlassButton
            size="sm"
            material="tinted"
            className="bg-amber-600/90 text-white"
            icon={<Power className="h-3.5 w-3.5" />}
            onClick={() => void onStopService()}
          >
            停止服务
          </GlassButton>
          <GlassButton
            size="sm"
            material="tinted"
            className="bg-rose-600/90 text-white"
            icon={<Trash2 className="h-3.5 w-3.5" />}
            onClick={() => void onUninstallService()}
          >
            卸载自启动
          </GlassButton>
        </div>
      </GlassCard>

      {/* Direct Tabbed Panel: Deploy Wizard / Daemon Logs (No Accordion Folding) */}
      <GlassCard className="flex min-h-0 flex-1 flex-col rounded-2xl p-3.5">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            {subView === 'deploy' ? (
              <Rocket className="h-4 w-4 text-emerald-400" />
            ) : (
              <FileText className="h-4 w-4 text-sky-400" />
            )}
            <GlassTabs
              aria-label="System tools"
              size="sm"
              value={subView}
              onValueChange={(v) => setSubView(v as 'deploy' | 'logs')}
              options={[
                { value: 'deploy', label: '公网部署向导' },
                { value: 'logs', label: '守护进程日志' },
              ]}
            />
          </div>
          {subView === 'deploy' ? (
            <div className="flex flex-wrap gap-1.5">
              <GlassButton size="sm" onClick={() => void handleCheck()}>
                检测环境
              </GlassButton>
              <GlassActionButton
                size="sm"
                pendingLabel="安装中…"
                successLabel="安装完成"
                resetAfter={2500}
                onAction={onInstallCloudflared}
              >
                <span className="inline-flex items-center gap-1">
                  <Cloud className="h-3.5 w-3.5" /> 安装 cloudflared
                </span>
              </GlassActionButton>
            </div>
          ) : (
            <GlassButton size="sm" onClick={() => void handleLoadLogs()}>
              刷新最近 120 行
            </GlassButton>
          )}
        </div>

        <div className="mt-2.5 min-h-0 flex-1 overflow-y-auto pr-1 nb-scroll text-xs">
          {subView === 'deploy' ? (
            <div className="space-y-2.5">
              <div className="grid grid-cols-1 gap-2">
                <select
                  value={relayMode}
                  onChange={(e) => setRelayMode(e.target.value as any)}
                  className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--foreground)] outline-none"
                >
                  <option value="cloudflared_quick">Cloudflare Quick Tunnel（零域名快速体验）</option>
                  <option value="cloudflared_named">Cloudflare Named Tunnel（固定域名 + Token）</option>
                  <option value="external">External（自定义公网反代）</option>
                </select>

                {relayMode !== 'cloudflared_quick' && (
                  <input
                    value={publicURL}
                    onChange={(e) => setPublicURL(e.target.value)}
                    placeholder="公网地址，例如 https://mcp.yourdomain.com"
                    className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--foreground)] outline-none"
                  />
                )}
                {relayMode === 'cloudflared_named' && (
                  <input
                    value={tunnelToken}
                    onChange={(e) => setTunnelToken(e.target.value)}
                    placeholder="Cloudflare Tunnel Token"
                    type="password"
                    className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--foreground)] outline-none"
                  />
                )}
                <div className="flex justify-end">
                  <GlassActionButton
                    size="sm"
                    material="tinted"
                    className="bg-emerald-600 text-white"
                    pendingLabel="部署中…"
                    successLabel="部署已提交"
                    resetAfter={2500}
                    onAction={handleDeploy}
                  >
                    应用部署配置
                  </GlassActionButton>
                </div>
              </div>

              {checkResult && (
                <pre className="max-h-40 overflow-auto rounded-xl border border-[var(--border)] bg-slate-900/10 dark:bg-black/40 p-2.5 font-mono text-[11px] text-[var(--foreground)] nb-scroll">
                  {checkResult}
                </pre>
              )}
            </div>
          ) : (
            <pre className="h-full min-h-40 overflow-auto rounded-xl border border-[var(--border)] bg-slate-900/10 dark:bg-black/40 p-3 font-mono text-[11px] leading-relaxed text-[var(--foreground)] nb-scroll whitespace-pre-wrap">
              {logs || '点击右上角「刷新最近 120 行」按需拉取服务日志'}
            </pre>
          )}
        </div>
      </GlassCard>
    </div>
  )
})
