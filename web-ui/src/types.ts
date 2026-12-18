export interface RelayStatus {
  enabled?: boolean
  mode?: string
  provider?: string
  device_id?: string
  connected?: boolean
  disconnected_by_user?: boolean
  public_url?: string
  mcp_endpoint?: string
  last_error?: string
  reconnect_count?: number
  updated_at?: string
}

export interface PauseState {
  paused?: boolean
  reason?: string
  updated_at?: string
}

export interface SecurityMode {
  full_permissions?: boolean
  allow_all_dirs?: boolean
  updated_at?: string
}

export interface Workspace {
  ID?: string
  Root?: string
  RealRoot?: string
  ReadOnly?: boolean
  DenyGlobs?: string[] | null
  id?: string
  root?: string
  read_only?: boolean
}

export interface ApprovalRequest {
  id: string
  tool: string
  workspace_id?: string
  risk_level?: string
  summary?: string
  reason?: string
  target_path?: string
  command_preview?: string
  diff_preview?: string
  allow_batch_ttl?: boolean
  is_remote?: boolean
  status?: string
  approver?: string
  decision_note?: string
  exec_status?: string
  created_at?: string
  expires_at?: string
  resolved_at?: string
}

export interface WorkspaceGrant {
  workspace_id: string
  expires_at: string
  approver?: string
}

export interface TaskItem {
  id: string
  tool_name?: string
  executable?: string
  command?: string
  args?: string[]
  cwd?: string
  workspace_id?: string
  status: string
  exit_code?: number
  created_at?: string
  started_at?: string
  finished_at?: string
  output_summary?: string
  output_tail?: string
}

export interface AuditEvent {
  event_id: string
  timestamp: string
  tool: string
  workspace_id?: string
  risk_level?: string
  args_summary?: string
  decision: string
  approver?: string
  status: string
  duration_ms?: number
  error?: string
}

export interface OAuthPendingRequest {
  id: string
  client_id?: string
  client_name?: string
  redirect_uri?: string
  scope?: string
  created_at?: string
  expires_at?: string
}

export interface OAuthClientSummary {
  client_id: string
  client_name?: string
  read_only?: boolean
  allowed_workspaces?: string[]
  active_tokens?: number
  authorized?: boolean
  revoked?: boolean
  revoked_at?: string
  created_at?: string
  last_used_at?: string
}

export interface PairingCode {
  code: string
  read_only?: boolean
  allowed_workspaces?: string[]
  expires_at?: string
}

export interface AutostartStatus {
  service_name?: string
  platform?: string
  scope?: string
  backend?: string
  installed?: boolean
  enabled?: boolean
  running?: boolean
  state?: string
  boot_before_login?: boolean
  unit_or_task_path?: string
  executable_path?: string
  config_path?: string
  env_file_path?: string
  log_file_path?: string
  relay_mode?: string
  error?: string
}

export interface SetupCheckItem {
  id: string
  name: string
  status: 'ok' | 'warn' | 'fail' | string
  detail: string
  action_hint?: string
  can_install?: boolean
}

export interface SetupCheckResult {
  items?: SetupCheckItem[]
  current_config?: {
    config_path?: string
    relay_mode?: string
    public_url?: string
    oauth_enabled?: boolean
    has_tunnel_token?: boolean
  }
}

export interface PlanStep {
  id?: string
  title: string
  status: string
  note?: string
}

export interface WorkflowPlan {
  goal?: string
  workspace_id?: string
  updated_at?: string
  steps?: PlanStep[]
}

export interface MemoryEntry {
  workspace_id: string
  key: string
  category?: string
  content?: string
  value?: string
  updated_at?: string
}

export interface SkillSummary {
  name: string
  description?: string
  updated_at?: string
}

export interface PluginInfo {
  id: string
  name: string
  version?: string
  description?: string
  source?: string
  essential?: boolean
  enabled: boolean
  status?: string
  tools?: string[]
  call_count?: number
  error_count?: number
  last_error?: string
}

export interface CacheStats {
  entries?: number
  max_entries?: number
  hits?: number
  misses?: number
  evictions?: number
  invalidations?: number
  hit_rate?: number
  namespaces?: Record<string, number>
  updated_at?: string
}

export interface AdminState {
  device_id?: string
  mcp_listen?: string
  capability?: Record<string, unknown>
  relay?: RelayStatus
  autostart?: AutostartStatus | null
  oauth_enabled?: boolean
  oauth_pending?: OAuthPendingRequest[]
  oauth_clients?: OAuthClientSummary[]
  pairing_codes?: PairingCode[]
  pause?: PauseState
  security_mode?: SecurityMode
  workspaces?: Workspace[]
  pending?: ApprovalRequest[]
  approval_history?: ApprovalRequest[]
  grants?: WorkspaceGrant[]
  tasks?: TaskItem[]
  audit?: AuditEvent[]
  plan?: WorkflowPlan | null
  memories?: MemoryEntry[]
  skills?: SkillSummary[]
  plugins?: PluginInfo[]
  cache?: CacheStats | null
}
