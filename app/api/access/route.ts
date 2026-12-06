import { env } from "cloudflare:workers";
import { getChatGPTUser } from "@/app/chatgpt-auth";

export const dynamic = "force-dynamic";

const ADMIN_EMAIL = "sisovin@outlook.com";
const PERMISSIONS = [
  "courses.view", "courses.create", "courses.edit", "learners.view", "learners.manage",
  "attendance.view", "attendance.record", "attendance.manage", "delivery.manage", "assignments.manage",
  "practice.manage", "assessment.manage", "reviews.manage", "approvals.manage", "reports.view",
  "learners.self", "delivery.view", "attendance.self", "assignments.view", "practice.view",
  "assessment.view", "progress.self", "certificates.view",
];
const ROLE_NAMES = ["Student", "Training Coordinator", "Instructor", "Attendance Officer", "Viewer", "Custom", "No access"];
const HEADERS = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store, max-age=0", Vary: "Cookie, oai-authenticated-user-id, oai-authenticated-user-email" };

function respond(body: unknown, status = 200) { return new Response(JSON.stringify(body), { status, headers: HEADERS }); }

async function isAdmin(request: Request) {
  const user = await getChatGPTUser();
  if (user) return user.email.trim().toLowerCase() === ADMIN_EMAIL;
  const host = new URL(request.url).hostname;
  return env.LOCAL_WORKSPACE === "true" && ["127.0.0.1", "localhost"].includes(host);
}

function validPermissions(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.some(x => typeof x !== "string" || !PERMISSIONS.includes(x))) return null;
  return [...new Set(value)];
}

export async function GET(request: Request) {
  if (!(await isAdmin(request))) return respond({ error: "Admin access is required." }, 403);
  if (!env.DB) return respond({ error: "The D1 database is not configured." }, 503);
  const result = await env.DB.prepare("SELECT email, display_name, role, permissions_json, updated_at FROM user_access ORDER BY email").all<{
    email: string; display_name: string; role: string; permissions_json: string; updated_at: string;
  }>();
  const users = (result.results ?? []).map(row => {
    let permissions: string[] = [];
    try { permissions = validPermissions(JSON.parse(row.permissions_json)) ?? []; } catch { /* Invalid values grant nothing. */ }
    return { email: row.email, displayName: row.display_name, role: row.role, permissions, updatedAt: row.updated_at };
  });
  return respond({ users, permissions: PERMISSIONS, roles: ROLE_NAMES });
}

export async function PUT(request: Request) {
  if (!(await isAdmin(request))) return respond({ error: "Admin access is required." }, 403);
  if (!env.DB) return respond({ error: "The D1 database is not configured." }, 503);
  let body: { email?: unknown; displayName?: unknown; role?: unknown; permissions?: unknown };
  try { body = await request.json() as typeof body; }
  catch { return respond({ error: "Request body must be valid JSON." }, 400); }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const role = typeof body.role === "string" ? body.role : "";
  const displayName = typeof body.displayName === "string" ? body.displayName.trim().slice(0, 120) : "";
  const permissions = validPermissions(body.permissions);
  if (!/^\S+@\S+\.\S+$/.test(email)) return respond({ error: "Enter a valid email address." }, 400);
  if (email === ADMIN_EMAIL) return respond({ error: "The primary administrator is fixed to sisovin@outlook.com." }, 400);
  if (!ROLE_NAMES.includes(role) || permissions === null) return respond({ error: "Choose a supported role and valid permissions." }, 400);

  const now = new Date().toISOString();
  await env.DB.prepare(`INSERT INTO user_access (email, display_name, role, permissions_json, updated_at)
    VALUES (?1, ?2, ?3, ?4, ?5)
    ON CONFLICT(email) DO UPDATE SET display_name = excluded.display_name, role = excluded.role, permissions_json = excluded.permissions_json, updated_at = excluded.updated_at`)
    .bind(email, displayName, role, JSON.stringify(permissions), now).run();
  return respond({ ok: true, user: { email, displayName, role, permissions, updatedAt: now } });
}

export async function DELETE(request: Request) {
  if (!(await isAdmin(request))) return respond({ error: "Admin access is required." }, 403);
  if (!env.DB) return respond({ error: "The D1 database is not configured." }, 503);
  const email = new URL(request.url).searchParams.get("email")?.trim().toLowerCase() ?? "";
  if (!email || email === ADMIN_EMAIL) return respond({ error: "Choose a staff account other than the primary administrator." }, 400);
  await env.DB.prepare("DELETE FROM user_access WHERE email = ?1").bind(email).run();
  return respond({ ok: true });
}
