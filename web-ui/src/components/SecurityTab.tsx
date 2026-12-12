import { memo, useState } from 'react'
import { Copy, Globe, KeyRound, Link2Off, Plug, ShieldOff } from 'lucide-react'
import { GlassActionButton, GlassButton, GlassCard } from '@/components/liquid-glass'
import {
  GlassAccordion,
  GlassAccordionContent,
  GlassAccordionItem,
  GlassAccordionTrigger,
} from '@/components/liquid-glass/glass-accordion'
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
  onRevokeAllOAuth: () => Promise<void>
}

export const SecurityTab = memo(function SecurityTab({
  state,
  onConnectRelay,
  onDisconnectRelay,
  onCreatePairingCode,
  onRevokeClient,
  onRevokeAllOAuth,
}: Props) {
  const [pairingReadOnly, setPairingReadOnly] = useState(false)
  const relay = state.relay ?? {}
  const clients = state.oauth_clients ?? []
  const codes = state.pairing_codes ?? []
  const isConnected = Boolean(relay.allow_remote_traffic && relay.public_url)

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
              {relay.public_url || '尚未建立公网隧道（可在「系统与部署」中一键配置）'}
            </span>
            {relay.public_url && (
              <GlassButton
                size="sm"
                icon={<Copy className="h-3 w-3" />}
                onClick={() => void handleCopy(relay.public_url!, '公网地址')}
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
          <GlassActionButton
            size="sm"
            material="tinted"
            className="bg-emerald-600 text-white"
            pendingLabel="连接中…"
            successLabel="已连接"
            resetAfter={2000}
            onAction={onConnectRelay}
          >
            <span className="inline-flex items-center gap-1.5">
              <Plug className="h-3.5 w-3.5" /> 连接隧道
            </span>
          </GlassActionButton>
          <GlassActionButton
            size="sm"
            material="tinted"
            className="bg-rose-600/90 text-white"
            pendingLabel="断开中…"
            successLabel="已断开"
            resetAfter={2000}
            onAction={onDisconnectRelay}
          >
            <span className="inline-flex items-center gap-1.5">
              <Link2Off className="h-3.5 w-3.5" /> 断开公网流量
            </span>
          </GlassActionButton>
        </div>
      </GlassCard>

      {/* Collapsible OAuth Pairing & Clients Accordion */}
      <div className="min-h-0 flex-1 overflow-y-auto nb-scroll pr-0.5">
        <GlassAccordion variant="tiles" className="w-full" defaultValue={['pairing']} collapsible>
            <GlassAccordionItem value="pairing">
              <GlassAccordionTrigger>
                <span className="flex items-center gap-2 text-xs font-medium">
                  <KeyRound className="h-3.5 w-3.5 text-sky-400" />
                  OAuth 2.1 一次性配对码（{codes.length} 个有效）
                </span>
              </GlassAccordionTrigger>
              <GlassAccordionContent>
                <div className="space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Switch
                      size="sm"
                      label="仅限只读权限"
                      checked={pairingReadOnly}
                      onChange={setPairingReadOnly}
                    />
                    <GlassButton
                      size="sm"
                      material="tinted"
                      className="bg-sky-600 text-white"
                      onClick={() => void onCreatePairingCode(pairingReadOnly)}
                    >
                      生成新配对码
                    </GlassButton>
                  </div>
                  {codes.length > 0 && (
                    <div className="space-y-1.5">
                      {codes.map((c) => (
                        <div
                          key={c.code}
                          className="nb-row flex items-center justify-between rounded-lg px-2.5 py-1.5"
                        >
                          <span className="font-mono font-semibold text-emerald-400">{c.code}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-[var(--muted-foreground)]">
                              {c.read_only ? '只读' : '读写'} · {formatTime(c.expires_at)}
                            </span>
                            <GlassButton
                              size="sm"
                              icon={<Copy className="h-3 w-3" />}
                              onClick={() => void handleCopy(c.code, '配对码')}
                            >
                              复制
                            </GlassButton>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </GlassAccordionContent>
            </GlassAccordionItem>

            <GlassAccordionItem value="clients">
              <GlassAccordionTrigger>
                <span className="flex items-center gap-2 text-xs font-medium">
                  <ShieldOff className="h-3.5 w-3.5 text-amber-400" />
                  已授权 OAuth 客户端（{clients.length}）
                </span>
              </GlassAccordionTrigger>
              <GlassAccordionContent>
                <div className="space-y-2 text-xs">
                  {clients.length === 0 ? (
                    <p className="text-[var(--muted-foreground)]">暂无已绑定的远程 OAuth 客户端。</p>
                  ) : (
                    <>
                      <div className="flex justify-end">
                        <GlassButton
                          size="sm"
                          material="tinted"
                          className="bg-rose-600/90 text-white"
                          onClick={() => void onRevokeAllOAuth()}
                        >
                          全部吊销
                        </GlassButton>
                      </div>
                      {clients.map((c) => (
                        <div
                          key={c.client_id}
                          className="nb-row flex items-center justify-between gap-2 rounded-lg px-2.5 py-2"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-semibold">{c.client_name || c.client_id}</div>
                            <div className="text-[10px] text-[var(--muted-foreground)]">
                              {c.read_only ? '只读' : '读写'} · 令牌 {c.active_tokens ?? 0}
                            </div>
                          </div>
                          <GlassButton size="sm" onClick={() => void onRevokeClient(c.client_id)}>
                            吊销
                          </GlassButton>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              </GlassAccordionContent>
            </GlassAccordionItem>
        </GlassAccordion>
      </div>
    </div>
  )
})
