import { memo, useState } from 'react'
import { Copy, Globe, KeyRound, Link2Off, Plug, ShieldOff } from 'lucide-react'
import { GlassButton, GlassCard } from '@/components/liquid-glass'
import { Switch } from '@/components/liquid-glass/controls/Switch'
import { copyToClipboard, formatTime } from '@/api'
import { toast } from '@/components/liquid-glass/glass-toast'
import type { AdminState } from '@/types'

interface Props {
  state: AdminState
  onConnectRelay: () => Promise<void>
  onDisconnectRelay: () => Promise<void>
  onCreatePairingCode: (readOnly: boolean) => Promise<void>
  onRevokeClient: (clientId: string) => Promise<void>
  onDeleteClient: (clientId: string) => Promise<void>
  onRevokeAllOAuth: () => Promise<void>
}

export const SecurityTab = memo(function SecurityTab({
  state,
  onConnectRelay,
  onDisconnectRelay,
  onCreatePairingCode,
  onRevokeClient,
  onDeleteClient,
  onRevokeAllOAuth,
}: Props) {
  const [pairingReadOnly, setPairingReadOnly] = useState(false)
  const [confirmRevokeAll, setConfirmRevokeAll] = useState(false)
  const relay = state.relay ?? {}
  const clients = state.oauth_clients ?? []
  const activeClients = clients.filter((c) => !c.revoked)
  const codes = state.pairing_codes ?? []
  const mcpEndpoint =
    relay.mcp_endpoint ||
    (relay.public_url ? `${relay.public_url.replace(/\/+$/, '')}/mcp` : '')
  const isConnected = Boolean(relay.connected && !relay.disconnected_by_user && mcpEndpoint)

  const handleCopy = async (text: string, label: string) => {
    const ok = await copyToClipboard(text)
    if (ok) toast.success(`已复制${label}`)
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {/* Primary Remote Relay Tunnel Card */}
      <GlassCard className="shrink-0 rounded-2xl p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-sky-400" />
            <span className="text-sm font-semibold">公网远程接入隧道</span>
          </div>
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${isConnected ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300' : 'bg-slate-500/20 text-slate-700 dark:text-slate-300'}`}>{isConnected ? '公网在线' : relay.enabled ? '已断开' : '仅本地'}</span>
        </div>

        <div className="mt-3 nb-row rounded-xl p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--muted-foreground)]">MCP 公网地址</span>
            <span className="font-mono text-[11px]">{relay.mode || 'disabled'}</span>
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <span className="truncate font-mono text-sky-400">
              {mcpEndpoint || '尚未建立公网隧道（可在「系统与部署」中一键配置）'}
            </span>
            {mcpEndpoint && (
              <GlassButton
                size="sm"
                icon={<Copy className="h-3 w-3" />}
                iconPosition="start"
                onClick={() => void handleCopy(mcpEndpoint, 'MCP 公网地址')}
              >
                复制
              </GlassButton>
            )}
          </div>
          {relay.last_error && (
            <p className="mt-1.5 text-[11px] text-rose-400">{relay.last_error}</p>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <GlassButton
            size="sm"
            material="tinted"
            className="bg-emerald-600 text-white"
            icon={<Plug className="h-3.5 w-3.5" />}
            iconPosition="start"
            onClick={() => onConnectRelay()}
          >
            连接隧道
          </GlassButton>
          <GlassButton
            size="sm"
            material="tinted"
            className="bg-rose-600/90 text-white"
            icon={<Link2Off className="h-3.5 w-3.5" />}
            iconPosition="start"
            onClick={() => onDisconnectRelay()}
          >
            断开公网流量
          </GlassButton>
        </div>
      </GlassCard>

      {/* Direct 2-Column OAuth Pairing & Clients Cards (No Accordion Folding) */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 md:grid-cols-2 overflow-hidden">
        <GlassCard className="flex min-h-0 flex-col rounded-2xl p-3.5">
          <div className="flex shrink-0 items-center justify-between gap-2 pb-2.5 border-b border-[var(--border)]">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-sky-400" />
              <span className="text-xs font-semibold">OAuth 2.1 配对码 ({codes.length})</span>
            </div>
            <GlassButton
              size="sm"
              material="tinted"
              className="bg-sky-600 text-white"
              onClick={() => void onCreatePairingCode(pairingReadOnly)}
            >
              生成配对码
            </GlassButton>
          </div>
          <div className="mt-2.5 shrink-0">
            <Switch
              size="sm"
              label="新配对码仅限只读权限"
              checked={pairingReadOnly}
              onChange={setPairingReadOnly}
            />
          </div>
          <div className="mt-2.5 min-h-0 flex-1 overflow-y-auto space-y-1.5 pr-1 nb-scroll text-xs">
            {codes.length === 0 ? (
              <p className="py-6 text-center text-[11px] text-[var(--muted-foreground)]">
                点击右上角按钮生成一次性配对码
              </p>
            ) : (
              codes.map((c) => (
                <div
                  key={c.code}
                  className="nb-row flex items-center justify-between rounded-xl px-2.5 py-2"
                >
                  <div className="min-w-0">
                    <div className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                      {c.code}
                    </div>
                    <div className="text-[10px] text-[var(--muted-foreground)]">
                      {c.read_only ? '只读' : '读写'} · {formatTime(c.expires_at)}
                    </div>
                  </div>
                  <GlassButton
                    size="sm"
                    icon={<Copy className="h-3 w-3" />}
                    onClick={() => void handleCopy(c.code, '配对码')}
                  >
                    复制
                  </GlassButton>
                </div>
              ))
            )}
          </div>
        </GlassCard>

        <GlassCard className="flex min-h-0 flex-col rounded-2xl p-3.5">
          <div className="flex shrink-0 items-center justify-between gap-2 pb-2.5 border-b border-[var(--border)]">
            <div className="flex items-center gap-2">
              <ShieldOff className="h-4 w-4 text-amber-400" />
              <span className="text-xs font-semibold">
                已授权客户端 ({activeClients.length}/{clients.length})
              </span>
            </div>
            {activeClients.length > 0 && (
              confirmRevokeAll ? (
                <div className="flex items-center gap-1.5">
                  <GlassButton
                    size="sm"
                    material="tinted"
                    className="bg-rose-600 text-white"
                    onClick={() => {
                      setConfirmRevokeAll(false)
                      void onRevokeAllOAuth()
                    }}
                  >
                    确认全部吊销
                  </GlassButton>
                  <GlassButton size="sm" onClick={() => setConfirmRevokeAll(false)}>
                    取消
                  </GlassButton>
                </div>
              ) : (
                <GlassButton
                  size="sm"
                  material="tinted"
                  className="bg-rose-600/90 text-white"
                  onClick={() => setConfirmRevokeAll(true)}
                >
                  全部吊销
                </GlassButton>
              )
            )}
          </div>
          <div className="mt-2.5 min-h-0 flex-1 overflow-y-auto space-y-1.5 pr-1 nb-scroll text-xs">
            {clients.length === 0 ? (
              <p className="py-6 text-center text-[11px] text-[var(--muted-foreground)]">
                暂无已绑定的远程 OAuth 客户端
              </p>
            ) : (
              clients.map((c) => {
                const isRevoked = Boolean(c.revoked)
                return (
                  <div
                    key={c.client_id}
                    className={`nb-row flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 ${isRevoked ? 'opacity-65' : ''}`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-semibold">{c.client_name || c.client_id}</span>
                        <span
                          className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                            isRevoked
                              ? 'bg-rose-500/20 text-rose-600 dark:text-rose-300'
                              : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {isRevoked ? '已吊销' : '已授权'}
                        </span>
                      </div>
                      <div className="truncate text-[10px] text-[var(--muted-foreground)]">
                        <span className="font-mono">{c.client_id.slice(0, 15)}</span> · {c.read_only ? '只读' : '读写'} · 令牌 {c.active_tokens ?? 0}
                      </div>
                    </div>
                    {isRevoked ? (
                      <GlassButton size="sm" onClick={() => void onDeleteClient(c.client_id)}>
                        移除
                      </GlassButton>
                    ) : (
                      <GlassButton
                        size="sm"
                        material="tinted"
                        className="bg-rose-600/85 text-white"
                        onClick={() => void onRevokeClient(c.client_id)}
                      >
                        吊销
                      </GlassButton>
                    )}
                  </div>
                )
              })
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  )
})
