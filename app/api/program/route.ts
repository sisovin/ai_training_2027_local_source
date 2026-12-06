import { env } from "cloudflare:workers";
import { getChatGPTUser } from "@/app/chatgpt-auth";

export const dynamic = "force-dynamic";

const jsonHeaders = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store, max-age=0",
  Vary: "Cookie, oai-authenticated-user-id",
};

function respond(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: jsonHeaders });
}

async function workspaceUserId(request: Request) {
  const user = await getChatGPTUser();
  if (user) return user.userId;
  const host = new URL(request.url).hostname;
  if (env.LOCAL_WORKSPACE === "true" && ["127.0.0.1", "localhost"].includes(host)) {
    return "local-owner";
  }
  return null;
}

export async function GET(request: Request) {
  const userId = await workspaceUserId(request);
  if (!userId) return respond({ error: "Sign in is required." }, 401);
  if (!env.DB) return respond({ error: "The D1 database is not configured." }, 503);

  const row = await env.DB.prepare(
    "SELECT state_json, updated_at FROM program_state WHERE user_id = ?1",
  )
    .bind(userId)
    .first<{ state_json: string; updated_at: string }>();

  if (!row) return respond({ state: null, updatedAt: null });
  try {
    return respond({ state: JSON.parse(row.state_json), updatedAt: row.updated_at });
  } catch {
    return respond({ error: "Saved program data could not be read." }, 500);
  }
}

export async function PUT(request: Request) {
  const userId = await workspaceUserId(request);
  if (!userId) return respond({ error: "Sign in is required." }, 401);
  if (!env.DB) return respond({ error: "The D1 database is not configured." }, 503);

  let body: { state?: unknown };
  try {
    body = (await request.json()) as { state?: unknown };
  } catch {
    return respond({ error: "Request body must be valid JSON." }, 400);
  }
  if (!body.state || typeof body.state !== "object" || Array.isArray(body.state)) {
    return respond({ error: "A program state object is required." }, 400);
  }

  const stateJson = JSON.stringify(body.state);
  if (stateJson.length > 1_500_000) {
    return respond({ error: "Program data is over the 1.5 MB limit." }, 413);
  }

  const now = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO program_state (user_id, state_json, updated_at)
     VALUES (?1, ?2, ?3)
     ON CONFLICT(user_id) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at`,
  )
    .bind(userId, stateJson, now)
    .run();

  return respond({ ok: true, updatedAt: now });
}
