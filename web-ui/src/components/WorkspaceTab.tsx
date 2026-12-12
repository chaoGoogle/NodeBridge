import { memo, useState } from 'react'
import { BookOpen, Brain, FolderOpen, FolderPlus, HeartPulse, Plus, Puzzle, Trash2 } from 'lucide-react'
import { GlassActionButton, GlassButton, GlassCard } from '@/components/liquid-glass'
import {
  GlassAccordion,
  GlassAccordionContent,
  GlassAccordionItem,
  GlassAccordionList,
  GlassAccordionTrigger,
} from '@/components/liquid-glass/glass-accordion'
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
  const [wsId, setWsId] = useState('')
  const [wsRoot, setWsRoot] = useState('')
  const [wsReadOnly, setWsReadOnly] = useState(false)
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
    const content = await onViewSkill(name)
    setSkillPreview({ name, content })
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
                className="rounded-lg border border-[var(--border-strong)] bg-black/20 px-2.5 py-1.5 text-xs outline-none focus:border-sky-400"
              />
              <div className="col-span-2 flex gap-1.5">
                <input
                  value={wsRoot}
                  onChange={(e) => setWsRoot(e.target.value)}
                  placeholder="绝对路径"
                  className="flex-1 rounded-lg border border-[var(--border-strong)] bg-black/20 px-2.5 py-1.5 font-mono text-xs outline-none focus:border-sky-400"
                />
                <GlassButton size="sm" icon={<FolderPlus className="h-3.5 w-3.5" />} onClick={() => void handlePick()}>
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
          {workspaces.map((ws) => (
            <div
              key={ws.id}
              className="nb-row flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono font-semibold">{ws.id}</span>
                  {ws.read_only && (
                    <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-400">
                      只读
                    </span>
                  )}
                </div>
                <div className="truncate font-mono text-[10px] text-[var(--muted-foreground)]">
                  {ws.root}
                </div>
              </div>
              <GlassButton
                size="sm"
                icon={<Trash2 className="h-3 w-3" />}
                onClick={() => void onDeleteWorkspace(ws.id)}
              >
                移除
              </GlassButton>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Secondary Features Collapsed in Accordion: Plugins / Memories / Skills */}
      <div className="min-h-0 flex-1 overflow-y-auto nb-scroll pr-0.5">
        <GlassAccordion variant="tiles" collapsible>
          <GlassAccordionList className="space-y-2">
            <GlassAccordionItem value="plugins">
              <GlassAccordionTrigger>
                <span className="flex items-center gap-2 text-xs font-medium">
                  <Puzzle className="h-3.5 w-3.5 text-sky-400" />
                  模块化插件管理（{plugins.filter((p) => p.enabled).length}/{plugins.length} 已启用）
                </span>
              </GlassAccordionTrigger>
              <GlassAccordionContent>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-end">
                    <GlassActionButton
                      size="sm"
                      pendingLabel="检查中…"
                      successLabel="检查完成"
                      resetAfter={2000}
                      onAction={onPluginHealthCheck}
                    >
                      <span className="inline-flex items-center gap-1">
                        <HeartPulse className="h-3.5 w-3.5" /> 健康检查
                      </span>
                    </GlassActionButton>
                  </div>
                  <div className="space-y-1.5 max-h-44 overflow-y-auto nb-scroll">
                    {plugins.map((pl) => (
                      <div
                        key={pl.id}
                        className="nb-row flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold truncate">
                            {pl.name}{' '}
                            <span className="font-mono text-[10px] text-[var(--muted-foreground)]">
                              {pl.id}
                            </span>
                          </div>
                          {pl.description && (
                            <p className="truncate text-[10px] text-[var(--muted-foreground)]">
                              {pl.description}
                            </p>
                          )}
                        </div>
                        <Switch
                          size="sm"
                          label={pl.essential ? '核心' : ''}
                          checked={pl.enabled}
                          onChange={(v) => {
                            if (!pl.essential) void onTogglePlugin(pl.id, v)
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </GlassAccordionContent>
            </GlassAccordionItem>

            <GlassAccordionItem value="memories">
              <GlassAccordionTrigger>
                <span className="flex items-center gap-2 text-xs font-medium">
                  <Brain className="h-3.5 w-3.5 text-purple-400" />
                  项目持久化记忆（{memories.length}）
                </span>
              </GlassAccordionTrigger>
              <GlassAccordionContent>
                {memories.length === 0 ? (
                  <p className="text-xs text-[var(--muted-foreground)]">暂无沉淀的项目记忆。</p>
                ) : (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto nb-scroll text-xs">
                    {memories.map((m) => (
                      <div
                        key={`${m.workspace_id}:${m.key}`}
                        className="nb-row flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5"
                      >
                        <div className="min-w-0">
                          <div className="font-mono text-[11px] font-semibold">
                            {m.workspace_id} / {m.key}
                          </div>
                          <p className="truncate text-[10px] text-[var(--muted-foreground)]">
                            {m.value}
                          </p>
                        </div>
                        <GlassButton
                          size="sm"
                          onClick={() => void onDeleteMemory(m.workspace_id, m.key)}
                        >
                          删除
                        </GlassButton>
                      </div>
                    ))}
                  </div>
                )}
              </GlassAccordionContent>
            </GlassAccordionItem>

            <GlassAccordionItem value="skills">
              <GlassAccordionTrigger>
                <span className="flex items-center gap-2 text-xs font-medium">
                  <BookOpen className="h-3.5 w-3.5 text-emerald-400" />
                  可复用技能 SOP（{skills.length}）
                </span>
              </GlassAccordionTrigger>
              <GlassAccordionContent>
                {skills.length === 0 ? (
                  <p className="text-xs text-[var(--muted-foreground)]">暂无已保存技能。</p>
                ) : (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto nb-scroll text-xs">
                    {skills.map((sk) => (
                      <div
                        key={sk.name}
                        className="nb-row flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5"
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
                    ))}
                  </div>
                )}
              </GlassAccordionContent>
            </GlassAccordionItem>
          </GlassAccordionList>
        </GlassAccordion>
      </div>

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
