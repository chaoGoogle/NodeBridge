import { memo, useState } from 'react'
import { BookOpen, Brain, FolderOpen, FolderPlus, HeartPulse, Plus, Puzzle, Trash2 } from 'lucide-react'
import { GlassButton, GlassCard, GlassTabs } from '@/components/liquid-glass'
import { toast } from '@/components/liquid-glass/glass-toast'
import { Switch } from '@/components/liquid-glass/controls/Switch'
import type { AdminState } from '@/types'

interface Props {
  state: AdminState
  onPickFolder: (initialPath: string) => Promise<string>
  onAddWorkspace: (id: string, root: string, readOnly: boolean) => Promise<void>
  onDeleteWorkspace: (id: string) => Promise<void>
  onTogglePlugin: (id: string, enabled: boolean) => Promise<void>
  onPluginHealthCheck: () => Promise<void>
  onDeleteMemory: (wsId: string, key: string) => Promise<void>
  onViewSkill: (name: string) => Promise<string>
  onDeleteSkill: (name: string) => Promise<void>
}

export const WorkspaceTab = memo(function WorkspaceTab({
  state,
  onPickFolder,
  onAddWorkspace,
  onDeleteWorkspace,
  onTogglePlugin,
  onPluginHealthCheck,
  onDeleteMemory,
  onViewSkill,
  onDeleteSkill,
}: Props) {
  const [showAdd, setShowAdd] = useState(false)
  const [subView, setSubView] = useState<'plugins' | 'memories' | 'skills'>('plugins')
  const [wsId, setWsId] = useState('')
  const [wsRoot, setWsRoot] = useState('')
  const [wsReadOnly, setWsReadOnly] = useState(false)
  const [confirmDeleteWs, setConfirmDeleteWs] = useState<string | null>(null)
  const [skillPreview, setSkillPreview] = useState<{ name: string; content: string } | null>(null)

  const workspaces = state.workspaces ?? []
  const plugins = state.plugins ?? []
  const memories = state.memories ?? []
  const skills = state.skills ?? []

  const handlePick = async () => {
    const picked = await onPickFolder(wsRoot)
    if (picked) {
      setWsRoot(picked)
      if (!wsId.trim()) {
        const base = picked.replace(/[\\/]+$/, '').split(/[\\/]/).pop() || 'ws'
        setWsId(base.toLowerCase().replace(/[^a-z0-9_-]/g, '-'))
      }
    }
  }

  const handleCreate = async () => {
    if (!wsId.trim() || !wsRoot.trim()) return
    await onAddWorkspace(wsId.trim(), wsRoot.trim(), wsReadOnly)
    setWsId('')
    setWsRoot('')
    setWsReadOnly(false)
    setShowAdd(false)
  }

  const handleOpenSkill = async (name: string) => {
    try {
      const content = await onViewSkill(name)
      setSkillPreview({ name, content })
    } catch (err: any) {
      toast.error(err?.message || `读取技能 ${name} 失败`)
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {/* Primary Workspaces Card */}
      <GlassCard className="flex shrink-0 flex-col rounded-2xl p-3.5 max-h-[46%]">
        <div className="flex shrink-0 items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <FolderOpen className="h-4 w-4 text-emerald-400" />
            <span className="text-sm font-semibold">授权工作区 ({workspaces.length})</span>
          </div>
          <GlassButton
            size="sm"
            icon={<Plus className="h-3.5 w-3.5" />}
            onClick={() => setShowAdd((v) => !v)}
          >
            {showAdd ? '收起' : '新增'}
          </GlassButton>
        </div>

        {showAdd && (
          <div className="mt-2.5 nb-row rounded-xl p-2.5 space-y-2 text-xs">
            <div className="grid grid-cols-3 gap-2">
              <input
                value={wsId}
                onChange={(e) => setWsId(e.target.value)}
                placeholder="ID（如 project）"
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--foreground)] outline-none focus:border-sky-400"
              />
              <div className="col-span-2 flex gap-1.5">
                <input
                  value={wsRoot}
                  onChange={(e) => setWsRoot(e.target.value)}
                  placeholder="绝对路径"
                  className="flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--foreground)] outline-none focus:border-sky-400"
                />
                <GlassButton size="sm" icon={<FolderPlus className="h-3.5 w-3.5" />} iconPosition="start" onClick={() => void handlePick()}>
                  浏览
                </GlassButton>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <Switch size="sm" label="只读模式" checked={wsReadOnly} onChange={setWsReadOnly} />
              <GlassButton
                size="sm"
                material="tinted"
                className="bg-emerald-600 text-white"
                onClick={() => void handleCreate()}
              >
                保存工作区
              </GlassButton>
            </div>
          </div>
        )}

        <div className="mt-2 min-h-0 flex-1 overflow-y-auto space-y-1.5 pr-1 nb-scroll">
          {workspaces.map((ws) => {
            const wsIdVal = ws.ID ?? ws.id ?? ''
            const wsRootVal = ws.Root ?? ws.root ?? ''
            const wsRO = Boolean(ws.ReadOnly ?? ws.read_only)
            return (
              <div
                key={wsIdVal || wsRootVal}
                className="nb-row flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-semibold">{wsIdVal || '(未命名)'}</span>
                    {wsRO && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-500 dark:text-amber-400">
                        只读
                      </span>
                    )}
                  </div>
                  <div className="truncate font-mono text-[10px] text-[var(--muted-foreground)]">
                    {wsRootVal}
                  </div>
                </div>
                {confirmDeleteWs === wsIdVal && wsIdVal ? (
                  <div className="flex items-center gap-1.5">
                    <GlassButton
                      size="sm"
                      material="tinted"
                      className="bg-rose-600 text-white"
                      onClick={() => {
                        setConfirmDeleteWs(null)
                        void onDeleteWorkspace(wsIdVal)
                      }}
                    >
                      确认移除
                    </GlassButton>
                    <GlassButton size="sm" onClick={() => setConfirmDeleteWs(null)}>
                      取消
                    </GlassButton>
                  </div>
                ) : (
                  <GlassButton
                    size="sm"
                    icon={<Trash2 className="h-3 w-3" />}
                    iconPosition="start"
                    onClick={() => {
                      if (wsIdVal) setConfirmDeleteWs(wsIdVal)
                    }}
                  >
                    移除
                  </GlassButton>
                )}
              </div>
            )
          })}
        </div>
      </GlassCard>

      {/* Direct Tabbed Panel: Plugins / Memories / Skills (No Accordion Folding) */}
      <GlassCard className="flex min-h-0 flex-1 flex-col rounded-2xl p-3.5">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            {subView === 'plugins' ? (
              <Puzzle className="h-4 w-4 text-sky-400" />
            ) : subView === 'memories' ? (
              <Brain className="h-4 w-4 text-purple-400" />
            ) : (
              <BookOpen className="h-4 w-4 text-emerald-400" />
            )}
            <GlassTabs
              aria-label="Workspace resources"
              size="sm"
              value={subView}
              onValueChange={(v) => setSubView(v as 'plugins' | 'memories' | 'skills')}
              options={[
                { value: 'plugins', label: `插件 (${plugins.filter((p) => p.enabled).length}/${plugins.length})` },
                { value: 'memories', label: `记忆 (${memories.length})` },
                { value: 'skills', label: `技能 (${skills.length})` },
              ]}
            />
          </div>
          {subView === 'plugins' && (
            <GlassButton
              size="sm"
              icon={<HeartPulse className="h-3.5 w-3.5" />}
              iconPosition="start"
              onClick={() => onPluginHealthCheck()}
            >
              健康检查
            </GlassButton>
          )}
        </div>

        <div className="mt-2.5 min-h-0 flex-1 overflow-y-auto space-y-1.5 pr-1 nb-scroll text-xs">
          {subView === 'plugins' && (
            plugins.map((pl) => {
              const statusColor =
                pl.status === 'healthy'
                  ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                  : pl.status === 'disabled'
                    ? 'bg-slate-500/20 text-slate-600 dark:text-slate-300'
                    : 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
              return (
                <div
                  key={pl.id}
                  className="nb-row flex items-center justify-between gap-2 rounded-xl px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold truncate">{pl.name}</span>
                      <span className="font-mono text-[10px] text-[var(--muted-foreground)]">
                        {pl.id}
                      </span>
                      {pl.status && (
                        <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${statusColor}`}>
                          {pl.status}
                        </span>
                      )}
                    </div>
                    {pl.description && (
                      <p className="truncate text-[10px] text-[var(--muted-foreground)]">
                        {pl.description}
                      </p>
                    )}
                    {pl.last_error && (
                      <p className="truncate text-[10px] text-rose-500 dark:text-rose-400">
                        ERR: {pl.last_error}
                      </p>
                    )}
                  </div>
                  <Switch
                    size="sm"
                    label={pl.essential ? '核心' : ''}
                    checked={pl.enabled}
                    disabled={Boolean(pl.essential)}
                    onChange={(v) => {
                      if (!pl.essential) void onTogglePlugin(pl.id, v)
                    }}
                  />
                </div>
              )
            })
          )}

          {subView === 'memories' && (
            memories.length === 0 ? (
              <p className="py-8 text-center text-[var(--muted-foreground)]">暂无沉淀的项目记忆</p>
            ) : (
              memories.map((m) => (
                <div
                  key={`${m.workspace_id}:${m.key}`}
                  className="nb-row flex items-center justify-between gap-2 rounded-xl px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold">
                      <span>
                        {m.workspace_id} / {m.key}
                      </span>
                      {m.category && (
                        <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-normal text-[var(--muted-foreground)]">
                          {m.category}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[10px] text-[var(--muted-foreground)]">
                      {m.content ?? m.value ?? ''}
                    </p>
                  </div>
                  <GlassButton
                    size="sm"
                    onClick={() => void onDeleteMemory(m.workspace_id, m.key)}
                  >
                    删除
                  </GlassButton>
                </div>
              ))
            )
          )}

          {subView === 'skills' && (
            skills.length === 0 ? (
              <p className="py-8 text-center text-[var(--muted-foreground)]">暂无已保存技能</p>
            ) : (
              skills.map((sk) => (
                <div
                  key={sk.name}
                  className="nb-row flex items-center justify-between gap-2 rounded-xl px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="font-mono font-semibold">{sk.name}</div>
                    {sk.description && (
                      <p className="truncate text-[10px] text-[var(--muted-foreground)]">
                        {sk.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <GlassButton size="sm" onClick={() => void handleOpenSkill(sk.name)}>
                      查看
                    </GlassButton>
                    <GlassButton size="sm" onClick={() => void onDeleteSkill(sk.name)}>
                      删除
                    </GlassButton>
                  </div>
                </div>
              ))
            )
          )}
        </div>
      </GlassCard>

      {/* Inline Skill Preview Overlay */}
      {skillPreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-6"
          onClick={() => setSkillPreview(null)}
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl">
            <GlassCard className="rounded-2xl p-4">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
                <span className="font-mono text-sm font-semibold">{skillPreview.name}</span>
                <GlassButton size="sm" onClick={() => setSkillPreview(null)}>
                  关闭
                </GlassButton>
              </div>
              <pre className="mt-3 max-h-[60vh] overflow-auto rounded-xl bg-black/30 p-3 font-mono text-xs leading-relaxed nb-scroll whitespace-pre-wrap">
                {skillPreview.content}
              </pre>
            </GlassCard>
          </div>
        </div>
      )}
    </div>
  )
})
