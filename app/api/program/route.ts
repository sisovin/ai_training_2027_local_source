import { env } from "cloudflare:workers";
import { getChatGPTUser } from "@/app/chatgpt-auth";

export const dynamic = "force-dynamic";

const ADMIN_EMAIL = "sisovin@outlook.com";
const SHARED_WORKSPACE_ID = "ai-training-2027:shared";
const EMPTY_STATE = {
  courses: [], modules: [], lessons: [], outcomes: [], learners: [], notices: [], attendance: [],
  assignments: [], submissions: [], practices: [], quizzes: [], scores: [], certificates: [], reviews: [], approvals: [],
};
const ALL_PERMISSIONS = [
  "courses.view", "courses.create", "courses.edit", "learners.view", "learners.manage",
  "attendance.view", "attendance.record", "attendance.manage", "delivery.manage", "assignments.manage",
  "practice.manage", "assessment.manage", "reviews.manage", "approvals.manage", "reports.view",
  "learners.self", "delivery.view", "attendance.self", "assignments.view", "practice.view",
  "assessment.view", "progress.self", "certificates.view",
];
const STUDENT_PERMISSIONS = [
  "courses.view", "learners.self", "delivery.view", "attendance.self", "assignments.view",
  "practice.view", "assessment.view", "progress.self", "certificates.view",
];
const WRITE_PERMISSION: Record<string, string> = {
  modules: "courses.edit", lessons: "courses.edit", outcomes: "courses.edit", notices: "delivery.manage",
  learners: "learners.manage", assignments: "assignments.manage", submissions: "assignments.manage",
  practices: "practice.manage", quizzes: "assessment.manage", scores: "assessment.manage",
  certificates: "approvals.manage", reviews: "reviews.manage", approvals: "approvals.manage",
};
const STATE_KEYS = Object.keys(EMPTY_STATE);

const jsonHeaders = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store, max-age=0",
  Vary: "Cookie, oai-authenticated-user-id, oai-authenticated-user-email",
};

function respond(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: jsonHeaders });
}

async function getIdentity(request: Request) {
  const user = await getChatGPTUser();
  if (user) return user;
  const host = new URL(request.url).hostname;
  if (env.LOCAL_WORKSPACE === "true" && ["127.0.0.1", "localhost"].includes(host)) {
    return { userId: "local-owner", displayName: "Local owner", email: ADMIN_EMAIL, fullName: "Local owner" };
  }
  return null;
}

async function getAccess(email: string) {
  const normalized = email.trim().toLowerCase();
  if (normalized === ADMIN_EMAIL) return { email: normalized, role: "Admin", displayName: "Site administrator", permissions: ALL_PERMISSIONS, isAdmin: true };
  const row = await env.DB!.prepare("SELECT email, display_name, role, permissions_json FROM user_access WHERE email = ?1")
    .bind(normalized).first<{ email: string; display_name: string; role: string; permissions_json: string }>();
  if (!row) {
    // A registered learner's ChatGPT account receives a read-only Student role
    // by exact email match. No learner registration means no workspace access.
    const shared = await env.DB!.prepare("SELECT state_json FROM program_state WHERE user_id = ?1")
      .bind(SHARED_WORKSPACE_ID).first<{ state_json: string }>();
    try {
      const state = shared ? JSON.parse(shared.state_json) as { learners?: { email?: unknown }[] } : null;
      const registered = Array.isArray(state?.learners) && state.learners.some(learner =>
        typeof learner.email === "string" && learner.email.trim().toLowerCase() === normalized);
      if (registered) return { email: normalized, role: "Student", displayName: normalized, permissions: STUDENT_PERMISSIONS, isAdmin: false };
    } catch { /* Invalid workspace data never grants learner access. */ }
    return null;
  }
  let permissions: string[] = [];
  try {
    const parsed = JSON.parse(row.permissions_json);
    if (Array.isArray(parsed)) permissions = parsed.filter((p): p is string => typeof p === "string" && ALL_PERMISSIONS.includes(p));
  } catch { /* Invalid permission data grants nothing. */ }
  return { email: normalized, role: row.role, displayName: row.display_name, permissions, isAdmin: false };
}

function equal(a: unknown, b: unknown) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function normalizeState(value: unknown): Record<string, unknown> {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
  return Object.fromEntries(STATE_KEYS.map(key => [key, Array.isArray(source[key]) ? source[key] : []]));
}

function appendOnly<T extends { id?: unknown }>(before: T[], after: T[]) {
  const afterById = new Map(after.map(item => [item.id, item]));
  return afterById.size === after.length && before.every(item => afterById.has(item.id) && equal(item, afterById.get(item.id))) && after.length >= before.length;
}

function validNewAttendance(before: { id?: unknown }[], after: { id?: unknown; courseId?: unknown; learnerId?: unknown }[], courses: unknown, learners: unknown) {
  const existingIds = new Set(before.map(item => item.id));
  const courseIds = new Set((Array.isArray(courses) ? courses : []).map((item: { id?: unknown }) => item.id));
  const learnerCourse = new Map((Array.isArray(learners) ? learners : []).map((item: { id?: unknown; courseId?: unknown }) => [item.id, item.courseId]));
  return after.every(item => existingIds.has(item.id) || (courseIds.has(item.courseId) && learnerCourse.get(item.learnerId) === item.courseId));
}

async function readState() {
  const row = await env.DB!.prepare("SELECT state_json, updated_at FROM program_state WHERE user_id = ?1")
    .bind(SHARED_WORKSPACE_ID).first<{ state_json: string; updated_at: string }>();
  return row;
}

async function ensureSharedState(userId: string) {
  let row = await readState();
  if (row) return row;
  // Preserve the previous administrator-owned records when first moving this Site
  // from the original single-account data model to its shared training workspace.
  const legacy = await env.DB!.prepare("SELECT state_json, updated_at FROM program_state WHERE user_id = ?1")
    .bind(userId).first<{ state_json: string; updated_at: string }>();
  const stateJson = legacy?.state_json ?? JSON.stringify(EMPTY_STATE);
  const updatedAt = legacy?.updated_at ?? new Date().toISOString();
  await env.DB!.prepare("INSERT INTO program_state (user_id, state_json, updated_at) VALUES (?1, ?2, ?3) ON CONFLICT(user_id) DO NOTHING")
    .bind(SHARED_WORKSPACE_ID, stateJson, updatedAt).run();
  row = await readState();
  return row;
}

export async function GET(request: Request) {
  const user = await getIdentity(request);
  if (!user) return respond({ error: "Sign in with ChatGPT to continue." }, 401);
  if (!env.DB) return respond({ error: "The D1 database is not configured." }, 503);
  const access = await getAccess(user.email);
  if (!access) return respond({ error: "This account has not been assigned a training workspace role yet." }, 403);
  if (!access.isAdmin && !access.permissions.includes("courses.view")) return respond({ error: "Your assigned role does not include course workspace access." }, 403);

  const row = access.isAdmin ? await ensureSharedState(user.userId) : await readState();
  if (!row) return respond({ state: EMPTY_STATE, updatedAt: null, access });
  try {
    const state = JSON.parse(row.state_json) as Record<string, unknown>;
    if (access.role === "Student") {
      const learnerRows = (Array.isArray(state.learners) ? state.learners : []) as Record<string, unknown>[];
      const ownLearners = learnerRows.filter(learner => typeof learner.email === "string" && learner.email.trim().toLowerCase() === user.email.trim().toLowerCase());
      const ownLearnerIds = new Set(ownLearners.map(learner => learner.id));
      const registeredCourseIds = new Set(ownLearners.map(learner => learner.courseId));
      const sourceCourses = (Array.isArray(state.courses) ? state.courses : []) as { id?: unknown; status?: unknown }[];
      const visibleCourseIds = new Set(sourceCourses.filter(course => registeredCourseIds.has(course.id) &&
        ["approved", "delivery", "assessment", "review", "improvement"].includes(String(course.status))).map(course => course.id));
      const byCourse = (key: string) => Array.isArray(state[key]) ? (state[key] as { courseId?: unknown }[]).filter(item => visibleCourseIds.has(item.courseId)) : [];
      state.courses = sourceCourses.filter(course => visibleCourseIds.has(course.id));
      state.modules = byCourse("modules");
      state.lessons = byCourse("lessons");
      state.outcomes = byCourse("outcomes");
      state.learners = ownLearners;
      state.notices = byCourse("notices");
      state.attendance = (Array.isArray(state.attendance) ? state.attendance as { learnerId?: unknown }[] : []).filter(item => ownLearnerIds.has(item.learnerId));
      state.assignments = byCourse("assignments");
      state.submissions = (Array.isArray(state.submissions) ? state.submissions as { learnerId?: unknown }[] : []).filter(item => ownLearnerIds.has(item.learnerId));
      state.practices = byCourse("practices");
      state.quizzes = byCourse("quizzes");
      state.scores = (Array.isArray(state.scores) ? state.scores as { learnerId?: unknown }[] : []).filter(item => ownLearnerIds.has(item.learnerId));
      state.certificates = (Array.isArray(state.certificates) ? state.certificates as { learnerId?: unknown }[] : []).filter(item => ownLearnerIds.has(item.learnerId));
      // Reviews, approvals, and reports contain staff decisions or other learners' data.
      state.reviews = [];
      state.approvals = [];
    } else if (!access.isAdmin) {
      const permissions = new Set(access.permissions);
      if (!permissions.has("courses.edit")) for (const key of ["modules", "lessons", "outcomes"]) state[key] = [];
      if (!permissions.has("learners.view")) state.learners = [];
      else if (!permissions.has("learners.manage")) {
        state.learners = (Array.isArray(state.learners) ? state.learners : []).map((learner: Record<string, unknown>) => ({
          id: learner.id, courseId: learner.courseId, name: learner.name, registeredAt: learner.registeredAt,
        }));
      }
      if (!permissions.has("attendance.view")) state.attendance = [];
      if (!permissions.has("delivery.manage")) state.notices = [];
      if (!permissions.has("assignments.manage")) { state.assignments = []; state.submissions = []; }
      if (!permissions.has("practice.manage")) state.practices = [];
      if (!permissions.has("assessment.manage")) { state.quizzes = []; state.scores = []; }
      if (!permissions.has("approvals.manage")) { state.certificates = []; state.approvals = []; }
      if (!permissions.has("reviews.manage")) state.reviews = [];
    }
    return respond({ state, updatedAt: row.updated_at, access });
  } catch {
    return respond({ error: "Saved program data could not be read." }, 500);
  }
}

export async function PUT(request: Request) {
  const user = await getIdentity(request);
  if (!user) return respond({ error: "Sign in with ChatGPT to continue." }, 401);
  if (!env.DB) return respond({ error: "The D1 database is not configured." }, 503);
  const access = await getAccess(user.email);
  if (!access) return respond({ error: "This account has not been assigned a training workspace role yet." }, 403);
  if (access.role === "Student") return respond({ error: "Student workspace access is read-only. Submissions and quiz attempts are not enabled in this workspace yet." }, 403);
  if (!access.isAdmin && !access.permissions.includes("courses.view")) return respond({ error: "Your assigned role does not include course workspace access." }, 403);

  let body: { state?: unknown };
  try { body = (await request.json()) as { state?: unknown }; }
  catch { return respond({ error: "Request body must be valid JSON." }, 400); }
  if (!body.state || typeof body.state !== "object" || Array.isArray(body.state)) return respond({ error: "A program state object is required." }, 400);
  const next = body.state as Record<string, unknown>;
  const oldRow = await readState();
  let current: Record<string, unknown> = normalizeState(EMPTY_STATE);
  if (oldRow) {
    try { current = normalizeState(JSON.parse(oldRow.state_json)); }
    catch { return respond({ error: "Saved program data could not be read." }, 500); }
  }

  let safeNext = next;
  if (!access.isAdmin) {
    const permissions = new Set(access.permissions);
    safeNext = { ...current };
    const changed = Object.keys({ ...current, ...next }).filter(key => !equal(current[key], next[key]));
    for (const key of changed) {
      const before = Array.isArray(current[key]) ? current[key] as { id?: unknown }[] : [];
      const after = Array.isArray(next[key]) ? next[key] as { id?: unknown }[] : [];
      if (key === "courses") {
        const canCreateOnly = permissions.has("courses.create") && appendOnly(before, after);
        if (!permissions.has("courses.edit") && !canCreateOnly) return respond({ error: "Your role cannot edit or remove existing course records." }, 403);
        safeNext[key] = next[key];
      } else if (key === "attendance") {
        const canRecordOnly = permissions.has("attendance.record") && appendOnly(before, after);
        if (!permissions.has("attendance.manage") && !canRecordOnly) return respond({ error: "Your role can only add attendance records, not change or remove saved records." }, 403);
        if (!permissions.has("attendance.manage") && !validNewAttendance(before, after, next.courses ?? current.courses, next.learners ?? current.learners)) return respond({ error: "Attendance must refer to a learner registered in that course." }, 400);
        safeNext[key] = next[key];
      } else {
        const required = WRITE_PERMISSION[key];
        if (required && permissions.has(required)) safeNext[key] = next[key];
        else if (!(Array.isArray(current[key]) && Array.isArray(next[key]) && before.length > 0 && after.length === 0)) return respond({ error: `Your role does not include permission to update ${key}.` }, 403);
      }
    }
  }

  const stateJson = JSON.stringify(safeNext);
  if (stateJson.length > 1_500_000) return respond({ error: "Program data is over the 1.5 MB limit." }, 413);
  const now = new Date().toISOString();
  await env.DB.prepare("INSERT INTO program_state (user_id, state_json, updated_at) VALUES (?1, ?2, ?3) ON CONFLICT(user_id) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at")
    .bind(SHARED_WORKSPACE_ID, stateJson, now).run();
  return respond({ ok: true, updatedAt: now, access });
}
