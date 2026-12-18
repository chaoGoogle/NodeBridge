import { memo, useEffect, useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2, Cloud, FileText, Power, RefreshCw, Rocket, Server, Trash2, XCircle } from 'lucide-react'
import { GlassButton, GlassCard, GlassTabs } from '@/components/liquid-glass'
import { toast } from '@/components/liquid-glass/glass-toast'
import { Switch } from '@/components/liquid-glass/controls/Switch'
import type { AdminState, SetupCheckResult } from '@/types'

interface Props {
  state: AdminState
  onStopService: () => Promise<void>
  onRestartService: () => Promise<void>
  onUninstallService: () => Promise<void>
  onLoadLogs: () => Promise<string>
  onSetupCheck: () => Promise<SetupCheckResult>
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
  const [checkResult, setCheckResult] = useState<SetupCheckResult | null>(null)
  const [relayMode, setRelayMode] = useState<'cloudflared_quick' | 'cloudflared_named' | 'external'>('cloudflared_named')
  const [publicURL, setPublicURL] = useState('')
  const [tunnelToken, setTunnelToken] = useState('')
  const [restartAfter, setRestartAfter] = useState(true)
  const [hasSavedToken, setHasSavedToken] = useState(false)
  const [confirmSvcAction, setConfirmSvcAction] = useState<'stop' | 'uninstall' | null>(null)
  const userEditedRef = useRef(false)

  const auto = state.autostart

  useEffect(() => {
    if (userEditedRef.current) return
    const mode = state.relay?.mode
    if (mode === 'cloudflared_quick' || mode === 'cloudflared_named' || mode === 'external') {
      setRelayMode(mode)
    }
    if (state.relay?.public_url && mode !== 'cloudflared_quick') {
      setPublicURL(state.relay.public_url.replace(/\/mcp\/?$/, ''))
    }
  }, [state.relay?.mode, state.relay?.public_url])

  const handleLoadLogs = async () => {
    try {
      const txt = await onLoadLogs()
      setLogs(txt || '(暂无日志输出)')
    } catch (err: any) {
      toast.error(err?.message || '拉取服务日志失败')
    }
  }

  const handleCheck = async () => {
    try {
      const res = await onSetupCheck()
      setCheckResult(res)
      const cfg = res?.current_config
      if (cfg) {
        setHasSavedToken(Boolean(cfg.has_tunnel_token))
        if (!userEditedRef.current) {
          if (
            cfg.relay_mode === 'cloudflared_quick' ||
            cfg.relay_mode === 'cloudflared_named' ||
            cfg.relay_mode === 'external'
          ) {
            setRelayMode(cfg.relay_mode)
          }
          if (cfg.public_url) {
            setPublicURL(cfg.public_url.replace(/\/mcp\/?$/, ''))
          }
        }
      }
    } catch (err: any) {
      toast.error(err?.message || '环境检测失败')
    }
  }

  const handleDeploy = async () => {
    const payload: Record<string, any> = {
      relay_mode: relayMode,
      restart_after: restartAfter,
    }
    const cleanURL = publicURL.trim().replace(/\/mcp\/?$/, '').replace(/\/+$/, '')
    if (relayMode !== 'cloudflared_quick' && cleanURL) {
      payload.public_url = cleanURL
    }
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
          <GlassButton
            size="sm"
            material="tinted"
            className="bg-sky-600 text-white"
            icon={<RefreshCw className="h-3.5 w-3.5" />}
            iconPosition="start"
            onClick={() => onRestartService()}
          >
            重启服务
          </GlassButton>
          {confirmSvcAction === 'stop' ? (
            <div className="flex items-center gap-1.5">
              <GlassButton
                size="sm"
                material="tinted"
                className="bg-amber-600 text-white"
                onClick={() => {
                  setConfirmSvcAction(null)
                  void onStopService()
                }}
              >
                确认停止服务
              </GlassButton>
              <GlassButton size="sm" onClick={() => setConfirmSvcAction(null)}>
                取消
              </GlassButton>
            </div>
          ) : (
            <GlassButton
              size="sm"
              material="tinted"
              className="bg-amber-600/90 text-white"
              icon={<Power className="h-3.5 w-3.5" />}
              iconPosition="start"
              onClick={() => setConfirmSvcAction('stop')}
            >
              停止服务
            </GlassButton>
          )}
          {confirmSvcAction === 'uninstall' ? (
            <div className="flex items-center gap-1.5">
              <GlassButton
                size="sm"
                material="tinted"
                className="bg-rose-600 text-white"
                onClick={() => {
                  setConfirmSvcAction(null)
                  void onUninstallService()
                }}
              >
                确认卸载
              </GlassButton>
              <GlassButton size="sm" onClick={() => setConfirmSvcAction(null)}>
                取消
              </GlassButton>
            </div>
          ) : (
            <GlassButton
              size="sm"
              material="tinted"
              className="bg-rose-600/90 text-white"
              icon={<Trash2 className="h-3.5 w-3.5" />}
              iconPosition="start"
              onClick={() => setConfirmSvcAction('uninstall')}
            >
              卸载自启动
            </GlassButton>
          )}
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
              onValueChange={(v) => {
                const next = v as 'deploy' | 'logs'
                setSubView(next)
                if (next === 'logs' && !logs) {
                  void handleLoadLogs()
                }
              }}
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
              <GlassButton
                size="sm"
                icon={<Cloud className="h-3.5 w-3.5" />}
                iconPosition="start"
                onClick={() => onInstallCloudflared()}
              >
                安装 cloudflared
              </GlassButton>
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
                  onChange={(e) => {
                    userEditedRef.current = true
                    setRelayMode(e.target.value as any)
                  }}
                  className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--foreground)] outline-none"
                >
                  <option value="cloudflared_quick">Cloudflare Quick Tunnel（零域名快速体验）</option>
                  <option value="cloudflared_named">Cloudflare Named Tunnel（固定域名 + Token）</option>
                  <option value="external">External（自定义公网反代）</option>
                </select>

                {relayMode !== 'cloudflared_quick' && (
                  <input
                    value={publicURL}
                    onChange={(e) => {
                      userEditedRef.current = true
                      setPublicURL(e.target.value)
                    }}
                    placeholder="公网根域名，例如 https://mcp.yourdomain.com（无需加 /mcp）"
                    className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--foreground)] outline-none"
                  />
                )}
                {relayMode === 'cloudflared_named' && (
                  <input
                    value={tunnelToken}
                    onChange={(e) => {
                      userEditedRef.current = true
                      setTunnelToken(e.target.value)
                    }}
                    placeholder={
                      hasSavedToken
                        ? '已保存 Tunnel Token（留空沿用已有 Token，填写则覆盖）'
                        : 'Cloudflare Tunnel Token（若 service.env 已保存可留空）'
                    }
                    type="password"
                    className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--foreground)] outline-none"
                  />
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <Switch
                    size="sm"
                    label="保存后自动重启服务生效"
                    checked={restartAfter}
                    onChange={setRestartAfter}
                  />
                  <GlassButton
                    size="sm"
                    material="tinted"
                    className="bg-emerald-600 text-white"
                    icon={<Rocket className="h-3.5 w-3.5" />}
                    iconPosition="start"
                    onClick={() => handleDeploy()}
                  >
                    应用部署配置
                  </GlassButton>
                </div>
              </div>

              {checkResult?.items && checkResult.items.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {checkResult.items.map((item) => (
                    <div
                      key={item.id}
                      className="nb-row flex items-start gap-2 rounded-xl px-2.5 py-2 text-[11px]"
                    >
                      {item.status === 'ok' ? (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      ) : item.status === 'warn' ? (
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                      ) : (
                        <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold">{item.name}</div>
                        <div className="break-all font-mono text-[10px] text-[var(--muted-foreground)]">
                          {item.detail}
                        </div>
                        {item.action_hint && (
                          <div className="mt-0.5 text-[10px] text-amber-600 dark:text-amber-400">
                            {item.action_hint}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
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
