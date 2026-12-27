import { apiRequest } from "./client";

export type ActivityOutcome = "success" | "failure" | "denied";
export type ActivitySeverity = "info" | "warning" | "critical";

export interface ActivityLogEntry {
  id: string;
  created_at: string;
  request_id?: string;
  actor_user_id?: string;
  actor_username?: string;
  actor_roles: string[];
  actor_type: string;
  module: string;
  action: string;
  severity: ActivitySeverity | string;
  outcome: ActivityOutcome | string;
  status_code: number;
  error_code?: string;
  method: string;
  route: string;
  resource_type?: string;
  resource_id?: string;
  ip?: string;
  user_agent?: string;
  duration_ms: number;
  metadata: Record<string, unknown>;
}

export interface ActivityLogParams {
  page?: number;
  limit?: number;
  module?: string;
  action?: string;
  outcome?: string;
  actor?: string;
  q?: string;
  from?: string;
  to?: string;
}

export interface ActivityLogList {
  data: ActivityLogEntry[];
  meta: {
    page: number;
    limit: number;
    total: number;
  };
}

export async function listActivityLogs(params: ActivityLogParams = {}): Promise<ActivityLogList> {
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.module) query.module = params.module;
  if (params.action) query.action = params.action;
  if (params.outcome) query.outcome = params.outcome;
  if (params.actor) query.actor = params.actor;
  if (params.q) query.q = params.q;
  if (params.from) query.from = params.from;
  if (params.to) query.to = params.to;
  const payload = await apiRequest<ActivityLogList>({
    method: "GET",
    url: "/api/v1/activity-logs",
    params: query,
  });
  return payload;
}
