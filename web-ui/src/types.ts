export interface RelayStatus {
  enabled?: boolean
  mode?: string
  state?: string
  public_url?: string
  allow_remote_traffic?: boolean
  last_error?: string
  updated_at?: string
}

export interface PauseState {
  paused?: boolean
  reason?: string
  since?: string
}

export interface SecurityMode {
  full_permissions?: boolean
  allow_all_dirs?: boolean
  updated_at?: string
}

export interface Workspace {
  id: string
  root: string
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
  created_at?: string
  expires_at?: string
}

export interface WorkspaceGrant {
  workspace_id: string
  expires_at: string
  approver?: string
}

export interface TaskItem {
  id: string
  command?: string
  args?: string[]
  workspace_id?: string
  status: string
  exit_code?: number
  started_at?: string
  finished_at?: string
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
  supported?: boolean
  installed?: boolean
  running?: boolean
  manager?: string
  scope?: string
  service_name?: string
  log_path?: string
  error?: string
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
  value: string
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
  essential?: boolean
  enabled: boolean
  healthy?: boolean
  tools?: string[]
  last_error?: string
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
  grants?: WorkspaceGrant[]
  tasks?: TaskItem[]
  audit?: AuditEvent[]
  plan?: WorkflowPlan | null
  memories?: MemoryEntry[]
  skills?: SkillSummary[]
  plugins?: PluginInfo[]
}
