import { storage } from "@/src/utils/storage";

const BASE = process.env.EXPO_PUBLIC_BACKEND_URL;
export const API_BASE = `${BASE}/api`;

const TOKEN_KEY = "fcai_token";

export async function getToken() {
  return storage.secureGet(TOKEN_KEY, "");
}
export async function setToken(t: string) {
  return storage.secureSet(TOKEN_KEY, t);
}
export async function clearToken() {
  return storage.secureRemove(TOKEN_KEY);
}

async function request<T = any>(path: string, opts: RequestInit = {}, auth = true): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((opts.headers as Record<string, string>) || {}),
  };
  if (auth) {
    const t = await getToken();
    if (t) headers["Authorization"] = `Bearer ${t}`;
  }
  const res = await fetch(`${API_BASE}${path}`, { ...opts, headers });
  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { detail: text };
  }
  if (!res.ok) {
    const msg = json?.detail || `Request failed (${res.status})`;
    throw new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
  }
  return json as T;
}

export const api = {
  register: (payload: { name: string; email: string; password: string }) =>
    request("/auth/register", { method: "POST", body: JSON.stringify(payload) }, false),
  login: (payload: { email: string; password: string }) =>
    request("/auth/login", { method: "POST", body: JSON.stringify(payload) }, false),
  me: () => request("/auth/me"),
  seed: () => request("/seed", { method: "POST" }),
  kpis: () => request("/dashboard/kpis"),
  employees: () => request("/ai-employees"),
  employee: (id: string) => request(`/ai-employees/${id}`),
  leads: (stage?: string) => request(`/leads${stage ? `?stage=${stage}` : ""}`),
  lead: (id: string) => request(`/leads/${id}`),
  updateLead: (id: string, body: any) =>
    request(`/leads/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  properties: () => request("/properties"),
  calls: () => request("/calls"),
  chat: (body: { message: string; ai_employee_id: string; provider?: string; model?: string }) =>
    request("/ai/chat", { method: "POST", body: JSON.stringify(body) }),
  analytics: () => request("/dashboard/analytics"),
  createLead: (body: any) => request("/leads", { method: "POST", body: JSON.stringify(body) }),
  bulkImport: (leads: any[], source = "csv_upload") =>
    request("/leads/bulk", { method: "POST", body: JSON.stringify({ leads, source }) }),
  bulkAction: (lead_ids: string[], action: string, value?: string) =>
    request("/leads/bulk-action", { method: "POST", body: JSON.stringify({ lead_ids, action, value }) }),
  propertyMatches: (id: string) => request(`/properties/${id}/matches`),
  maya: () => request("/personality/maya"),
  callFlow: () => request("/personality/call-flow"),
  voiceProfiles: () => request("/voice/profiles"),
  createVoiceProfile: (body: any) =>
    request("/voice/profiles", { method: "POST", body: JSON.stringify(body) }),
  callQueue: () => request("/calls/queue"),
  leadMemory: (id: string) => request(`/leads/${id}/memory`),
  addMeeting: (lead_id: string, body: any) =>
    request(`/leads/${lead_id}/meetings`, { method: "POST", body: JSON.stringify({ ...body, lead_id }) }),
  addFollowup: (lead_id: string, body: any) =>
    request(`/leads/${lead_id}/followups`, { method: "POST", body: JSON.stringify({ ...body, lead_id }) }),
  funnel: () => request("/analytics/funnel"),
  templates: (channel?: string) => request(`/automation/templates${channel ? `?channel=${channel}` : ""}`),
  sendAutomation: (template_id: string, lead_id: string, channel: string) =>
    request("/automation/send", { method: "POST", body: JSON.stringify({ template_id, lead_id, channel }) }),
  automationLogs: (channel?: string) => request(`/automation/logs${channel ? `?channel=${channel}` : ""}`),
  settings: () => request("/settings"),
  updateSettings: (body: any) => request("/settings", { method: "PUT", body: JSON.stringify(body) }),
  resetWorkspace: () => request("/admin/reset", { method: "POST" }),
  marketPresets: () => request("/onboarding/markets"),
  completeOnboarding: (body: any) => request("/onboarding/complete", { method: "POST", body: JSON.stringify(body) }),
};
