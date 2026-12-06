"use client";

import {
  Activity, AlarmClock, ArrowDownToLine, Award, BookOpen, CalendarDays,
  Check, CheckCheck, ChevronDown, CircleAlert, ClipboardCheck, ClipboardList,
  Cloud, FileCheck2, FileSpreadsheet, FileText, FolderKanban, GraduationCap,
  Languages, LayoutDashboard, Link2, ListChecks, LockKeyhole, Menu, MessageSquareText,
  Plus, Search, Settings2, ShieldCheck, Sparkles, Target, Users, Video, UserCog,
  X, Zap,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type CourseStatus = "draft" | "pending" | "approved" | "delivery" | "assessment" | "review" | "improvement";
type Course = {
  id: string; title: string; category: string; cohort: string; language: string;
  status: CourseStatus; startDate: string; meetingTime: string; duration: string;
  description: string; zoomUrl: string; createdAt: string; certificateRule: string;
};
type Module = { id: string; courseId: string; title: string; sequence: string; topic: string };
type Lesson = { id: string; courseId: string; moduleId: string; title: string; date: string; objectives: string; minutes: string };
type Outcome = { id: string; courseId: string; text: string };
type Learner = { id: string; courseId: string; name: string; email: string; phone: string; location: string; registeredAt: string };
type Notice = { id: string; courseId: string; title: string; message: string; date: string; zoomUrl: string; type: string };
type Attendance = { id: string; courseId: string; learnerId: string; date: string; status: string; minutes: string; note: string };
type Assignment = { id: string; courseId: string; title: string; dueDate: string; instructions: string };
type Submission = { id: string; courseId: string; assignmentId: string; learnerId: string; status: string; feedback: string };
type Practice = { id: string; courseId: string; title: string; brief: string; deliverable: string; score: string };
type Quiz = { id: string; courseId: string; title: string; module: string; maxScore: string; passMark: string };
type Score = { id: string; courseId: string; quizId: string; learnerId: string; score: string; proficiency: string; date: string; feedback: string };
type Certificate = { id: string; courseId: string; learnerId: string; issueDate: string; reference: string };
type Review = { id: string; courseId: string; week: string; wins: string; barriers: string; actions: string; owner: string; dueDate: string };
type Approval = { id: string; courseId: string; title: string; detail: string; kind: string; payload: Record<string, string>; requestedAt: string; decision: string };
type AppState = {
  courses: Course[]; modules: Module[]; lessons: Lesson[]; outcomes: Outcome[]; learners: Learner[];
  notices: Notice[]; attendance: Attendance[]; assignments: Assignment[]; submissions: Submission[];
  practices: Practice[]; quizzes: Quiz[]; scores: Score[]; certificates: Certificate[]; reviews: Review[]; approvals: Approval[];
};

const EMPTY: AppState = { courses: [], modules: [], lessons: [], outcomes: [], learners: [], notices: [], attendance: [], assignments: [], submissions: [], practices: [], quizzes: [], scores: [], certificates: [], reviews: [], approvals: [] };
const CATALOG = [
  ["AI Agent Foundation", "Foundation"], ["Understanding Agentic AI", "Book / Course"],
  ["AI Agents for Engineers", "Book / Course"], ["Agent Memory and Knowledge", "Advanced AI"],
  ["Multi-Agent Systems", "Advanced AI"], ["Build AI Agents With Python", "Programming"],
  ["FastAPI / Python Projects", "Programming"], ["KHMER RAG for Production", "Advanced AI"],
  ["Smart LLM Router", "Advanced AI"], ["Database Mastery 2026 — Volume 1", "Book / Course"],
  ["Database Mastery 2026 — Volume 2", "Book / Course"], ["Master Gen AI Zero to Hero", "Book / Course"],
  ["21 Days to AI Assistant Mastery", "Learning Program"], ["Cambodia Healthcare AI", "Healthcare AI"],
  ["Healthcare AI Desk", "Project"], ["E-learning Platform", "Project"],
  ["Galaxy Simulator Engine", "Engineering Project"], ["Comprehensive Prompt Engineering", "Learning Program"],
  ["From Many Ideas to Lasting Stability", "Book / Course"], ["Advanced AI Projects", "Project Collection"],
].map(([title, category]) => ({ title, category }));

const NAV = [
  { id: "overview", en: "Overview", kh: "ទិដ្ឋភាពទូទៅ", icon: LayoutDashboard },
  { id: "courses", en: "Course workspaces", kh: "Workspace មុខវិជ្ជា", icon: FolderKanban },
  { id: "learners", en: "Learner registration", kh: "ចុះឈ្មោះអ្នកសិក្សា", icon: Users },
  { id: "delivery", en: "Zoom & notices", kh: "Zoom និងសេចក្តីជូនដំណឹង", icon: Video },
  { id: "attendance", en: "Attendance", kh: "វត្តមាន", icon: ClipboardCheck },
  { id: "assignments", en: "Assignments", kh: "កិច្ចការសិក្សា", icon: ClipboardList },
  { id: "practice", en: "Practice Room", kh: "បន្ទប់អនុវត្ត", icon: Zap },
  { id: "assessment", en: "Quizzes & scoring", kh: "កម្រងសំណួរ និងពិន្ទុ", icon: Target },
  { id: "progress", en: "Progress dashboard", kh: "ផ្ទាំងវឌ្ឍនភាព", icon: Activity },
  { id: "certificates", en: "Certificates", kh: "វិញ្ញាបនបត្រ", icon: Award },
  { id: "reviews", en: "Weekly review", kh: "ពិនិត្យប្រចាំសប្តាហ៍", icon: CalendarDays },
  { id: "reports", en: "Reports & exports", kh: "របាយការណ៍ និងនាំចេញ", icon: FileSpreadsheet },
  { id: "approvals", en: "Approval queue", kh: "សំណើអនុម័ត", icon: ShieldCheck },
  { id: "admin", en: "Admin dashboard", kh: "ផ្ទាំងគ្រប់គ្រង Admin", icon: UserCog },
];
const NAV_ACCESS: Record<string, string[]> = {
  courses: ["courses.view", "courses.create"], learners: ["learners.view", "learners.manage", "learners.self"], delivery: ["delivery.manage", "delivery.view"],
  attendance: ["attendance.view", "attendance.record", "attendance.self"], assignments: ["assignments.manage", "assignments.view"], practice: ["practice.manage", "practice.view"],
  assessment: ["assessment.manage", "assessment.view"], progress: ["attendance.view", "assessment.manage", "progress.self"], certificates: ["approvals.manage", "certificates.view"],
  reviews: ["reviews.manage"], reports: ["reports.view"], approvals: ["approvals.manage"],
};

const PERMISSIONS = [
  "courses.view", "courses.create", "courses.edit", "learners.view", "learners.manage",
  "attendance.view", "attendance.record", "attendance.manage", "delivery.manage", "assignments.manage",
  "practice.manage", "assessment.manage", "reviews.manage", "approvals.manage", "reports.view",
  "learners.self", "delivery.view", "attendance.self", "assignments.view", "practice.view",
  "assessment.view", "progress.self", "certificates.view",
];
const STUDENT_PERMISSIONS = ["courses.view", "learners.self", "delivery.view", "attendance.self", "assignments.view", "practice.view", "assessment.view", "progress.self", "certificates.view"];
const ROLE_DEFAULTS: Record<string, string[]> = {
  Student: STUDENT_PERMISSIONS,
  "Training Coordinator": ["courses.view", "courses.create", "learners.view", "attendance.view", "attendance.record"],
  Instructor: ["courses.view", "learners.view", "attendance.view", "attendance.record", "delivery.manage", "assignments.manage", "practice.manage", "assessment.manage", "reviews.manage", "approvals.manage"],
  "Attendance Officer": ["courses.view", "learners.view", "attendance.view", "attendance.record"],
  Viewer: ["courses.view", "learners.view", "attendance.view", "reports.view"],
  Custom: [],
  "No access": [],
};
const PERMISSION_LABELS: Record<string, [string, string]> = {
  "courses.view": ["View courses", "មើលវគ្គសិក្សា"], "courses.create": ["Create courses", "បង្កើតវគ្គសិក្សា"], "courses.edit": ["Edit course content", "កែខ្លឹមសារវគ្គ"],
  "learners.self": ["View own registration", "មើលការចុះឈ្មោះរបស់ខ្លួន"], "delivery.view": ["View course notices & Zoom details", "មើលសេចក្តីជូនដំណឹង និង Zoom"],
  "attendance.self": ["View own attendance", "មើលវត្តមានរបស់ខ្លួន"], "assignments.view": ["View course assignments", "មើលកិច្ចការវគ្គសិក្សា"],
  "practice.view": ["View Practice Room activities", "មើលសកម្មភាពបន្ទប់អនុវត្ត"], "assessment.view": ["View quizzes and own scores", "មើលកម្រងសំណួរ និងពិន្ទុរបស់ខ្លួន"],
  "progress.self": ["View own learning progress", "មើលវឌ្ឍនភាពសិក្សារបស់ខ្លួន"], "certificates.view": ["View own certificates", "មើលវិញ្ញាបនបត្ររបស់ខ្លួន"],
  "learners.view": ["View learners", "មើលអ្នកសិក្សា"], "learners.manage": ["Manage learner registration", "គ្រប់គ្រងការចុះឈ្មោះ"],
  "attendance.view": ["View attendance", "មើលវត្តមាន"], "attendance.record": ["Record attendance", "កត់ត្រាវត្តមាន"], "attendance.manage": ["Edit or delete attendance", "កែ ឬលុបវត្តមាន"],
  "delivery.manage": ["Manage Zoom & notices", "គ្រប់គ្រង Zoom និងសេចក្តីជូនដំណឹង"], "assignments.manage": ["Manage assignments", "គ្រប់គ្រងកិច្ចការ"],
  "practice.manage": ["Manage Practice Room", "គ្រប់គ្រងបន្ទប់អនុវត្ត"], "assessment.manage": ["Manage quizzes & scoring", "គ្រប់គ្រងកម្រងសំណួរ និងពិន្ទុ"],
  "reviews.manage": ["Manage weekly reviews", "គ្រប់គ្រងការពិនិត្យប្រចាំសប្តាហ៍"], "approvals.manage": ["Review approvals & certificates", "ពិនិត្យការអនុម័ត និងវិញ្ញាបនបត្រ"], "reports.view": ["View & export reports", "មើល និងនាំចេញរបាយការណ៍"],
};

type Field = { name: string; label: string; type?: "text" | "date" | "number" | "url" | "textarea" | "select"; required?: boolean; options?: { value: string; label: string }[]; choices?: (values: Record<string, string>) => { value: string; label: string }[]; placeholder?: string };
type FormSpec = { title: string; description?: string; fields: Field[]; submit: string; onSubmit: (values: Record<string, string>) => void };
type AccessInfo = { email: string; role: string; displayName: string; permissions: string[]; isAdmin: boolean };
type AssignedUser = { email: string; displayName: string; role: string; permissions: string[]; updatedAt: string };

const uid = () => globalThis.crypto?.randomUUID?.() ?? `r-${Date.now()}-${Math.random().toString(16).slice(2)}`;
const today = () => new Date().toISOString().slice(0, 10);
const escapeCsv = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
const prettyDate = (v: string) => v ? new Date(`${v}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "—";
const statusTone: Record<string, string> = { draft: "neutral", pending: "amber", approved: "green", delivery: "blue", assessment: "violet", review: "teal", improvement: "lime", Present: "green", Late: "amber", Absent: "rose", Excused: "neutral" };
const str = (v: unknown) => typeof v === "string" ? v : "";
function normalize(raw: Partial<AppState> | null | undefined): AppState {
  const clean = { ...EMPTY } as AppState;
  for (const key of Object.keys(clean) as (keyof AppState)[]) clean[key] = Array.isArray(raw?.[key]) ? raw[key] as never : [] as never;
  return clean;
}

function download(name: string, content: string, type: string) {
  const blob = new Blob([content], { type }); const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url);
}

function csvFor(rows: Record<string, unknown>[]) {
  if (!rows.length) return "\uFEFFNo records yet\r\n";
  const keys = Object.keys(rows[0]); return "\uFEFF" + [keys.map(escapeCsv).join(","), ...rows.map(row => keys.map(k => escapeCsv(row[k])).join(","))].join("\r\n");
}

export default function TrainingWorkspace({ displayName, signedIn }: { displayName: string; signedIn: boolean }) {
  const [lang, setLang] = useState<"en" | "kh">("kh");
  const [screen, setScreen] = useState("overview");
  const [data, setData] = useState<AppState>(EMPTY);
  const [access, setAccess] = useState<AccessInfo | null>(null);
  const [accessUsers, setAccessUsers] = useState<AssignedUser[]>([]);
  const [accessLoading, setAccessLoading] = useState(false);
  const [accessSaving, setAccessSaving] = useState(false);
  const [staffEmail, setStaffEmail] = useState("copeanechaphivatphnompenh@gmail.com");
  const [staffName, setStaffName] = useState("");
  const [staffRole, setStaffRole] = useState("Training Coordinator");
  const [staffPermissions, setStaffPermissions] = useState<string[]>(ROLE_DEFAULTS["Training Coordinator"]);
  const [selectedCourse, setSelectedCourse] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState<FormSpec | null>(null);
  const [search, setSearch] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const t = (en: string, kh: string) => lang === "kh" ? kh : en;
  const activeCourse = data.courses.find(c => c.id === selectedCourse);
  const courses = selectedCourse === "all" ? data.courses : data.courses.filter(c => c.id === selectedCourse);
  const pendingCount = data.approvals.filter(a => a.decision === "pending").length;
  const isAdmin = access?.isAdmin === true;
  const can = (permission: string) => isAdmin || !!access?.permissions.includes(permission);

  useEffect(() => {
    let alive = true;
    fetch("/api/program", { cache: "no-store" }).then(async r => {
      const body = await r.json(); if (!r.ok) throw new Error(body.error || `HTTP ${r.status}`);
      if (alive) { setData(normalize(body.state)); setAccess(body.access ?? null); }
    }).catch(e => alive && setError(String(e.message || e))).finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, []);

  const persist = useCallback(async (next: AppState) => {
    setData(next); setSaving(true); setSaveMessage(""); setError("");
    try {
      const res = await fetch("/api/program", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ state: next }) });
      const body = await res.json(); if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);
      setSaveMessage(t("Saved to your workspace", "បានរក្សាទុកក្នុង Workspace"));
    } catch (e) { setError(String((e as Error).message || e)); }
    finally { setSaving(false); }
  }, [lang]);

  const reloadAccessUsers = useCallback(async () => {
    if (!isAdmin) return;
    setAccessLoading(true);
    try {
      const res = await fetch("/api/access", { cache: "no-store" });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);
      setAccessUsers(body.users || []);
    } catch (e) { setError(String((e as Error).message || e)); }
    finally { setAccessLoading(false); }
  }, [isAdmin]);

  useEffect(() => { if (screen === "admin" && isAdmin) void reloadAccessUsers(); }, [screen, isAdmin, reloadAccessUsers]);

  const saveStaffAccess = async () => {
    setAccessSaving(true); setError(""); setSaveMessage("");
    try {
      const res = await fetch("/api/access", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: staffEmail, displayName: staffName, role: staffRole, permissions: staffPermissions }) });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);
      setSaveMessage(t("Role and permissions saved", "បានរក្សាទុកតួនាទី និងសិទ្ធិ"));
      await reloadAccessUsers();
    } catch (e) { setError(String((e as Error).message || e)); }
    finally { setAccessSaving(false); }
  };

  const revokeStaffAccess = async (email: string) => {
    if (!window.confirm(t(`Remove workspace access for ${email}?`, `ដកសិទ្ធិ Workspace របស់ ${email} ឬ?`))) return;
    try {
      const res = await fetch(`/api/access?email=${encodeURIComponent(email)}`, { method: "DELETE" });
      const body = await res.json(); if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);
      await reloadAccessUsers();
    } catch (e) { setError(String((e as Error).message || e)); }
  };

  const editStaffAccess = (staff: AssignedUser) => {
    setStaffEmail(staff.email); setStaffName(staff.displayName); setStaffRole(staff.role); setStaffPermissions(staff.permissions);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const changeStaffRole = (role: string) => {
    setStaffRole(role);
    setStaffPermissions(ROLE_DEFAULTS[role] ? [...ROLE_DEFAULTS[role]] : []);
  };

  const update = <K extends keyof AppState>(key: K, rows: AppState[K]) => void persist({ ...data, [key]: rows });
  const optionsForCourses = useMemo(() => data.courses.map(c => ({ value: c.id, label: c.title })), [data.courses]);
  const scopedLearners = (courseId = selectedCourse) => data.learners.filter(l => courseId === "all" || l.courseId === courseId);
  const scopedRecords = <T extends { courseId: string }>(items: T[]) => items.filter(x => selectedCourse === "all" || x.courseId === selectedCourse);

  const makeApproval = (courseId: string, title: string, detail: string, kind: string, payload: Record<string, string>) => {
    const approvals = [{ id: uid(), courseId, title, detail, kind, payload, requestedAt: new Date().toISOString(), decision: "pending" }, ...data.approvals];
    const courses = kind === "approve_plan" ? data.courses.map(c => c.id === courseId ? { ...c, status: "pending" as const } : c) : data.courses;
    persist({ ...data, courses, approvals });
  };

  const createCourse = (values: Record<string, string>) => {
    const title = values.customSubject?.trim() || values.subject;
    const course: Course = { id: uid(), title, category: values.customSubject?.trim() ? t("Custom subject", "មុខវិជ្ជាផ្ទាល់ខ្លួន") : CATALOG.find(x=>x.title===values.subject)?.category || "", cohort: values.cohort, language: values.language || "Khmer + English", status: "draft", startDate: values.startDate, meetingTime: values.meetingTime, duration: values.duration || "Saturday and Sunday · 4 hours each", description: values.description, zoomUrl: "", createdAt: new Date().toISOString(), certificateRule: "" };
    persist({ ...data, courses: [course, ...data.courses] }); setSelectedCourse(course.id); setScreen("courses");
  };

  const openCourseForm = () => setForm({ title: t("Create a course workspace", "បង្កើត Workspace វគ្គសិក្សា"), description: t("Choose a subject from your existing project and book list. Each course receives its own data space.", "ជ្រើសរើសមុខវិជ្ជាពីបញ្ជីគម្រោង និងសៀវភៅដែលមាន។ វគ្គនីមួយៗមានទិន្នន័យដាច់ដោយឡែក។"), fields: [
    { name: "subject", label: t("Subject / project", "មុខវិជ្ជា / គម្រោង"), type: "select", required: true, options: CATALOG.map(x => ({ value: x.title, label: `${x.title} · ${x.category}` })) },
    { name: "customSubject", label: t("Add a new subject or project (optional)", "បន្ថែមមុខវិជ្ជា ឬគម្រោងថ្មី (ស្រេចចិត្ត)"), placeholder: t("Use this when your list has a new book or project", "ប្រើនៅពេលមានសៀវភៅ ឬគម្រោងថ្មីដែលមិនទាន់មានក្នុងបញ្ជី") },
    { name: "cohort", label: t("Cohort name", "ឈ្មោះក្រុមសិក្សា"), placeholder: "2027 · Cohort 1", required: true },
    { name: "language", label: t("Teaching language", "ភាសាបង្រៀន"), type: "select", options: [{ value: "Khmer + English", label: "Khmer + English / ខ្មែរ + អង់គ្លេស" }, { value: "Khmer", label: "Khmer / ខ្មែរ" }, { value: "English", label: "English / អង់គ្លេស" }] },
    { name: "startDate", label: t("Start date (leave blank if undecided)", "ថ្ងៃចាប់ផ្តើម (ទុកទទេ បើមិនទាន់កំណត់)"), type: "date" },
    { name: "meetingTime", label: t("Meeting time / timezone", "ម៉ោងសិក្សា / តំបន់ម៉ោង"), placeholder: "TBD · Asia/Phnom_Penh" },
    { name: "duration", label: t("Schedule", "កាលវិភាគ"), placeholder: "Saturday + Sunday · 4 hours each" },
    { name: "description", label: t("Notes", "កំណត់សម្គាល់"), type: "textarea" },
  ], submit: t("Create draft", "បង្កើតសេចក្តីព្រាង"), onSubmit: createCourse });

  const addModule = () => activeCourse && setForm({ title: t("Add module or topic", "បន្ថែមម៉ូឌុល ឬប្រធានបទ"), fields: [
    { name: "title", label: t("Module title", "ចំណងជើងម៉ូឌុល"), required: true }, { name: "sequence", label: t("Order", "លំដាប់"), type: "number" }, { name: "topic", label: t("Topics covered", "ប្រធានបទសិក្សា"), type: "textarea" },
  ], submit: t("Add module", "បន្ថែមម៉ូឌុល"), onSubmit: v => update("modules", [{ id: uid(), courseId: activeCourse.id, title: v.title, sequence: v.sequence, topic: v.topic }, ...data.modules]) });
  const addLesson = () => activeCourse && setForm({ title: t("Create lesson plan", "រៀបចំផែនការមេរៀន"), fields: [
    { name: "title", label: t("Lesson title", "ចំណងជើងមេរៀន"), required: true }, { name: "moduleId", label: t("Module / topic", "ម៉ូឌុល / ប្រធានបទ"), type: "select", options: data.modules.filter(x => x.courseId === activeCourse.id).map(m => ({ value: m.id, label: m.title })) },
    { name: "date", label: t("Lesson date", "កាលបរិច្ឆេទមេរៀន"), type: "date" }, { name: "minutes", label: t("Duration (minutes)", "រយៈពេល (នាទី)"), type: "number" }, { name: "objectives", label: t("Learning activities / materials", "សកម្មភាពសិក្សា / សម្ភារៈ"), type: "textarea" },
  ], submit: t("Save lesson plan", "រក្សាទុកផែនការមេរៀន"), onSubmit: v => update("lessons", [{ id: uid(), courseId: activeCourse.id, moduleId: v.moduleId, title: v.title, date: v.date, minutes: v.minutes, objectives: v.objectives }, ...data.lessons]) });
  const addOutcome = () => activeCourse && setForm({ title: t("Add learning outcome", "បន្ថែមលទ្ធផលសិក្សា"), fields: [{ name: "text", label: t("Learners will be able to…", "អ្នកសិក្សានឹងអាច…"), type: "textarea", required: true }], submit: t("Save outcome", "រក្សាទុកលទ្ធផល"), onSubmit: v => update("outcomes", [{ id: uid(), courseId: activeCourse.id, text: v.text }, ...data.outcomes]) });

  const addLearner = () => setForm({ title: t("Register learner", "ចុះឈ្មោះអ្នកសិក្សា"), fields: [
    { name: "courseId", label: t("Course workspace", "Workspace វគ្គសិក្សា"), type: "select", required: true, options: optionsForCourses },
    { name: "name", label: t("Full name", "ឈ្មោះពេញ"), required: true }, { name: "email", label: "Email", type: "text" }, { name: "phone", label: t("Phone", "ទូរស័ព្ទ") }, { name: "location", label: t("Location", "ទីតាំង") },
  ], submit: t("Register learner", "ចុះឈ្មោះ"), onSubmit: v => update("learners", [{ id: uid(), courseId: v.courseId, name: v.name, email: v.email, phone: v.phone, location: v.location, registeredAt: today() }, ...data.learners]) });
  const addNotice = () => setForm({ title: t("Create Zoom link or notice", "បង្កើតតំណ Zoom ឬសេចក្តីជូនដំណឹង"), description: t("A notice can be saved directly. A live Zoom URL needs human approval before it is published in this workspace.", "អាចរក្សាទុកសេចក្តីជូនដំណឹងដោយផ្ទាល់។ តំណ Zoom ផ្ទាល់ត្រូវការការអនុម័តពីមនុស្ស មុនបង្ហាញក្នុង Workspace។"), fields: [
    { name: "courseId", label: t("Course workspace", "Workspace វគ្គសិក្សា"), type: "select", required: true, options: optionsForCourses },
    { name: "title", label: t("Title", "ចំណងជើង"), required: true }, { name: "type", label: t("Type", "ប្រភេទ"), type: "select", options: [{ value: "Zoom session", label: "Zoom session / វគ្គ Zoom" }, { value: "Notice", label: "Notice / សេចក្តីជូនដំណឹង" }] },
    { name: "date", label: t("Date / time (leave blank if not confirmed)", "កាលបរិច្ឆេទ / ម៉ោង (ទុកទទេ បើមិនទាន់បញ្ជាក់)"), type: "date" }, { name: "zoomUrl", label: t("Zoom link", "តំណ Zoom"), type: "url", placeholder: "https://zoom.us/j/..." }, { name: "message", label: t("Details", "ព័ត៌មានលម្អិត"), type: "textarea" },
  ], submit: t("Save notice", "រក្សាទុកសេចក្តីជូនដំណឹង"), onSubmit: v => v.zoomUrl ? makeApproval(v.courseId, t("Publish Zoom link", "អនុម័តបង្ហោះតំណ Zoom"), `${v.title} · ${v.date || t("date not entered", "មិនទាន់បញ្ចូលថ្ងៃ")}`, "create_notice", { title:v.title, type:v.type, date:v.date, zoomUrl:v.zoomUrl, message:v.message }) : update("notices", [{ id: uid(), courseId: v.courseId, title: v.title, type: v.type, date: v.date, zoomUrl: "", message: v.message }, ...data.notices]) });
  const addAttendance = () => setForm({ title: t("Record attendance", "កត់ត្រាវត្តមាន"), fields: [
    { name: "courseId", label: t("Course workspace", "Workspace វគ្គសិក្សា"), type: "select", required: true, options: optionsForCourses },
    { name: "learnerId", label: t("Learner", "អ្នកសិក្សា"), type: "select", required: true, choices: v => scopedLearners(v.courseId).map(x => ({ value: x.id, label: x.name })) },
    { name: "date", label: t("Session date", "កាលបរិច្ឆេទសិក្សា"), type: "date", required: true }, { name: "status", label: t("Attendance status", "ស្ថានភាពវត្តមាន"), type: "select", options: ["Present", "Late", "Absent", "Excused"].map(v => ({ value: v, label: t(v === "Present" ? "Present" : v === "Late" ? "Late" : v === "Absent" ? "Absent" : "Excused", v === "Present" ? "មានវត្តមាន" : v === "Late" ? "យឺត" : v === "Absent" ? "អវត្តមាន" : "មានច្បាប់" ) })) },
    { name: "minutes", label: t("Minutes attended", "នាទីចូលរួម") , type: "number" }, { name: "note", label: t("Note", "កំណត់សម្គាល់") },
  ], submit: t("Save attendance", "រក្សាទុកវត្តមាន"), onSubmit: v => update("attendance", [{ id: uid(), courseId: v.courseId, learnerId: v.learnerId, date: v.date, status: v.status, minutes: v.minutes, note: v.note }, ...data.attendance]) });
  const addAssignment = () => setForm({ title: t("Create assignment", "បង្កើតកិច្ចការ"), fields: [
    { name: "courseId", label: t("Course workspace", "Workspace វគ្គសិក្សា"), type: "select", required: true, options: optionsForCourses }, { name: "title", label: t("Assignment", "កិច្ចការ"), required: true }, { name: "dueDate", label: t("Due date", "ថ្ងៃកំណត់ប្រគល់"), type: "date" }, { name: "instructions", label: t("Task instructions", "សេចក្តីណែនាំកិច្ចការ"), type: "textarea" },
  ], submit: t("Save assignment", "រក្សាទុកកិច្ចការ"), onSubmit: v => update("assignments", [{ id: uid(), courseId: v.courseId, title: v.title, dueDate: v.dueDate, instructions: v.instructions }, ...data.assignments]) });
  const addSubmission = () => setForm({ title: t("Update assignment submission", "កត់ត្រាការប្រគល់កិច្ចការ"), fields: [
    { name: "courseId", label: t("Course workspace", "Workspace វគ្គសិក្សា"), type: "select", required: true, options: optionsForCourses }, { name: "assignmentId", label: t("Assignment", "កិច្ចការ"), type: "select", choices: v => data.assignments.filter(a => a.courseId === v.courseId).map(a => ({ value: a.id, label: a.title })) }, { name: "learnerId", label: t("Learner", "អ្នកសិក្សា"), type: "select", choices: v => scopedLearners(v.courseId).map(l => ({ value: l.id, label: l.name })) }, { name: "status", label: t("Status", "ស្ថានភាព"), type: "select", options: ["Submitted", "Reviewed", "Needs revision"].map(v => ({ value: v, label: v })) }, { name: "feedback", label: t("Feedback", "មតិកែលម្អ"), type: "textarea" },
  ], submit: t("Save submission", "រក្សាទុកការប្រគល់"), onSubmit: v => update("submissions", [{ id: uid(), courseId: v.courseId, assignmentId: v.assignmentId, learnerId: v.learnerId, status: v.status, feedback: v.feedback }, ...data.submissions]) });
  const addPractice = () => setForm({ title: t("Create Practice Room activity", "បង្កើតសកម្មភាពបន្ទប់អនុវត្ត"), fields: [
    { name: "courseId", label: t("Course workspace", "Workspace វគ្គសិក្សា"), type: "select", required: true, options: optionsForCourses }, { name: "title", label: t("Practice activity", "សកម្មភាពអនុវត្ត"), required: true }, { name: "brief", label: t("Scenario / prompt", "សេណារីយ៉ូ / Prompt"), type: "textarea" }, { name: "deliverable", label: t("Expected output", "លទ្ធផលដែលត្រូវប្រគល់"), type: "textarea" },
  ], submit: t("Save practice", "រក្សាទុកសកម្មភាព"), onSubmit: v => update("practices", [{ id: uid(), courseId: v.courseId, title: v.title, brief: v.brief, deliverable: v.deliverable, score: "" }, ...data.practices]) });
  const addQuiz = () => setForm({ title: t("Create quiz", "បង្កើតកម្រងសំណួរ"), fields: [
    { name: "courseId", label: t("Course workspace", "Workspace វគ្គសិក្សា"), type: "select", required: true, options: optionsForCourses }, { name: "title", label: t("Quiz title", "ចំណងជើងកម្រងសំណួរ"), required: true }, { name: "module", label: t("Module / topic", "ម៉ូឌុល / ប្រធានបទ") }, { name: "maxScore", label: t("Maximum score", "ពិន្ទុអតិបរមា"), type: "number" }, { name: "passMark", label: t("Passing score (optional)", "ពិន្ទុជាប់ (ស្រេចចិត្ត)"), type: "number" },
  ], submit: t("Save quiz", "រក្សាទុកកម្រងសំណួរ"), onSubmit: v => update("quizzes", [{ id: uid(), courseId: v.courseId, title: v.title, module: v.module, maxScore: v.maxScore, passMark: v.passMark }, ...data.quizzes]) });
  const addScore = () => setForm({ title: t("Record quiz result & proficiency", "កត់ត្រាពិន្ទុ និងកម្រិតសមត្ថភាព"), description: t("Proficiency uses a 1–10 scale. Enter actual observed results only.", "កម្រិតសមត្ថភាពប្រើមាត្រដ្ឋាន ១–១០។ បញ្ចូលតែលទ្ធផលដែលបានសង្កេតពិតប្រាកដ។"), fields: [
    { name: "courseId", label: t("Course workspace", "Workspace វគ្គសិក្សា"), type: "select", required: true, options: optionsForCourses }, { name: "quizId", label: t("Quiz", "កម្រងសំណួរ"), type: "select", choices: v => data.quizzes.filter(q => q.courseId === v.courseId).map(q => ({ value: q.id, label: q.title })) }, { name: "learnerId", label: t("Learner", "អ្នកសិក្សា"), type: "select", choices: v => scopedLearners(v.courseId).map(l => ({ value: l.id, label: l.name })) }, { name: "score", label: t("Score earned", "ពិន្ទុទទួលបាន"), type: "number" }, { name: "proficiency", label: t("Proficiency (1–10)", "កម្រិតសមត្ថភាព (១–១០)"), type: "number", required: true }, { name: "date", label: t("Assessment date", "កាលបរិច្ឆេទវាយតម្លៃ"), type: "date" }, { name: "feedback", label: t("Feedback / evidence", "មតិកែលម្អ / ភស្តុតាង"), type: "textarea" },
  ], submit: t("Save result", "រក្សាទុកលទ្ធផល"), onSubmit: v => update("scores", [{ id: uid(), courseId: v.courseId, quizId: v.quizId, learnerId: v.learnerId, score: v.score, proficiency: v.proficiency, date: v.date, feedback: v.feedback }, ...data.scores]) });
  const addReview = () => setForm({ title: t("Add weekly review", "បន្ថែមការពិនិត្យប្រចាំសប្តាហ៍"), fields: [
    { name: "courseId", label: t("Course workspace", "Workspace វគ្គសិក្សា"), type: "select", required: true, options: optionsForCourses }, { name: "week", label: t("Week of", "សប្តាហ៍ចាប់ពី"), type: "date", required: true }, { name: "wins", label: t("What worked well", "អ្វីដែលដំណើរការល្អ"), type: "textarea" }, { name: "barriers", label: t("Barriers / missing data", "បញ្ហារាំងស្ទះ / ទិន្នន័យខ្វះ"), type: "textarea" }, { name: "actions", label: t("Improvement actions", "សកម្មភាពកែលម្អ"), type: "textarea" }, { name: "owner", label: t("Action owner", "អ្នកទទួលខុសត្រូវ") }, { name: "dueDate", label: t("Follow-up due date", "ថ្ងៃកំណត់តាមដាន"), type: "date" },
  ], submit: t("Save review", "រក្សាទុកការពិនិត្យ"), onSubmit: v => update("reviews", [{ id: uid(), courseId: v.courseId, week: v.week, wins: v.wins, barriers: v.barriers, actions: v.actions, owner: v.owner, dueDate: v.dueDate }, ...data.reviews]) });

  const requestPlanApproval = (c: Course) => makeApproval(c.id, t("Approve course plan", "អនុម័តផែនការវគ្គ"), `${c.title} · ${c.cohort}`, "approve_plan", {});
  const requestCourseUpdate = (c: Course) => setForm({ title: t("Request a major course change", "ស្នើកែប្រែសំខាន់លើវគ្គ"), description: t("The change will stay pending until a human reviewer approves it.", "ការផ្លាស់ប្តូរនឹងរង់ចាំរហូតដល់អ្នកត្រួតពិនិត្យអនុម័ត។"), fields: [
    { name: "startDate", label: t("Start date", "ថ្ងៃចាប់ផ្តើម"), type: "date" }, { name: "meetingTime", label: t("Meeting time / timezone", "ម៉ោងសិក្សា / តំបន់ម៉ោង"), placeholder: "Asia/Phnom_Penh" }, { name: "zoomUrl", label: t("Zoom link", "តំណ Zoom"), type: "url" }, { name: "duration", label: t("Schedule", "កាលវិភាគ") }, { name: "reason", label: t("Reason / change note", "មូលហេតុ / កំណត់សម្គាល់"), type: "textarea", required: true },
  ], submit: t("Send for approval", "បញ្ជូនសុំអនុម័ត"), onSubmit: v => makeApproval(c.id, t("Course schedule / Zoom change", "កែប្រែកាលវិភាគ / Zoom"), v.reason, "course_update", { startDate: v.startDate, meetingTime: v.meetingTime, zoomUrl: v.zoomUrl, duration: v.duration }) });
  const requestDelivery = (c: Course) => makeApproval(c.id, t("Approve course delivery", "អនុម័តការបើកបង្រៀន"), `${c.title} · ${t("Confirm readiness before announcing sessions", "បញ្ជាក់ភាពត្រៀមរួចរាល់មុនជូនដំណឹងវគ្គ")}`, "start_delivery", {});
  const requestCertificate = () => setForm({ title: t("Request a certificate", "ស្នើចេញវិញ្ញាបនបត្រ"), description: t("Certificate eligibility criteria have not been specified. Human approval is required for every issue.", "មិនទាន់មានលក្ខខណ្ឌទទួលវិញ្ញាបនបត្រទេ។ ត្រូវមានការអនុម័តពីមនុស្សសម្រាប់រាល់ការចេញ។"), fields: [
    { name: "courseId", label: t("Course workspace", "Workspace វគ្គសិក្សា"), type: "select", required: true, options: optionsForCourses }, { name: "learnerId", label: t("Learner", "អ្នកសិក្សា"), type: "select", required: true, choices: v => scopedLearners(v.courseId).map(l => ({ value: l.id, label: l.name })) }, { name: "reason", label: t("Evidence / notes for reviewer", "ភស្តុតាង / កំណត់សម្គាល់ជូនអ្នកត្រួតពិនិត្យ"), type: "textarea" },
  ], submit: t("Request approval", "ស្នើសុំអនុម័ត"), onSubmit: v => makeApproval(v.courseId, t("Issue certificate", "ចេញវិញ្ញាបនបត្រ"), v.reason || t("Certificate issue request", "សំណើចេញវិញ្ញាបនបត្រ"), "issue_certificate", { learnerId: v.learnerId }) });

  const approve = (a: Approval, decision: "approved" | "rejected") => {
    let next = { ...data };
    if (decision === "approved") {
      if (a.kind === "approve_plan") next.courses = data.courses.map(c => c.id === a.courseId ? { ...c, status: "approved" as const } : c);
      if (a.kind === "start_delivery") next.courses = data.courses.map(c => c.id === a.courseId ? { ...c, status: "delivery" as const } : c);
      if (a.kind === "course_update") next.courses = data.courses.map(c => c.id === a.courseId ? { ...c, startDate: a.payload.startDate || c.startDate, meetingTime: a.payload.meetingTime || c.meetingTime, zoomUrl: a.payload.zoomUrl || c.zoomUrl, duration: a.payload.duration || c.duration } : c);
      if (a.kind === "issue_certificate") next.certificates = [{ id: uid(), courseId: a.courseId, learnerId: a.payload.learnerId, issueDate: today(), reference: `AI27-${Date.now().toString().slice(-6)}` }, ...data.certificates];
      if (a.kind === "create_notice") next.notices = [{ id: uid(), courseId: a.courseId, title:a.payload.title, type:a.payload.type, date:a.payload.date, zoomUrl:a.payload.zoomUrl, message:a.payload.message }, ...data.notices];
      if (a.kind === "delete_course") {
        next.courses = data.courses.filter(c => c.id !== a.courseId);
        for (const key of ["modules","lessons","outcomes","learners","notices","attendance","assignments","submissions","practices","quizzes","scores","certificates","reviews"] as const) next[key] = data[key].filter(item => item.courseId !== a.courseId) as never;
      }
    }
    if (decision === "rejected" && a.kind === "approve_plan") next.courses = data.courses.map(c => c.id === a.courseId ? { ...c, status: "draft" as const } : c);
    next.approvals = data.approvals.map(x => x.id === a.id ? { ...x, decision } : x); persist(next);
  };

  const deleteRow = (key: keyof AppState, id: string) => {
    if (!window.confirm(t("Delete this record?", "លុបកំណត់ត្រានេះឬ?"))) return;
    const next = { ...data } as AppState;
    const rows = data[key] as { id: string }[];
    (next[key] as { id: string }[]) = rows.filter(x => x.id !== id);
    if (key === "learners") {
      next.attendance = data.attendance.filter(x => x.learnerId !== id);
      next.submissions = data.submissions.filter(x => x.learnerId !== id);
      next.scores = data.scores.filter(x => x.learnerId !== id);
      next.certificates = data.certificates.filter(x => x.learnerId !== id);
      next.approvals = data.approvals.filter(x => !(x.kind === "issue_certificate" && x.payload.learnerId === id && x.decision === "pending"));
    }
    if (key === "assignments") next.submissions = data.submissions.filter(x => x.assignmentId !== id);
    if (key === "quizzes") next.scores = data.scores.filter(x => x.quizId !== id);
    if (key === "modules") next.lessons = data.lessons.filter(x => x.moduleId !== id);
    persist(next);
  };

  const startEdit = (item: Course) => { setSelectedCourse(item.id); setScreen("course-workspace"); };
  const requestCourseDeletion = (course: Course) => makeApproval(course.id, t("Delete course workspace", "ស្នើលុប Workspace វគ្គសិក្សា"), `${course.title} · ${t("All linked course records will also be removed after approval.", "កំណត់ត្រាដែលភ្ជាប់នឹងវគ្គនេះនឹងត្រូវលុបក្រោយអនុម័ត។")}`, "delete_course", {});
  const csvMap: Record<string, () => Record<string, unknown>[]> = {
    courses: () => data.courses.map(({ id, ...r }) => ({ ...r })), learners: () => data.learners.map(l => ({ course: data.courses.find(c => c.id === l.courseId)?.title, name: l.name, email: l.email, phone: l.phone, location: l.location, registered: l.registeredAt })), attendance: () => data.attendance.map(a => ({ course: data.courses.find(c => c.id === a.courseId)?.title, learner: data.learners.find(l => l.id === a.learnerId)?.name, date: a.date, status: a.status, minutes: a.minutes, note: a.note })), scores: () => data.scores.map(s => ({ course: data.courses.find(c => c.id === s.courseId)?.title, learner: data.learners.find(l => l.id === s.learnerId)?.name, quiz: data.quizzes.find(q => q.id === s.quizId)?.title, score: s.score, proficiency_1_to_10: s.proficiency, date: s.date, feedback: s.feedback })), assignments: () => data.assignments.map(a => ({ course: data.courses.find(c => c.id === a.courseId)?.title, title: a.title, due_date: a.dueDate, instructions: a.instructions })), notices: () => data.notices.map(n => ({ course: data.courses.find(c => c.id === n.courseId)?.title, type: n.type, title: n.title, date: n.date, zoom_url: n.zoomUrl, message: n.message })), reviews: () => data.reviews.map(r => ({ course: data.courses.find(c => c.id === r.courseId)?.title, week: r.week, wins: r.wins, barriers: r.barriers, actions: r.actions, owner: r.owner, due_date: r.dueDate })),
  };
  const exportMarkdown = () => {
    const lines = [`# AI Training Program 2027 — ${t("Weekly / Program Summary", "សេចក្តីសង្ខេបកម្មវិធី")}`, ``, `- ${t("Generated", "បង្កើតនៅ")}: ${new Date().toLocaleString()}`, `- ${t("Courses", "វគ្គសិក្សា")}: ${data.courses.length}`, `- ${t("Learners", "អ្នកសិក្សា")}: ${data.learners.length}`, `- ${t("Sessions recorded", "វគ្គដែលបានកត់ត្រា")}: ${new Set(data.attendance.map(a => a.date)).size}`, `- ${t("Pending approvals", "សំណើរង់ចាំអនុម័ត")}: ${pendingCount}`, ``, `## ${t("Course status", "ស្ថានភាពវគ្គ")}`, ...(data.courses.length ? data.courses.map(c => `- **${c.title}** (${c.cohort}) — ${c.status}; ${t("start", "ចាប់ផ្តើម")}: ${c.startDate || t("not entered", "មិនទាន់បញ្ចូល")}; Zoom: ${c.zoomUrl ? "provided" : t("not provided", "មិនទាន់មាន")}`) : [`- ${t("No course records yet.", "មិនទាន់មានកំណត់ត្រាវគ្គសិក្សាទេ។")}`]), ``, `## ${t("Missing information", "ព័ត៌មានមិនទាន់មាន")}`, ...missingItems().map(x => `- ${x}`), ``, `## ${t("Weekly review notes", "កំណត់ត្រាពិនិត្យប្រចាំសប្តាហ៍")}`, ...(data.reviews.length ? data.reviews.map(r => `- ${r.week} · ${data.courses.find(c => c.id === r.courseId)?.title || ""}\n  - ${t("Wins", "អ្វីដែលដំណើរការល្អ")}: ${r.wins || "—"}\n  - ${t("Barriers", "បញ្ហារាំងស្ទះ")}: ${r.barriers || "—"}\n  - ${t("Actions", "សកម្មភាពកែលម្អ")}: ${r.actions || "—"}`) : [`- ${t("No weekly reviews entered.", "មិនទាន់បានបញ្ចូលការពិនិត្យប្រចាំសប្តាហ៍ទេ។")}`])];
    download("AI_Training_2027_Summary.md", lines.join("\n"), "text/markdown;charset=utf-8");
  };
  const missingItems = () => {
    const misses: string[] = [];
    if (!data.courses.length) misses.push(t("Course records not entered", "មិនទាន់បញ្ចូលកំណត់ត្រាវគ្គសិក្សា"));
    data.courses.forEach(c => { if (!c.startDate) misses.push(`${c.title}: ${t("exact start date not entered", "មិនទាន់បញ្ចូលថ្ងៃចាប់ផ្តើមជាក់លាក់")}`); if (!c.meetingTime) misses.push(`${c.title}: ${t("meeting time not entered", "មិនទាន់បញ្ចូលម៉ោងសិក្សា")}`); if (!c.zoomUrl) misses.push(`${c.title}: ${t("Zoom link not entered", "មិនទាន់បញ្ចូលតំណ Zoom")}`); if (!data.learners.some(l => l.courseId === c.id)) misses.push(`${c.title}: ${t("learner registrations not entered", "មិនទាន់បញ្ចូលការចុះឈ្មោះអ្នកសិក្សា")}`); });
    return misses;
  };
  const exportDocxReady = () => {
    const text = [`AI TRAINING PROGRAM 2027`, `Weekly and Program Summary`, `Generated: ${new Date().toLocaleString()}`, ``, `PROGRAM SNAPSHOT`, `Courses: ${data.courses.length} | Learners: ${data.learners.length} | Pending approvals: ${pendingCount}`, ``, `COURSES`, ...(data.courses.length ? data.courses.map(c => `${c.title} — ${c.cohort}\nStatus: ${c.status}\nStart date: ${c.startDate || "NOT ENTERED"}\nMeeting time: ${c.meetingTime || "NOT ENTERED"}\nZoom link: ${c.zoomUrl || "NOT ENTERED"}`) : ["No course records have been entered."]), ``, `MISSING INFORMATION`, ...(missingItems().length ? missingItems() : ["No missing information identified from currently entered fields."]), ``, `WEEKLY REVIEWS`, ...(data.reviews.length ? data.reviews.map(r => `Week of ${r.week}\nWins: ${r.wins || "—"}\nBarriers: ${r.barriers || "—"}\nActions: ${r.actions || "—"}\nOwner: ${r.owner || "—"}`) : ["No weekly review notes have been entered."])].join("\n\n");
    const esc = (s:string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
    const body = text.split("\n\n").flatMap(block => block.split("\n").map(line => /^[A-Z0-9 ·]+$/.test(line) && line.length > 4 ? `<h2>${esc(line)}</h2>` : `<p>${esc(line)}</p>`)).join("\n");
    download("AI_Training_2027_DOCX_ready.html", `<!doctype html><html><head><meta charset="utf-8"><title>AI Training 2027 Report</title><style>body{font-family:Arial,sans-serif;line-height:1.65;max-width:850px;margin:45px auto;color:#19334a}h1{color:#0c665f;font-size:26px}h2{color:#256b64;font-size:17px;border-bottom:1px solid #dfe9e6;padding-bottom:5px;margin-top:26px}p{margin:0 0 12px;white-space:pre-wrap}</style></head><body><h1>AI Training Program 2027</h1>${body}</body></html>`, "text/html;charset=utf-8");
  };
  const exportBackup = () => download("AI_Training_2027_backup.json", JSON.stringify({ schemaVersion: 1, exportedAt: new Date().toISOString(), state: data }, null, 2), "application/json");
  const importBackup = async (file?: File) => { if (!file) return; try { const body = JSON.parse(await file.text()); const next = normalize(body.state ?? body); if (!window.confirm(t("Replace this workspace with the imported backup?", "ជំនួស Workspace នេះដោយឯកសារបម្រុងដែលបាននាំចូលឬ?"))) return; await persist(next); } catch { setError(t("That JSON backup could not be read.", "មិនអាចអានឯកសារ JSON នោះបានទេ។")); } finally { if (fileRef.current) fileRef.current.value = ""; } };

  const getLearnerName = (id: string) => data.learners.find(l => l.id === id)?.name || t("Learner not found", "រកមិនឃើញអ្នកសិក្សា");
  const getCourseName = (id: string) => data.courses.find(c => c.id === id)?.title || t("Course not found", "រកមិនឃើញវគ្គ");
  const averageProficiency = (courseId: string, learnerId?: string) => { const arr = data.scores.filter(x => x.courseId === courseId && (!learnerId || x.learnerId === learnerId)).map(x => Number(x.proficiency)).filter(n => n >= 1 && n <= 10); return arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1) : "—"; };
  const attendanceRate = () => { const rows = scopedRecords(data.attendance); if (!rows.length) return null; return Math.round(rows.filter(a => a.status === "Present" || a.status === "Late").length / rows.length * 100); };
  const learnerProgress = (learner: Learner) => {
    const attendance = data.attendance.filter(a => a.learnerId === learner.id); const attendRate = attendance.length ? Math.round(attendance.filter(a => a.status === "Present" || a.status === "Late").length / attendance.length * 100) : null;
    const assigned = data.assignments.filter(a => a.courseId === learner.courseId); const done = data.submissions.filter(s => s.learnerId === learner.id && s.status === "Reviewed").length;
    return { attendance: attendRate, assignments: assigned.length ? Math.min(100, Math.round(done / assigned.length * 100)) : null, proficiency: averageProficiency(learner.courseId, learner.id) };
  };

  const missing = missingItems();
  const filteredSearch = (value: string) => value.toLowerCase().includes(search.toLowerCase());

  const heading = NAV.find(n => n.id === screen)?.[lang] || (screen === "course-workspace" ? t("Course workspace", "Workspace វគ្គសិក្សា") : t("Overview", "ទិដ្ឋភាពទូទៅ"));

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Sparkles size={20} /></div><div><strong>AI 2027</strong><small>{t("TRAINING STUDIO", "មជ្ឈមណ្ឌលបណ្តុះបណ្តាល")}</small></div><button className="mobile-close" onClick={() => document.body.classList.remove("nav-open")} aria-label="Close navigation"><X size={18}/></button></div>
      <div className="program-chip"><span className="online-dot"/><span>{t("ONLINE PROGRAM", "កម្មវិធីអនឡាញ")}</span><span className="program-year">2027</span></div>
      <div className="nav-label">{t("PROGRAM", "កម្មវិធី")}</div>
      <nav className="main-nav">{NAV.filter(item => item.id === "overview" || (item.id === "admin" ? isAdmin : (NAV_ACCESS[item.id] || []).some(can))).map(item => { const Icon = item.icon; return <button key={item.id} className={`nav-item ${screen === item.id || (screen === "course-workspace" && item.id === "courses") ? "active" : ""}`} onClick={() => setScreen(item.id)}><Icon size={18}/><span>{item[lang]}</span>{item.id === "approvals" && pendingCount > 0 && <b className="nav-count">{pendingCount}</b>}</button>; })}</nav>
      {activeCourse && <div className="sidebar-context"><div className="nav-label">{t("ACTIVE WORKSPACE", "WORKSPACE កំពុងប្រើ")}</div><div className="active-course-mini"><FolderKanban size={16}/><span>{activeCourse.title}</span></div></div>}
      <div className="sidebar-bottom"><div className="owner-icon">{(displayName || "S").slice(0,1).toUpperCase()}</div><div className="owner-text"><strong>{displayName || t("Program owner", "ម្ចាស់កម្មវិធី")}</strong><small>{access?.role || (signedIn ? t("Awaiting role", "រង់ចាំតួនាទី") : t("Local preview", "ទិដ្ឋភាពមូលដ្ឋាន"))}</small></div>{isAdmin?<ShieldCheck size={16} className="owner-lock"/>:<LockKeyhole size={15} className="owner-lock"/>}</div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div className="topbar-left"><button className="menu-button" onClick={() => document.body.classList.toggle("nav-open")} aria-label="Open navigation"><Menu size={19}/></button><div className="crumb"><span>{t("AI Training 2027", "កម្មវិធីបណ្តុះបណ្តាល AI ២០២៧")}</span><span className="crumb-slash">/</span><strong>{heading}</strong></div></div><div className="topbar-right"><div className="save-state">{saving ? <><span className="saving-pulse"/>{t("Saving…", "កំពុងរក្សាទុក…")}</> : error ? <><CircleAlert size={15}/>{t("Needs attention", "ត្រូវការពិនិត្យ")}</> : <><Cloud size={16}/>{loading ? t("Loading…", "កំពុងផ្ទុក…") : saveMessage || t("Synced", "បានធ្វើសមកាលកម្ម")}</>}</div><button className="lang-toggle" onClick={() => setLang(lang === "kh" ? "en" : "kh")} title="Change language"><Languages size={16}/><span>{lang === "kh" ? "ខ្មែរ" : "English"}</span><ChevronDown size={13}/></button></div></header>
      <section className="content-area">
        {error && <div className="error-banner"><CircleAlert size={17}/><span>{error} · {t("Use export or backup after the connection is restored.", "សូមនាំចេញ ឬបម្រុងទុកក្រោយពេលភ្ជាប់ឡើងវិញ។")}</span><button onClick={() => setError("")}><X size={16}/></button></div>}
        {screen === "overview" && <>
          <div className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-dot"/>{t("2027 COHORT PLANNING", "ផែនការក្រុមសិក្សា ឆ្នាំ២០២៧")}</div><h1>{t("Build skills. Practice together. Measure progress.", "បង្កើនជំនាញ · អនុវត្តរួមគ្នា · តាមដានវឌ្ឍនភាព")}</h1><p>{t("One bilingual workspace for planning and running your Zoom-based AI learning program.", "Workspace ពីរភាសាតែមួយ សម្រាប់រៀបចំ និងដំណើរការកម្មវិធីសិក្សា AI តាម Zoom។")}</p></div>{can("courses.create")&&<button className="button primary" onClick={openCourseForm}><Plus size={17}/>{t("Create course", "បង្កើតវគ្គសិក្សា")}</button>}</div>
          <div className="callout-plan"><div className="callout-icon"><CalendarDays size={19}/></div><div><strong>{t("Weekend learning format", "ទម្រង់សិក្សាចុងសប្តាហ៍")}</strong><span>{t("Saturday · 4 hours & Sunday · 4 hours · exact 2027 dates and times are not entered yet.", "ថ្ងៃសៅរ៍ · ៤ ម៉ោង និងថ្ងៃអាទិត្យ · ៤ ម៉ោង · មិនទាន់បញ្ចូលថ្ងៃ និងម៉ោងជាក់លាក់សម្រាប់ឆ្នាំ២០២៧ទេ។")}</span></div><span className="timezone-tag">Asia/Phnom_Penh</span></div>
          <div className="stat-grid">
            <Metric icon={<BookOpen/>} label={t("Course workspaces", "Workspace វគ្គសិក្សា")} value={String(data.courses.length)} sub={t("Separate subject records", "ទិន្នន័យមុខវិជ្ជាដាច់ដោយឡែក")} tone="teal"/>
            <Metric icon={<Users/>} label={t("Registered learners", "អ្នកសិក្សាបានចុះឈ្មោះ")} value={String(data.learners.length)} sub={t("Across selected workspaces", "សរុបគ្រប់ Workspace")} tone="blue"/>
            <Metric icon={<ClipboardCheck/>} label={t("Attendance recorded", "វត្តមានបានកត់ត្រា")} value={attendanceRate() === null ? "—" : `${attendanceRate()}%`} sub={data.attendance.length ? `${data.attendance.length} ${t("records", "កំណត់ត្រា")}` : t("No attendance data yet", "មិនទាន់មានទិន្នន័យវត្តមាន")} tone="violet"/>
            <Metric icon={<ShieldCheck/>} label={t("Pending approvals", "សំណើរង់ចាំអនុម័ត")} value={String(pendingCount)} sub={t("Human review required", "ត្រូវការការត្រួតពិនិត្យពីមនុស្ស")} tone="amber"/>
          </div>
          <div className="section-heading"><div><div className="eyebrow">{t("GUIDED WORKFLOW", "លំហូរការងារណែនាំ")}</div><h2>{t("From plan to improvement", "ពីផែនការទៅការកែលម្អ")}</h2></div><span className="muted">{t("Progress uses entered records only", "វឌ្ឍនភាពផ្អែកតែលើទិន្នន័យដែលបានបញ្ចូល")}</span></div>
          <div className="workflow-grid">{[
            ["01", t("Course planning", "រៀបចំវគ្គ"), data.courses.length > 0, "courses"], ["02", t("Human approval", "ការអនុម័តពីមនុស្ស"), data.courses.some(c => ["approved","delivery","assessment","review","improvement"].includes(c.status)), "approvals"], ["03", t("Delivery", "ការបង្រៀន"), data.attendance.length > 0 || data.notices.length > 0, "delivery"], ["04", t("Assessment", "ការវាយតម្លៃ"), data.scores.length > 0 || data.quizzes.length > 0, "assessment"], ["05", t("Feedback", "មតិកែលម្អ"), data.reviews.length > 0 || data.submissions.length > 0, "reviews"], ["06", t("Improvement", "ការកែលម្អ"), data.reviews.some(r => !!r.actions), "reviews"],
          ].map(([n,label,done,target]) => <button key={String(n)} className={`workflow-step ${done ? "done" : ""}`} onClick={() => setScreen(String(target))}><span className="workflow-number">{done ? <Check size={14}/> : n}</span><span className="workflow-label">{label}</span><span className={`workflow-mark ${done ? "" : "missing"}`}>{done ? t("Started", "បានចាប់ផ្តើម") : t("Not started", "មិនទាន់ចាប់ផ្តើម")}</span></button>)}</div>
          <div className="overview-columns"><section className="panel course-panel"><div className="panel-head"><div><h3>{t("Course workspaces", "Workspace វគ្គសិក្សា")}</h3><p>{t("Each subject stays in its own record set.", "ទិន្នន័យមុខវិជ្ជានីមួយៗនៅដាច់ដោយឡែក។")}</p></div><button className="text-button" onClick={() => setScreen("courses")}>{t("View all", "មើលទាំងអស់")}</button></div>{data.courses.length ? data.courses.slice(0,4).map(c => <CourseRow key={c.id} course={c} lang={lang} onOpen={() => startEdit(c)}/>) : <EmptyState icon={<FolderKanban/>} title={t("Your course workspaces will appear here", "Workspace វគ្គសិក្សានឹងបង្ហាញនៅទីនេះ")} text={t("Select a subject from your project and book catalog to start a draft.", "ជ្រើសរើសមុខវិជ្ជាពីបញ្ជីគម្រោង និងសៀវភៅ ដើម្បីចាប់ផ្តើមសេចក្តីព្រាង។")} action={can("courses.create")?t("Create first course", "បង្កើតវគ្គដំបូង"):undefined} onClick={can("courses.create")?openCourseForm:undefined}/>}</section>
            <section className="panel missing-panel"><div className="panel-head"><div><h3>{t("Missing information", "ព័ត៌មានមិនទាន់មាន")}</h3><p>{t("Shown as missing; never guessed.", "បង្ហាញថាខ្វះ ដោយមិនស្មានបំពេញ។")}</p></div><span className="missing-count">{missing.length}</span></div>{missing.length ? <div className="missing-list">{missing.slice(0,6).map((m,i)=><div key={i} className="missing-row"><CircleAlert size={15}/><span>{m}</span></div>)}{missing.length>6&&<span className="more-missing">+{missing.length-6} {t("more items", "ចំណុចទៀត")}</span>}</div> : <div className="all-good"><CheckCheck size={18}/>{t("Required information is present for recorded courses.", "ព័ត៌មានចាំបាច់មានគ្រប់គ្រាន់សម្រាប់វគ្គដែលបានកត់ត្រា។")}</div>}</section></div>
          <div className="bottom-hint"><LockKeyhole size={14}/><span>{t("Shared training workspace · every staff action follows its assigned role and permissions.", "Workspace បណ្តុះបណ្តាលរួម · សកម្មភាពបុគ្គលិកត្រូវអនុវត្តតាមតួនាទី និងសិទ្ធិដែលបានកំណត់។")}</span></div>
        </>}

        {screen === "courses" && <>
          <PageTitle eyebrow={t("CURRICULUM & COURSE DESIGN", "កម្មវិធីសិក្សា និងការរៀបចំវគ្គ")} title={t("Course workspaces", "Workspace មុខវិជ្ជា")} description={t("Choose from your existing projects and books. Modules, lessons, outcomes, learners and assessments are linked to one course at a time.", "ជ្រើសរើសពីគម្រោង និងសៀវភៅដែលមាន។ ម៉ូឌុល មេរៀន លទ្ធផលសិក្សា អ្នកសិក្សា និងការវាយតម្លៃត្រូវបានភ្ជាប់តាមវគ្គនីមួយៗ។")} action={can("courses.create")&&<button className="button primary" onClick={openCourseForm}><Plus size={16}/>{t("Create course", "បង្កើតវគ្គសិក្សា")}</button>}/>
          <div className="catalog-strip"><div className="catalog-icon"><BookOpen size={19}/></div><div><strong>{t("Subject catalog", "បញ្ជីមុខវិជ្ជា")}</strong><span>{CATALOG.length} {t("available subjects from your existing learning and project list", "មុខវិជ្ជាដែលមានពីបញ្ជីសៀវភៅ និងគម្រោងសិក្សារបស់អ្នក")}</span></div><div className="catalog-tags">{CATALOG.slice(0,4).map(x=><span key={x.title}>{x.title}</span>)}<b>+{CATALOG.length-4}</b></div></div>
          <div className="table-tools"><div className="search-box"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder={t("Search courses", "ស្វែងរកវគ្គសិក្សា")}/></div><span>{data.courses.length} {t("workspaces", "Workspace")}</span></div>
          {data.courses.filter(c=>filteredSearch(c.title)).length ? <div className="course-list">{data.courses.filter(c=>filteredSearch(c.title)).map(c=><CourseCard key={c.id} course={c} data={data} lang={lang} canEdit={can("courses.edit")} onOpen={()=>startEdit(c)} onPlan={()=>requestPlanApproval(c)} onChange={()=>requestCourseUpdate(c)} onDeliver={()=>requestDelivery(c)} onDelete={()=>requestCourseDeletion(c)}/>)}</div> : <EmptyState icon={<FolderKanban/>} title={t("No course workspaces yet", "មិនទាន់មាន Workspace វគ្គសិក្សាទេ")} text={t("Create a draft from your subject catalog. The exact dates, Zoom link and learner data can be added later.", "បង្កើតសេចក្តីព្រាងពីបញ្ជីមុខវិជ្ជា។ អាចបន្ថែមថ្ងៃ តំណ Zoom និងទិន្នន័យអ្នកសិក្សានៅពេលក្រោយ។")} action={can("courses.create")?t("Create course workspace", "បង្កើត Workspace វគ្គសិក្សា"):undefined} onClick={can("courses.create")?openCourseForm:undefined}/>}
        </>}

        {screen === "course-workspace" && <>
          {activeCourse ? <>
            <PageTitle eyebrow={`${activeCourse.category} · ${activeCourse.cohort}`} title={activeCourse.title} description={activeCourse.description || t("Course workspace · data is scoped to this subject and cohort.", "Workspace វគ្គសិក្សា · ទិន្នន័យត្រូវបានកំណត់តាមមុខវិជ្ជា និងក្រុមនេះ។")} action={<div className="title-actions"><StatusPill status={activeCourse.status} lang={lang}/><button className="button secondary" onClick={()=>setScreen("courses")}>{t("All courses", "មើលវគ្គទាំងអស់")}</button></div>}/>
            <div className="course-meta-grid"><InfoTile label={t("Start date", "ថ្ងៃចាប់ផ្តើម")} value={prettyDate(activeCourse.startDate)}/><InfoTile label={t("Schedule", "កាលវិភាគ")} value={activeCourse.duration || "—"}/><InfoTile label={t("Meeting time", "ម៉ោងសិក្សា")} value={activeCourse.meetingTime || t("Not entered", "មិនទាន់បញ្ចូល")}/><InfoTile label="Zoom" value={activeCourse.zoomUrl ? <a href={activeCourse.zoomUrl} target="_blank" rel="noreferrer">{t("Open session link", "បើកតំណសិក្សា")}</a> : t("Not entered", "មិនទាន់បញ្ចូល")}/></div>
            {can("courses.edit")&&<div className="course-action-row">{activeCourse.status === "draft" && <button className="button primary" onClick={()=>requestPlanApproval(activeCourse)}><ShieldCheck size={16}/>{t("Request plan approval", "ស្នើអនុម័តផែនការ")}</button>}{activeCourse.status === "approved" && <button className="button primary" onClick={()=>requestDelivery(activeCourse)}><Video size={16}/>{t("Request delivery approval", "ស្នើអនុម័តការបង្រៀន")}</button>}<button className="button secondary" onClick={()=>requestCourseUpdate(activeCourse)}><Settings2 size={16}/>{t("Request schedule / Zoom change", "ស្នើកែប្រែកាលវិភាគ / Zoom")}</button><span className="approval-note"><LockKeyhole size={14}/>{t("Major changes need human approval", "ការផ្លាស់ប្តូរសំខាន់ត្រូវមានការអនុម័តពីមនុស្ស")}</span></div>}
            <div className="workspace-grid"><section className="panel"><div className="panel-head"><div><h3>{t("Modules & topics", "ម៉ូឌុល និងប្រធានបទ")}</h3><p>{t("Organize the course outline", "រៀបចំគ្រោងកម្មវិធីសិក្សា")}</p></div>{can("courses.edit")&&<button className="button small secondary" onClick={addModule}><Plus size={15}/>{t("Add module", "បន្ថែមម៉ូឌុល")}</button>}</div>{data.modules.filter(m=>m.courseId===activeCourse.id).length?data.modules.filter(m=>m.courseId===activeCourse.id).sort((a,b)=>Number(a.sequence||99)-Number(b.sequence||99)).map((m,i)=><div className="list-row" key={m.id}><span className="row-index">{m.sequence||i+1}</span><div className="row-body"><strong>{m.title}</strong><span>{m.topic||t("Topic details not entered", "មិនទាន់បញ្ចូលព័ត៌មានប្រធានបទ")}</span></div>{can("courses.edit")&&<button className="icon-button danger" onClick={()=>deleteRow("modules",m.id)}><X size={16}/></button>}</div>):<InlineEmpty text={t("No modules or topics entered.", "មិនទាន់បញ្ចូលម៉ូឌុល ឬប្រធានបទទេ។")}/>}</section>
              <section className="panel"><div className="panel-head"><div><h3>{t("Learning outcomes", "លទ្ធផលសិក្សា")}</h3><p>{t("Observable abilities learners should demonstrate", "សមត្ថភាពដែលអាចសង្កេតឃើញក្រោយសិក្សា")}</p></div>{can("courses.edit")&&<button className="button small secondary" onClick={addOutcome}><Plus size={15}/>{t("Add outcome", "បន្ថែមលទ្ធផល")}</button>}</div>{data.outcomes.filter(o=>o.courseId===activeCourse.id).length?data.outcomes.filter(o=>o.courseId===activeCourse.id).map((o,i)=><div className="outcome-row" key={o.id}><span>{i+1}</span><p>{o.text}</p>{can("courses.edit")&&<button className="icon-button danger" onClick={()=>deleteRow("outcomes",o.id)}><X size={15}/></button>}</div>):<InlineEmpty text={t("Learning outcomes are missing for this course.", "មិនទាន់មានលទ្ធផលសិក្សាសម្រាប់វគ្គនេះទេ។")}/>}</section></div>
            <section className="panel lesson-panel"><div className="panel-head"><div><h3>{t("Lesson plans", "ផែនការមេរៀន")}</h3><p>{t("Plan activities, dates and learning materials", "រៀបចំសកម្មភាព កាលបរិច្ឆេទ និងសម្ភារៈសិក្សា")}</p></div>{can("courses.edit")&&<button className="button small secondary" onClick={addLesson}><Plus size={15}/>{t("Add lesson plan", "បន្ថែមផែនការមេរៀន")}</button>}</div>{data.lessons.filter(l=>l.courseId===activeCourse.id).length?data.lessons.filter(l=>l.courseId===activeCourse.id).map(l=><div className="lesson-row" key={l.id}><div className="lesson-date">{l.date?prettyDate(l.date):<span className="missing-text">{t("Date TBD", "មិនទាន់កំណត់ថ្ងៃ")}</span>}</div><div className="row-body"><strong>{l.title}</strong><span>{data.modules.find(m=>m.id===l.moduleId)?.title||t("Module not selected", "មិនទាន់ជ្រើសម៉ូឌុល")} · {l.minutes?`${l.minutes} min`:t("duration missing", "មិនទាន់បញ្ចូលរយៈពេល")}</span>{l.objectives&&<p>{l.objectives}</p>}</div>{can("courses.edit")&&<button className="icon-button danger" onClick={()=>deleteRow("lessons",l.id)}><X size={16}/></button>}</div>):<InlineEmpty text={t("No lesson plans entered.", "មិនទាន់បញ្ចូលផែនការមេរៀនទេ។")}/>}</section>
            <div className="workspace-links"><button onClick={()=>setScreen("learners")}><Users size={16}/>{data.learners.filter(l=>l.courseId===activeCourse.id).length} {t("learners", "អ្នកសិក្សា")}</button><button onClick={()=>setScreen("assessment")}><Target size={16}/>{data.quizzes.filter(q=>q.courseId===activeCourse.id).length} {t("quizzes", "កម្រងសំណួរ")}</button><button onClick={()=>setScreen("reports")}><FileText size={16}/>{t("Export course report", "នាំចេញរបាយការណ៍វគ្គ")}</button></div>
          </> : <EmptyState icon={<FolderKanban/>} title={t("Choose a course workspace", "ជ្រើសរើស Workspace វគ្គសិក្សា")} text={t("Select a course from the course list to open its modules, outcomes and lesson plans.", "ជ្រើសរើសវគ្គពីបញ្ជី ដើម្បីបើកម៉ូឌុល លទ្ធផលសិក្សា និងផែនការមេរៀន។")} action={t("View course list", "មើលបញ្ជីវគ្គ")} onClick={()=>setScreen("courses")}/>}
        </>}

        {screen === "learners" && <>
          <PageTitle eyebrow={t("REGISTRATION", "ការចុះឈ្មោះ")} title={t("Learner registration", "ចុះឈ្មោះអ្នកសិក្សា")} description={t("Keep registration details in the selected course workspace. Personal details are not exposed in public pages.", "រក្សាទុកព័ត៌មានអ្នកសិក្សាក្នុង Workspace វគ្គដែលបានជ្រើស។ ព័ត៌មានផ្ទាល់ខ្លួនមិនត្រូវបានបង្ហាញជាសាធារណៈទេ។")} action={can("learners.manage")&&<button className="button primary" disabled={!data.courses.length} onClick={addLearner}><Plus size={16}/>{t("Register learner", "ចុះឈ្មោះអ្នកសិក្សា")}</button>}/>
          <FilterBar lang={lang} selected={selectedCourse} courses={data.courses} onSelect={setSelectedCourse} search={search} onSearch={setSearch} placeholder={t("Search learners", "ស្វែងរកអ្នកសិក្សា")}/>
          <TableWrap><table><thead><tr><th>{t("Learner", "អ្នកសិក្សា")}</th><th>{t("Course", "វគ្គសិក្សា")}</th><th>Email</th><th>{t("Phone", "ទូរស័ព្ទ")}</th><th>{t("Location", "ទីតាំង")}</th><th>{t("Registered", "បានចុះឈ្មោះ")}</th><th/></tr></thead><tbody>{scopedLearners().filter(l=>filteredSearch(l.name)).map(l=><tr key={l.id}><td><strong>{l.name}</strong></td><td>{getCourseName(l.courseId)}</td><td>{l.email||<MissingValue lang={lang}/>}</td><td>{l.phone||<MissingValue lang={lang}/>}</td><td>{l.location||<MissingValue lang={lang}/>}</td><td>{prettyDate(l.registeredAt)}</td><td>{can("learners.manage")&&<button className="icon-button danger" onClick={()=>deleteRow("learners",l.id)}><X size={15}/></button>}</td></tr>)}</tbody></table>{!scopedLearners().length&&<InlineEmpty text={t("No learner registrations entered for this workspace.", "មិនទាន់មានការចុះឈ្មោះអ្នកសិក្សាសម្រាប់ Workspace នេះទេ។")}/>}</TableWrap>
        </>}

        {screen === "delivery" && <>
          <PageTitle eyebrow={t("LIVE SESSIONS & COMMUNICATION", "វគ្គសិក្សាផ្ទាល់ និងទំនាក់ទំនង")} title={t("Zoom links & notices", "តំណ Zoom និងសេចក្តីជូនដំណឹង")} description={t("Store confirmed meeting links and send-ready notices. Blank dates and links remain visibly missing.", "រក្សាទុកតំណសិក្សា និងសេចក្តីជូនដំណឹង។ កាលបរិច្ឆេទ ឬតំណដែលទទេនឹងបង្ហាញថាមិនទាន់មាន។")} action={<button className="button primary" disabled={!data.courses.length} onClick={addNotice}><Plus size={16}/>{t("Add Zoom / notice", "បន្ថែម Zoom / សេចក្តីជូនដំណឹង")}</button>}/>
          <div className="notice-banner"><div className="notice-shield"><ShieldCheck size={20}/></div><div><strong>{t("Zoom links and schedule changes are approval-gated", "តំណ Zoom និងការកែប្រែកាលវិភាគត្រូវការអនុម័ត")}</strong><span>{t("Use course workspaces → Request schedule / Zoom change for major updates.", "ចូល Workspace វគ្គ → ស្នើកែប្រែកាលវិភាគ / Zoom សម្រាប់ការផ្លាស់ប្តូរសំខាន់។")}</span></div></div>
          <FilterBar lang={lang} selected={selectedCourse} courses={data.courses} onSelect={setSelectedCourse} search={search} onSearch={setSearch} placeholder={t("Search notices", "ស្វែងរកសេចក្តីជូនដំណឹង")}/>
          <div className="notice-grid">{scopedRecords(data.notices).filter(n=>filteredSearch(n.title)).map(n=><div className="notice-card" key={n.id}><div className="notice-card-top"><span className="type-tag">{n.type||t("Notice", "សេចក្តីជូនដំណឹង")}</span>{can("delivery.manage")&&<button className="icon-button danger" onClick={()=>deleteRow("notices",n.id)}><X size={15}/></button>}</div><h3>{n.title}</h3><div className="notice-meta"><span><CalendarDays size={14}/>{n.date?prettyDate(n.date):<MissingValue lang={lang}/>}</span><span><FolderKanban size={14}/>{getCourseName(n.courseId)}</span></div><p>{n.message||t("Details not entered.", "មិនទាន់បញ្ចូលព័ត៌មានលម្អិតទេ។")}</p>{n.zoomUrl?<a className="zoom-link" href={n.zoomUrl} target="_blank" rel="noreferrer"><Link2 size={15}/>{t("Open Zoom link", "បើកតំណ Zoom")}</a>:<span className="missing-text"><Link2 size={15}/>{t("Zoom link not entered", "មិនទាន់បញ្ចូលតំណ Zoom")}</span>}</div>)}</div>
          {!scopedRecords(data.notices).length&&<EmptyState icon={<Video/>} title={t("No Zoom sessions or notices entered", "មិនទាន់បញ្ចូលវគ្គ Zoom ឬសេចក្តីជូនដំណឹងទេ")} text={t("Add a confirmed session or publish a course notice when ready.", "បន្ថែមវគ្គសិក្សាដែលបានបញ្ជាក់ ឬចេញសេចក្តីជូនដំណឹងនៅពេលរួចរាល់។")} action={can("delivery.manage")?t("Create notice", "បង្កើតសេចក្តីជូនដំណឹង"):undefined} onClick={can("delivery.manage")?addNotice:undefined}/>}</>
        }

        {screen === "attendance" && <>
          <PageTitle eyebrow={t("SESSION PARTICIPATION", "ការចូលរួមវគ្គសិក្សា")} title={t("Attendance", "វត្តមាន")} description={t("Record attendance per learner and date. Rates are calculated only from records entered here.", "កត់ត្រាវត្តមានតាមអ្នកសិក្សា និងកាលបរិច្ឆេទ។ ភាគរយគណនាពីកំណត់ត្រាដែលបានបញ្ចូលប៉ុណ្ណោះ។")} action={can("attendance.record")&&<button className="button primary" disabled={!data.learners.length} onClick={addAttendance}><Plus size={16}/>{t("Record attendance", "កត់ត្រាវត្តមាន")}</button>}/>
          <div className="stat-strip"><span><strong>{scopedRecords(data.attendance).length}</strong>{t("attendance records", "កំណត់ត្រាវត្តមាន")}</span><span><strong>{attendanceRate() === null ? "—" : `${attendanceRate()}%`}</strong>{t("present / late", "មានវត្តមាន / យឺត")}</span><span><strong>{new Set(scopedRecords(data.attendance).map(a=>a.date)).size}</strong>{t("sessions recorded", "វគ្គបានកត់ត្រា")}</span></div>
          <FilterBar lang={lang} selected={selectedCourse} courses={data.courses} onSelect={setSelectedCourse} search={search} onSearch={setSearch} placeholder={t("Search learner", "ស្វែងរកអ្នកសិក្សា")}/>
          <TableWrap><table><thead><tr><th>{t("Date", "កាលបរិច្ឆេទ")}</th><th>{t("Learner", "អ្នកសិក្សា")}</th><th>{t("Course", "វគ្គ")}</th><th>{t("Status", "ស្ថានភាព")}</th><th>{t("Minutes", "នាទី")}</th><th>{t("Note", "កំណត់សម្គាល់")}</th><th/></tr></thead><tbody>{scopedRecords(data.attendance).filter(a=>filteredSearch(getLearnerName(a.learnerId))).map(a=><tr key={a.id}><td>{prettyDate(a.date)}</td><td><strong>{getLearnerName(a.learnerId)}</strong></td><td>{getCourseName(a.courseId)}</td><td><StatusPill status={a.status} lang={lang}/></td><td>{a.minutes||<MissingValue lang={lang}/>}</td><td>{a.note||"—"}</td><td>{can("attendance.manage")&&<button className="icon-button danger" onClick={()=>deleteRow("attendance",a.id)}><X size={15}/></button>}</td></tr>)}</tbody></table>{!scopedRecords(data.attendance).length&&<InlineEmpty text={t("No attendance records yet.", "មិនទាន់មានកំណត់ត្រាវត្តមានទេ។")}/>}</TableWrap>
        </>}

        {screen === "assignments" && <>
          <PageTitle eyebrow={t("LEARNING TASKS", "កិច្ចការសិក្សា")} title={t("Assignments", "កិច្ចការសិក្សា")} description={t("Define a task, track each learner’s submission, and save feedback for follow-up.", "កំណត់កិច្ចការ តាមដានការប្រគល់របស់អ្នកសិក្សា និងរក្សាទុកមតិកែលម្អសម្រាប់ការតាមដាន។")} action={<div className="title-actions">{can("assignments.manage")&&<><button className="button secondary" disabled={!data.assignments.length} onClick={addSubmission}><CheckCheck size={15}/>{t("Record submission", "កត់ត្រាការប្រគល់")}</button><button className="button primary" disabled={!data.courses.length} onClick={addAssignment}><Plus size={16}/>{t("Create assignment", "បង្កើតកិច្ចការ")}</button></>}</div>}/>
          <FilterBar lang={lang} selected={selectedCourse} courses={data.courses} onSelect={setSelectedCourse} search={search} onSearch={setSearch} placeholder={t("Search assignments", "ស្វែងរកកិច្ចការ")}/>
          <div className="assign-grid">{scopedRecords(data.assignments).filter(a=>filteredSearch(a.title)).map(a=><div className="assignment-card" key={a.id}><div className="assignment-icon"><ClipboardList size={19}/></div><div className="assignment-content"><div className="assignment-overline">{getCourseName(a.courseId)}</div><h3>{a.title}</h3><p>{a.instructions||t("Instructions not entered.", "មិនទាន់បញ្ចូលសេចក្តីណែនាំទេ។")}</p><div className="assignment-footer"><span><AlarmClock size={14}/>{a.dueDate?prettyDate(a.dueDate):<MissingValue lang={lang}/>}</span><span>{data.submissions.filter(s=>s.assignmentId===a.id).length}/{data.learners.filter(l=>l.courseId===a.courseId).length} {t("submitted", "បានប្រគល់")}</span></div></div>{can("assignments.manage")&&<button className="icon-button danger" onClick={()=>deleteRow("assignments",a.id)}><X size={15}/></button>}</div>)}</div>
          {scopedRecords(data.assignments).length===0&&<EmptyState icon={<ClipboardList/>} title={t("No assignments entered", "មិនទាន់មានកិច្ចការទេ")} text={t("Create assignments and track reviewed, submitted and revision-needed work.", "បង្កើតកិច្ចការ និងតាមដានស្ថានភាពបានប្រគល់ បានពិនិត្យ ឬត្រូវកែសម្រួល។")} action={can("assignments.manage")?t("Create assignment", "បង្កើតកិច្ចការ"):undefined} onClick={can("assignments.manage")?addAssignment:undefined}/>}
          {scopedRecords(data.submissions).length>0&&<section className="panel submit-panel"><div className="panel-head"><div><h3>{t("Submission tracking", "តាមដានការប្រគល់កិច្ចការ")}</h3><p>{t("Per-learner progress and feedback", "វឌ្ឍនភាព និងមតិកែលម្អតាមអ្នកសិក្សា")}</p></div></div>{scopedRecords(data.submissions).map(s=><div className="list-row" key={s.id}><div className="row-body"><strong>{getLearnerName(s.learnerId)} · {data.assignments.find(a=>a.id===s.assignmentId)?.title||"—"}</strong><span>{s.feedback||t("Feedback not entered", "មិនទាន់បញ្ចូលមតិកែលម្អ")}</span></div><StatusPill status={s.status} lang={lang}/>{can("assignments.manage")&&<button className="icon-button danger" onClick={()=>deleteRow("submissions",s.id)}><X size={15}/></button>}</div>)}</section>}
        </>}

        {screen === "practice" && <>
          <PageTitle eyebrow={t("HANDS-ON LEARNING", "ការសិក្សាអនុវត្តផ្ទាល់")} title={t("Practice Room", "បន្ទប់អនុវត្ត")} description={t("A dedicated space for applied AI tasks, prompts, deliverables and reflection notes, separated by course.", "កន្លែងដាច់ដោយឡែកសម្រាប់កិច្ចការអនុវត្ត AI, Prompt, លទ្ធផលប្រគល់ និងការឆ្លុះបញ្ចាំង តាមវគ្គនីមួយៗ។")} action={can("practice.manage")&&<button className="button primary" disabled={!data.courses.length} onClick={addPractice}><Plus size={16}/>{t("Add practice", "បន្ថែមការអនុវត្ត")}</button>}/>
          <div className="practice-banner"><div><Sparkles size={19}/></div><span><strong>{t("Practice-first learning", "រៀនដោយអនុវត្តជាមុន")}</strong>{t("Add a real task and evidence. No AI scoring or learner performance is inferred.", "បន្ថែមកិច្ចការពិត និងភស្តុតាង។ មិនសន្និដ្ឋានពិន្ទុ AI ឬលទ្ធផលអ្នកសិក្សាដោយស្វ័យប្រវត្តិទេ។")}</span></div>
          <FilterBar lang={lang} selected={selectedCourse} courses={data.courses} onSelect={setSelectedCourse} search={search} onSearch={setSearch} placeholder={t("Search activities", "ស្វែងរកសកម្មភាព")}/>
          <div className="practice-grid">{scopedRecords(data.practices).filter(p=>filteredSearch(p.title)).map((p,i)=><article className="practice-card" key={p.id}><div className="practice-card-head"><span className="practice-index">{String(i+1).padStart(2,"0")}</span>{can("practice.manage")&&<button className="icon-button danger" onClick={()=>deleteRow("practices",p.id)}><X size={15}/></button>}</div><div className="practice-course">{getCourseName(p.courseId)}</div><h3>{p.title}</h3><div className="practice-part"><label>{t("SCENARIO / PROMPT", "សេណារីយ៉ូ / PROMPT")}</label><p>{p.brief||<MissingValue lang={lang}/>}</p></div><div className="practice-part"><label>{t("EXPECTED DELIVERABLE", "លទ្ធផលរំពឹងទុក")}</label><p>{p.deliverable||<MissingValue lang={lang}/>}</p></div><div className="practice-foot"><span>{t("Proficiency", "កម្រិតសមត្ថភាព")}</span><strong>{p.score ? `${p.score}/10` : "— / 10"}</strong></div></article>)}</div>
          {!scopedRecords(data.practices).length&&<EmptyState icon={<Zap/>} title={t("Practice activities go here", "សកម្មភាពអនុវត្តនឹងបង្ហាញនៅទីនេះ")} text={t("Add applied exercises, prompts, expected deliverables and later record observed results.", "បន្ថែមលំហាត់អនុវត្ត Prompt លទ្ធផលរំពឹងទុក ហើយបញ្ចូលលទ្ធផលដែលបានសង្កេតនៅពេលក្រោយ។")} action={can("practice.manage")?t("Create practice activity", "បង្កើតសកម្មភាពអនុវត្ត"):undefined} onClick={can("practice.manage")?addPractice:undefined}/>}
        </>}

        {screen === "assessment" && <>
          <PageTitle eyebrow={t("ASSESSMENT & MASTERY", "ការវាយតម្លៃ និងសមត្ថភាព")} title={t("Quizzes & proficiency scoring", "កម្រងសំណួរ និងការវាយតម្លៃសមត្ថភាព")} description={t("Create quizzes and record evidence-based proficiency on a 1–10 scale. Each learner result remains tied to its course.", "បង្កើតកម្រងសំណួរ និងកត់ត្រាសមត្ថភាពដោយផ្អែកលើភស្តុតាង មាត្រដ្ឋាន ១–១០។ លទ្ធផលនីមួយៗភ្ជាប់តាមវគ្គ។")} action={can("assessment.manage")&&<div className="title-actions"><button className="button secondary" disabled={!data.quizzes.length||!data.learners.length} onClick={addScore}><Target size={15}/>{t("Record result", "កត់ត្រាលទ្ធផល")}</button><button className="button primary" disabled={!data.courses.length} onClick={addQuiz}><Plus size={16}/>{t("Create quiz", "បង្កើតកម្រងសំណួរ")}</button></div>}/>
          <div className="scale-card"><div className="scale-title"><Target size={17}/><strong>{t("Proficiency scale", "មាត្រដ្ឋានសមត្ថភាព")}</strong></div><div className="scale-line"><span>1</span><div className="scale-gradient"/><span>10</span></div><div className="scale-captions"><span>{t("Beginning", "ចាប់ផ្តើម")}</span><span>{t("Demonstrates proficiency", "បង្ហាញសមត្ថភាពបាន")}</span></div><p>{t("Define course-specific rubrics before scoring. The scale does not assume a pass threshold.", "កំណត់ Rubric តាមវគ្គមុនដាក់ពិន្ទុ។ មាត្រដ្ឋាននេះមិនកំណត់ពិន្ទុជាប់ជាមុនទេ។")}</p></div>
          <FilterBar lang={lang} selected={selectedCourse} courses={data.courses} onSelect={setSelectedCourse} search={search} onSearch={setSearch} placeholder={t("Search quizzes", "ស្វែងរកកម្រងសំណួរ")}/>
          <div className="quiz-list">{scopedRecords(data.quizzes).filter(q=>filteredSearch(q.title)).map(q=><div className="quiz-row" key={q.id}><div className="quiz-icon"><ListChecks size={18}/></div><div className="row-body"><strong>{q.title}</strong><span>{getCourseName(q.courseId)} · {q.module||t("Topic not entered", "មិនទាន់បញ្ចូលប្រធានបទ")} · {t("max", "អតិបរមា")} {q.maxScore||"—"}{q.passMark?` · ${t("pass", "ជាប់")} ${q.passMark}`:""}</span></div><span className="quiz-count">{data.scores.filter(s=>s.quizId===q.id).length} {t("results", "លទ្ធផល")}</span>{can("assessment.manage")&&<button className="icon-button danger" onClick={()=>deleteRow("quizzes",q.id)}><X size={15}/></button>}</div>)}</div>
          {scopedRecords(data.quizzes).length===0&&<EmptyState icon={<ListChecks/>} title={t("No quizzes created", "មិនទាន់បង្កើតកម្រងសំណួរទេ")} text={t("Define an assessment and optionally set a course-specific passing score.", "កំណត់ការវាយតម្លៃ និងអាចបន្ថែមពិន្ទុជាប់តាមវគ្គ។")} action={can("assessment.manage")?t("Create quiz", "បង្កើតកម្រងសំណួរ"):undefined} onClick={can("assessment.manage")?addQuiz:undefined}/>}
          <section className="panel score-panel"><div className="panel-head"><div><h3>{t("Recorded results", "លទ្ធផលដែលបានកត់ត្រា")}</h3><p>{t("Actual entered observations; no inferred scores", "លទ្ធផលដែលបានបញ្ចូលពិតប្រាកដ មិនសន្និដ្ឋានពិន្ទុ")}</p></div></div><TableWrap><table><thead><tr><th>{t("Date", "កាលបរិច្ឆេទ")}</th><th>{t("Learner", "អ្នកសិក្សា")}</th><th>{t("Quiz", "កម្រងសំណួរ")}</th><th>{t("Score", "ពិន្ទុ")}</th><th>{t("Proficiency", "សមត្ថភាព")}</th><th>{t("Feedback / evidence", "មតិកែលម្អ / ភស្តុតាង")}</th><th/></tr></thead><tbody>{scopedRecords(data.scores).filter(s=>filteredSearch(getLearnerName(s.learnerId))).map(s=><tr key={s.id}><td>{prettyDate(s.date)}</td><td><strong>{getLearnerName(s.learnerId)}</strong></td><td>{data.quizzes.find(q=>q.id===s.quizId)?.title||"—"}</td><td>{s.score||"—"}</td><td><span className="score-badge">{s.proficiency}/10</span></td><td>{s.feedback||<MissingValue lang={lang}/>}</td><td>{can("assessment.manage")&&<button className="icon-button danger" onClick={()=>deleteRow("scores",s.id)}><X size={15}/></button>}</td></tr>)}</tbody></table>{!scopedRecords(data.scores).length&&<InlineEmpty text={t("No quiz results entered yet.", "មិនទាន់មានលទ្ធផលកម្រងសំណួរទេ។")}/>}</TableWrap></section>
        </>}

        {screen === "progress" && <>
          <PageTitle eyebrow={t("LEARNING ANALYTICS", "ទិន្នន័យវឌ្ឍនភាពសិក្សា")} title={t("Progress dashboard", "ផ្ទាំងតាមដានវឌ្ឍនភាព")} description={t("Compare attendance, reviewed assignments and observed proficiency. Empty cells mean the data has not been entered.", "ប្រៀបធៀបវត្តមាន កិច្ចការបានពិនិត្យ និងសមត្ថភាពដែលបានសង្កេត។ ប្រអប់ទទេមានន័យថាមិនទាន់បញ្ចូលទិន្នន័យ។")} action={can("reports.view")&&<button className="button secondary" onClick={()=>setScreen("reports")}><ArrowDownToLine size={16}/>{t("Export report", "នាំចេញរបាយការណ៍")}</button>}/>
          <FilterBar lang={lang} selected={selectedCourse} courses={data.courses} onSelect={setSelectedCourse} search={search} onSearch={setSearch} placeholder={t("Search learner", "ស្វែងរកអ្នកសិក្សា")}/>
          <div className="progress-summary"><div><span>{t("LEARNERS", "អ្នកសិក្សា")}</span><strong>{scopedLearners().length}</strong></div><div><span>{t("COURSES", "វគ្គសិក្សា")}</span><strong>{courses.length}</strong></div><div><span>{t("ASSESSMENTS", "ការវាយតម្លៃ")}</span><strong>{scopedRecords(data.scores).length}</strong></div><div><span>{t("MEAN PROFICIENCY", "មធ្យមសមត្ថភាព")}</span><strong>{(()=>{const s=scopedRecords(data.scores).map(x=>Number(x.proficiency)).filter(x=>x>=1&&x<=10);return s.length?(s.reduce((a,b)=>a+b,0)/s.length).toFixed(1):"—"})()}<small>/10</small></strong></div></div>
          <TableWrap><table className="progress-table"><thead><tr><th>{t("Learner", "អ្នកសិក្សា")}</th><th>{t("Course", "វគ្គ")}</th><th>{t("Attendance", "វត្តមាន")}</th><th>{t("Assignments reviewed", "កិច្ចការបានពិនិត្យ")}</th><th>{t("Proficiency", "សមត្ថភាព")}</th><th>{t("Evidence records", "កំណត់ត្រាភស្តុតាង")}</th></tr></thead><tbody>{scopedLearners().filter(l=>filteredSearch(l.name)).map(l=>{const p=learnerProgress(l); const nums=data.scores.filter(s=>s.learnerId===l.id).length; return <tr key={l.id}><td><strong>{l.name}</strong><span className="cell-sub">{l.email||t("Email not provided", "មិនទាន់មានអ៊ីមែល")}</span></td><td>{getCourseName(l.courseId)}</td><td>{p.attendance===null?<MissingValue lang={lang}/>:<ProgressValue value={p.attendance} suffix="%"/>}</td><td>{p.assignments===null?<MissingValue lang={lang}/>:<ProgressValue value={p.assignments} suffix="%"/>}</td><td>{p.proficiency==="—"?<MissingValue lang={lang}/>:<span className="score-badge">{p.proficiency}/10</span>}</td><td>{nums} {t("observations", "ការសង្កេត")}</td></tr>})}</tbody></table>{!scopedLearners().length&&<InlineEmpty text={t("No learner data is available. Register learners to activate individual progress tracking.", "មិនទាន់មានទិន្នន័យអ្នកសិក្សាទេ។ សូមចុះឈ្មោះអ្នកសិក្សា ដើម្បីចាប់ផ្តើមតាមដានជាបុគ្គល។")}/>}</TableWrap>
        </>}

        {screen === "certificates" && <>
          <PageTitle eyebrow={t("RECOGNITION", "ការទទួលស្គាល់") } title={t("Certificates", "វិញ្ញាបនបត្រ")} description={t("Track certificate issues after human review. Eligibility rules are not assumed; define and approve them for each course.", "តាមដានការចេញវិញ្ញាបនបត្រក្រោយការត្រួតពិនិត្យពីមនុស្ស។ មិនសន្មតលក្ខខណ្ឌទេ សូមកំណត់ និងអនុម័តតាមវគ្គ។")} action={can("approvals.manage")&&<button className="button primary" disabled={!data.learners.length} onClick={requestCertificate}><Plus size={16}/>{t("Request certificate", "ស្នើវិញ្ញាបនបត្រ")}</button>}/>
          <div className="notice-banner certificate-note"><div className="notice-shield"><Award size={20}/></div><div><strong>{t("Certificate criteria are not configured", "មិនទាន់កំណត់លក្ខខណ្ឌវិញ្ញាបនបត្រ")}</strong><span>{t("Attendance or score thresholds must not be guessed. Every issue request goes to the approval queue.", "មិនត្រូវស្មានកម្រិតវត្តមាន ឬពិន្ទុទេ។ រាល់សំណើចេញត្រូវឆ្លងកាត់ការអនុម័ត។")}</span></div></div>
          <div className="certificate-grid">{scopedRecords(data.certificates).map(c=><div className="certificate-card" key={c.id}><div className="cert-watermark"><Award size={38}/></div><span className="cert-label">AI TRAINING 2027</span><h3>{getLearnerName(c.learnerId)}</h3><p>{getCourseName(c.courseId)}</p><div className="cert-footer"><span>{prettyDate(c.issueDate)}</span><code>{c.reference}</code>{can("approvals.manage")&&<button className="icon-button danger" onClick={()=>deleteRow("certificates",c.id)}><X size={15}/></button>}</div></div>)}</div>
          {scopedRecords(data.certificates).length===0&&<EmptyState icon={<Award/>} title={t("No certificates issued", "មិនទាន់ចេញវិញ្ញាបនបត្រទេ")} text={t("Request an issue and include the evidence a human reviewer should consider.", "ស្នើចេញ និងបញ្ចូលភស្តុតាងឱ្យអ្នកត្រួតពិនិត្យពិចារណា។")} action={can("approvals.manage")?t("Request certificate", "ស្នើវិញ្ញាបនបត្រ"):undefined} onClick={can("approvals.manage")?requestCertificate:undefined}/>}
        </>}

        {screen === "reviews" && <>
          <PageTitle eyebrow={t("REFLECT · REVIEW · IMPROVE", "ឆ្លុះបញ្ចាំង · ពិនិត្យ · កែលម្អ")} title={t("Weekly review", "ការពិនិត្យប្រចាំសប្តាហ៍")} description={t("Capture what happened, identify barriers and assign specific follow-up actions. Blank information stays blank.", "កត់ត្រាអ្វីដែលបានកើតឡើង កំណត់បញ្ហារាំងស្ទះ និងចាត់តាំងសកម្មភាពតាមដានច្បាស់លាស់។ ព័ត៌មានទទេនៅតែទទេ។")} action={<button className="button primary" disabled={!data.courses.length} onClick={addReview}><Plus size={16}/>{t("Add weekly review", "បន្ថែមការពិនិត្យ")}</button>}/>
          <div className="review-guide"><div className="review-guide-icon"><MessageSquareText size={20}/></div><div><strong>{t("A useful review answers four questions", "ការពិនិត្យល្អឆ្លើយសំណួរ ៤ ចំណុច")}</strong><span>{t("What worked? What was missing? What will change next week? Who owns the action and by when?", "អ្វីដំណើរការល្អ? អ្វីខ្វះ? សប្តាហ៍ក្រោយនឹងកែអ្វី? អ្នកណាទទួលខុសត្រូវ និងដល់ថ្ងៃណា?")}</span></div></div>
          <FilterBar lang={lang} selected={selectedCourse} courses={data.courses} onSelect={setSelectedCourse} search={search} onSearch={setSearch} placeholder={t("Search review notes", "ស្វែងរកកំណត់ត្រាពិនិត្យ")}/>
          <div className="review-list">{scopedRecords(data.reviews).filter(r=>filteredSearch(getCourseName(r.courseId))).map(r=><article className="review-card" key={r.id}><div className="review-date"><CalendarDays size={16}/><strong>{r.week?prettyDate(r.week):<MissingValue lang={lang}/>}</strong><span>{getCourseName(r.courseId)}</span><button className="icon-button danger" onClick={()=>deleteRow("reviews",r.id)}><X size={15}/></button></div><div className="review-columns"><ReviewField label={t("WHAT WORKED", "អ្វីដែលដំណើរការល្អ")} text={r.wins}/><ReviewField label={t("BARRIERS / MISSING DATA", "បញ្ហារាំងស្ទះ / ទិន្នន័យខ្វះ")} text={r.barriers}/><ReviewField label={t("IMPROVEMENT ACTIONS", "សកម្មភាពកែលម្អ")} text={r.actions}/></div><div className="review-action"><span>{t("Action owner", "អ្នកទទួលខុសត្រូវ")}: {r.owner||<MissingValue lang={lang}/>}</span><span>{t("Due", "កំណត់ថ្ងៃ")}: {r.dueDate?prettyDate(r.dueDate):<MissingValue lang={lang}/>}</span></div></article>)}</div>
          {!scopedRecords(data.reviews).length&&<EmptyState icon={<CalendarDays/>} title={t("No weekly reviews saved", "មិនទាន់រក្សាទុកការពិនិត្យប្រចាំសប្តាហ៍ទេ")} text={t("Use a weekly review to turn attendance, assessment and learner feedback into clear improvement actions.", "ប្រើការពិនិត្យប្រចាំសប្តាហ៍ ដើម្បីបម្លែងវត្តមាន ការវាយតម្លៃ និងមតិអ្នកសិក្សាទៅជាសកម្មភាពកែលម្អ។")} action={t("Start weekly review", "ចាប់ផ្តើមពិនិត្យប្រចាំសប្តាហ៍")} onClick={addReview}/>}
        </>}

        {screen === "reports" && <>
          <PageTitle eyebrow={t("DATA EXPORT", "ការនាំចេញទិន្នន័យ")} title={t("Reports & exports", "របាយការណ៍ និងការនាំចេញ")} description={t("Download workbook-ready CSV tables, a Markdown summary, a Word-friendly report, or a full JSON backup.", "ទាញយកតារាង CSV សម្រាប់ Excel របាយការណ៍ Markdown ឯកសារងាយបើកជាមួយ Word ឬឯកសារបម្រុង JSON ពេញលេញ។")} action={<button className="button secondary" onClick={exportBackup}><ArrowDownToLine size={16}/>{t("Backup all data", "បម្រុងទុកទិន្នន័យទាំងអស់")}</button>}/>
          <div className="report-snapshot"><div><span>{t("COURSES", "វគ្គសិក្សា")}</span><strong>{data.courses.length}</strong></div><div><span>{t("LEARNERS", "អ្នកសិក្សា")}</span><strong>{data.learners.length}</strong></div><div><span>{t("ATTENDANCE ROWS", "ជួរវត្តមាន")}</span><strong>{data.attendance.length}</strong></div><div><span>{t("ASSESSMENT ROWS", "ជួរវាយតម្លៃ")}</span><strong>{data.scores.length}</strong></div></div>
          <div className="export-grid">{Object.entries({courses:t("Course workspaces", "Workspace វគ្គសិក្សា"),learners:t("Learner registrations", "ការចុះឈ្មោះអ្នកសិក្សា"),attendance:t("Attendance", "វត្តមាន"),scores:t("Quiz results & proficiency", "លទ្ធផលកម្រងសំណួរ និងសមត្ថភាព"),assignments:t("Assignments", "កិច្ចការ"),notices:t("Zoom & notices", "Zoom និងសេចក្តីជូនដំណឹង"),reviews:t("Weekly reviews", "ការពិនិត្យប្រចាំសប្តាហ៍")}).map(([key,label])=><button className="export-card" key={key} onClick={()=>download(`AI_Training_2027_${key}.csv`,csvFor(csvMap[key]()),"text/csv;charset=utf-8")}><div className="export-icon"><FileSpreadsheet size={19}/></div><div><strong>{label}</strong><span>{csvMap[key]().length} {t("rows · CSV (Excel-ready)", "ជួរ · CSV (អាចបើកក្នុង Excel)")}</span></div><ArrowDownToLine size={17}/></button>)}</div>
          <div className="report-actions"><button className="report-action-card" onClick={exportMarkdown}><div className="report-action-icon md">M↓</div><div><strong>{t("Download Markdown summary", "ទាញយកសេចក្តីសង្ខេប Markdown")}</strong><span>{t("Program status, missing information, course list and review notes.", "ស្ថានភាពកម្មវិធី ព័ត៌មានខ្វះ បញ្ជីវគ្គ និងកំណត់ត្រាពិនិត្យ។")}</span></div><ArrowDownToLine size={18}/></button><button className="report-action-card" onClick={exportDocxReady}><div className="report-action-icon word">W</div><div><strong>{t("Download DOCX-ready report content", "ទាញយកខ្លឹមសាររបាយការណ៍សម្រាប់ Word")}</strong><span>{t("Clean HTML opens in Word; review and save as .docx.", "HTML ស្អាតអាចបើកក្នុង Word រួចពិនិត្យ និងរក្សាទុកជា .docx។")}</span></div><ArrowDownToLine size={18}/></button><button className="report-action-card" disabled={!isAdmin} onClick={()=>fileRef.current?.click()}><div className="report-action-icon json">{`{ }`}</div><div><strong>{t("Restore JSON backup", "ស្តារពីឯកសារបម្រុង JSON")}</strong><span>{t("Replace this account’s workspace with an exported backup.", "ជំនួស Workspace គណនីនេះដោយឯកសារបម្រុងដែលបាននាំចេញ។")}</span></div><ArrowDownToLine size={18}/><input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={e=>importBackup(e.target.files?.[0])}/></button></div>
          <div className="privacy-note"><LockKeyhole size={15}/><span>{t("Exports include learner contact details. Store and share them with care. Exports reflect the shared training workspace.", "ឯកសារនាំចេញមានព័ត៌មានទំនាក់ទំនងអ្នកសិក្សា។ សូមរក្សាទុក និងចែករំលែកដោយប្រុងប្រយ័ត្ន។ ឯកសារបង្ហាញទិន្នន័យ Workspace បណ្តុះបណ្តាលរួម។")}</span></div>
        </>}

        {screen === "approvals" && <>
          <PageTitle eyebrow={t("HUMAN-IN-THE-LOOP", "ការសម្រេចចិត្តដោយមនុស្ស") } title={t("Approval queue", "បញ្ជីសំណើអនុម័ត")} description={t("Review major course changes before they take effect. Approval decisions are saved with the request record.", "ពិនិត្យការផ្លាស់ប្តូរសំខាន់លើវគ្គមុនឱ្យមានប្រសិទ្ធភាព។ ការសម្រេចអនុម័តត្រូវបានរក្សាទុកជាមួយសំណើ។")} action={<span className="queue-counter"><ShieldCheck size={16}/>{pendingCount} {t("pending", "កំពុងរង់ចាំ")}</span>}/>
          <div className="approval-banner"><LockKeyhole size={18}/><p>{t("Only accounts with approval permission can decide major requests. No automatic approval or guessed eligibility is used.", "មានតែគណនីដែលមានសិទ្ធិអនុម័តប៉ុណ្ណោះអាចសម្រេចសំណើសំខាន់។ មិនមានការអនុម័តស្វ័យប្រវត្តិ ឬការសន្មតលក្ខខណ្ឌទេ។")}</p></div>
          <div className="approval-list">{data.approvals.map(a=><div className={`approval-card ${a.decision}`} key={a.id}><div className="approval-symbol">{a.decision==="pending"?<ShieldCheck size={20}/>:a.decision==="approved"?<Check size={20}/>:<X size={20}/>}</div><div className="approval-main"><div className="approval-meta"><span>{getCourseName(a.courseId)}</span><span>{new Date(a.requestedAt).toLocaleString()}</span></div><h3>{a.title}</h3><p>{a.detail||t("No additional detail provided.", "មិនទាន់ផ្តល់ព័ត៌មានបន្ថែមទេ។")}</p>{a.decision==="pending"&&<div className="approval-controls"><button className="button approve" onClick={()=>approve(a,"approved")}><Check size={15}/>{t("Approve", "អនុម័ត")}</button><button className="button reject" onClick={()=>approve(a,"rejected")}><X size={15}/>{t("Reject", "បដិសេធ")}</button></div>}{a.decision!=="pending"&&<StatusPill status={a.decision} lang={lang}/>}</div></div>)}</div>
          {!data.approvals.length&&<EmptyState icon={<ShieldCheck/>} title={t("No approval requests", "មិនមានសំណើអនុម័តទេ")} text={t("Course plan approval, schedule or Zoom changes, delivery start and certificate issues appear here.", "ការអនុម័តផែនការ កែប្រែកាលវិភាគ ឬ Zoom ចាប់ផ្តើមបង្រៀន និងចេញវិញ្ញាបនបត្រនឹងបង្ហាញនៅទីនេះ។")} action={t("Review course plans", "ពិនិត្យផែនការវគ្គ")} onClick={()=>setScreen("courses")}/>}
        </>}

        {screen === "admin" && isAdmin && <>
          <PageTitle eyebrow={t("ADMINISTRATION & ACCESS CONTROL", "ការគ្រប់គ្រង និងសិទ្ធិចូលប្រើ")} title={t("Admin dashboard", "ផ្ទាំងគ្រប់គ្រង Admin")} description={t("Assign each staff member a role and exact permissions for the shared AI Training 2027 workspace.", "កំណត់តួនាទី និងសិទ្ធិជាក់លាក់ឱ្យបុគ្គលិកម្នាក់ៗ សម្រាប់ Workspace កម្មវិធីបណ្តុះបណ្តាល AI ២០២៧ ដែលប្រើរួមគ្នា។")} action={<span className="admin-badge"><ShieldCheck size={15}/>{t("ADMIN", "អ្នកគ្រប់គ្រង")}</span>}/>
          <div className="admin-owner-card"><div className="admin-owner-icon"><ShieldCheck size={20}/></div><div><strong>{t("Primary administrator", "អ្នកគ្រប់គ្រងចម្បង")}</strong><span>sisovin@outlook.com</span></div><b>{t("Fixed Admin role", "តួនាទី Admin ថេរ")}</b></div>
          <div className="admin-grid">
            <section className="panel admin-form-panel">
              <div className="panel-head"><div><h3>{t("Assign a role and permissions", "កំណត់តួនាទី និងសិទ្ធិ")}</h3><p>{t("Use the staff member’s ChatGPT account email.", "ប្រើអ៊ីមែលគណនី ChatGPT របស់បុគ្គលិក។")}</p></div><UserCog size={19}/></div>
              <div className="admin-fields">
                <label className="form-field"><span>{t("ChatGPT account email", "អ៊ីមែលគណនី ChatGPT")} *</span><input type="email" value={staffEmail} onChange={e=>setStaffEmail(e.target.value)} placeholder="employee@example.com"/></label>
                <label className="form-field"><span>{t("Display name (optional)", "ឈ្មោះបង្ហាញ (ស្រេចចិត្ត)")}</span><input value={staffName} onChange={e=>setStaffName(e.target.value)} placeholder={t("Employee name", "ឈ្មោះបុគ្គលិក")}/></label>
                <label className="form-field"><span>{t("Role template", "គំរូតួនាទី")}</span><select value={staffRole} onChange={e=>changeStaffRole(e.target.value)}>{Object.keys(ROLE_DEFAULTS).map(role=><option key={role} value={role}>{role}</option>)}</select></label>
              </div>
              <div className="permission-heading"><strong>{t("Permissions", "សិទ្ធិ")}</strong><span>{t("Only selected actions are allowed.", "អនុញ្ញាតតែសកម្មភាពដែលបានជ្រើសរើស។")}</span></div>
              <div className="permission-grid">{PERMISSIONS.map(permission=><label className="permission-option" key={permission}><input type="checkbox" checked={staffPermissions.includes(permission)} onChange={e=>setStaffPermissions(current=>e.target.checked?[...current,permission]:current.filter(p=>p!==permission))}/><span>{PERMISSION_LABELS[permission]?.[lang==="kh"?1:0]||permission}</span></label>)}</div>
              <div className="admin-form-footer"><span>{t("For the employee you named earlier, the Training Coordinator template permits course creation and attendance recording.", "សម្រាប់បុគ្គលិកដែលបានកំណត់ខាងលើ គំរូ Training Coordinator អនុញ្ញាតឱ្យបង្កើតវគ្គ និងកត់ត្រាវត្តមាន។")}</span><button className="button primary" onClick={saveStaffAccess} disabled={accessSaving||!staffEmail.trim()}><Check size={15}/>{accessSaving?t("Saving…","កំពុងរក្សាទុក…"):t("Save role & permissions","រក្សាទុកតួនាទី និងសិទ្ធិ")}</button></div>
            </section>
            <section className="panel access-list-panel">
              <div className="panel-head"><div><h3>{t("Assigned accounts", "គណនីដែលបានកំណត់")}</h3><p>{t("Role records are matched by signed-in ChatGPT email.", "តួនាទីត្រូវបានផ្គូផ្គងតាមអ៊ីមែល ChatGPT ដែលបានចូល។")}</p></div><button className="icon-button" onClick={()=>void reloadAccessUsers()} aria-label={t("Refresh access list","ធ្វើបច្ចុប្បន្នភាពបញ្ជីសិទ្ធិ")}><Activity size={16}/></button></div>
              {accessLoading?<InlineEmpty text={t("Loading assigned accounts…","កំពុងផ្ទុកគណនីដែលបានកំណត់…")}/>:accessUsers.length?<div className="access-user-list">{accessUsers.map(staff=><article className="access-user-card" key={staff.email}><div className="access-user-main"><div className="access-user-avatar">{(staff.displayName||staff.email).slice(0,1).toUpperCase()}</div><div><strong>{staff.displayName||staff.email}</strong><span>{staff.email}</span><b>{staff.role}</b></div></div><div className="access-permission-summary">{staff.permissions.map(p=><span key={p}>{PERMISSION_LABELS[p]?.[lang==="kh"?1:0]||p}</span>)}</div><div className="access-user-actions"><button className="button small secondary" onClick={()=>editStaffAccess(staff)}>{t("Edit", "កែសម្រួល")}</button><button className="button small danger-outline" onClick={()=>void revokeStaffAccess(staff.email)}>{t("Revoke", "ដកសិទ្ធិ")}</button></div></article>)}</div>:<EmptyState icon={<Users/>} title={t("No staff roles assigned yet", "មិនទាន់កំណត់តួនាទីបុគ្គលិកទេ")} text={t("Add the employee’s email above, select Training Coordinator, then save to grant course creation and attendance recording.", "បញ្ចូលអ៊ីមែលបុគ្គលិកខាងលើ ជ្រើស Training Coordinator រួចចុចរក្សាទុក ដើម្បីអនុញ្ញាតបង្កើតវគ្គ និងកត់ត្រាវត្តមាន។")}/>}
            </section>
          </div>
          <div className="admin-security-note"><LockKeyhole size={16}/><span>{t("Role checks run on the server for saved records. Sites viewer access allows entry to the app; these app-level permissions control the training data actions.", "ការត្រួតពិនិត្យតួនាទីធ្វើនៅផ្នែក Server សម្រាប់កំណត់ត្រាដែលរក្សាទុក។ Sites viewer អាចចូល App បាន ហើយសិទ្ធិក្នុង App គ្រប់គ្រងសកម្មភាពទិន្នន័យវគ្គសិក្សា។")}</span></div>
        </>}
      </section>
    </main>
    {form&&<FormModal key={form.title} spec={form} onClose={()=>setForm(null)} lang={lang}/>}
  </div>;
}

function Metric({ icon, label, value, sub, tone }: { icon: React.ReactNode; label:string; value:string; sub:string; tone:string }) { return <div className="metric-card"><div className={`metric-icon ${tone}`}>{icon}</div><span className="metric-label">{label}</span><strong className="metric-value">{value}</strong><span className="metric-sub">{sub}</span></div>; }
function PageTitle({ eyebrow, title, description, action }: { eyebrow:string; title:string; description:string; action?:React.ReactNode }) { return <div className="page-title-row"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action}</div>; }
function StatusPill({ status, lang }: { status:string; lang:"en"|"kh" }) { const labels:Record<string,[string,string]>={draft:["Draft","សេចក្តីព្រាង"],pending:["Pending","រង់ចាំ"],approved:["Approved","បានអនុម័ត"],delivery:["In delivery","កំពុងបង្រៀន"],assessment:["Assessment","កំពុងវាយតម្លៃ"],review:["Review","កំពុងពិនិត្យ"],improvement:["Improvement","កំពុងកែលម្អ"],Present:["Present","មានវត្តមាន"],Late:["Late","យឺត"],Absent:["Absent","អវត្តមាន"],Excused:["Excused","មានច្បាប់"],Submitted:["Submitted","បានប្រគល់"],Reviewed:["Reviewed","បានពិនិត្យ"],"Needs revision":["Needs revision","ត្រូវកែសម្រួល"],rejected:["Rejected","បានបដិសេធ"]}; const label=labels[status]?.[lang==="kh"?1:0]||status; return <span className={`status-pill ${statusTone[status]||"neutral"}`}><i/>{label}</span>; }
function CourseRow({ course, lang, onOpen }: { course:Course; lang:"en"|"kh"; onOpen:()=>void }) { return <button className="course-row" onClick={onOpen}><div className="course-avatar"><BookOpen size={18}/></div><div className="course-row-main"><strong>{course.title}</strong><span>{course.category} · {course.cohort}</span></div><StatusPill status={course.status} lang={lang}/><span className="course-row-date">{course.startDate?prettyDate(course.startDate):lang==="kh"?"មិនទាន់កំណត់":"Date TBD"}</span></button>; }
function CourseCard({ course,data,lang,canEdit,onOpen,onPlan,onChange,onDeliver,onDelete }:{course:Course;data:AppState;lang:"en"|"kh";canEdit:boolean;onOpen:()=>void;onPlan:()=>void;onChange:()=>void;onDeliver:()=>void;onDelete:()=>void}) { const t=(en:string,kh:string)=>lang==="kh"?kh:en; return <article className="course-card"><div className="course-card-main"><div className="course-card-icon"><BookOpen size={20}/></div><div className="course-info"><div className="course-info-top"><span className="course-category">{course.category}</span><StatusPill status={course.status} lang={lang}/></div><h3>{course.title}</h3><p>{course.cohort} · {course.language}</p><div className="course-mini-stats"><span><BookOpen size={14}/>{data.modules.filter(m=>m.courseId===course.id).length} {t("modules", "ម៉ូឌុល")}</span><span><Users size={14}/>{data.learners.filter(l=>l.courseId===course.id).length} {t("learners", "អ្នកសិក្សា")}</span><span><Target size={14}/>{data.scores.filter(s=>s.courseId===course.id).length} {t("results", "លទ្ធផល")}</span></div></div>{canEdit&&<button className="icon-button danger course-delete" onClick={onDelete} title={t("Delete workspace", "លុប Workspace")}><X size={16}/></button>}</div><div className="course-card-meta"><span><CalendarDays size={14}/>{course.startDate?prettyDate(course.startDate):<MissingValue lang={lang}/>}</span><span><AlarmClock size={14}/>{course.meetingTime||<MissingValue lang={lang}/>}</span><span><Link2 size={14}/>{course.zoomUrl?t("Zoom link added", "បានបញ្ចូលតំណ Zoom"):t("Zoom link missing", "មិនទាន់មានតំណ Zoom")}</span></div><div className="course-card-footer"><button className="text-button" onClick={onOpen}>{t("Open workspace", "បើក Workspace")}</button>{canEdit&&<div className="course-approval-actions">{course.status==="draft"&&<button className="button small secondary" onClick={onPlan}><ShieldCheck size={14}/>{t("Request approval", "ស្នើអនុម័ត")}</button>}{course.status==="approved"&&<button className="button small secondary" onClick={onDeliver}><Video size={14}/>{t("Start delivery", "ចាប់ផ្តើមបង្រៀន")}</button>}<button className="button small quiet" onClick={onChange}><Settings2 size={14}/>{t("Change plan", "កែផែនការ")}</button></div>}</div></article>; }
function InfoTile({label,value}:{label:string;value:React.ReactNode}) { return <div className="info-tile"><span>{label}</span><strong>{value}</strong></div>; }
function EmptyState({icon,title,text,action,onClick}:{icon:React.ReactNode;title:string;text:string;action?:string;onClick?:()=>void}) { return <div className="empty-state"><div className="empty-icon">{icon}</div><h3>{title}</h3><p>{text}</p>{action&&onClick&&<button className="button secondary" onClick={onClick}><Plus size={15}/>{action}</button>}</div>; }
function InlineEmpty({text}:{text:string}) { return <div className="inline-empty"><CircleAlert size={15}/>{text}</div>; }
function MissingValue({lang}:{lang:"en"|"kh"}) { return <span className="missing-value">{lang==="kh"?"មិនទាន់មានទិន្នន័យ":"Not entered"}</span>; }
function ProgressValue({value,suffix}:{value:number;suffix:string}) { return <div className="progress-value"><span className="progress-track"><i style={{width:`${value}%`}}/></span><b>{value}{suffix}</b></div>; }
function TableWrap({children}:{children:React.ReactNode}) { return <div className="table-wrap">{children}</div>; }
function FilterBar({lang,selected,courses,onSelect,search,onSearch,placeholder}:{lang:"en"|"kh";selected:string;courses:Course[];onSelect:(id:string)=>void;search:string;onSearch:(v:string)=>void;placeholder:string}) { return <div className="filter-bar"><label className="select-wrap"><FolderKanban size={15}/><select value={selected} onChange={e=>onSelect(e.target.value)}><option value="all">{lang==="kh"?"វគ្គសិក្សាទាំងអស់":"All course workspaces"}</option>{courses.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select><ChevronDown size={14}/></label><label className="search-box"><Search size={15}/><input value={search} onChange={e=>onSearch(e.target.value)} placeholder={placeholder}/></label></div>; }
function ReviewField({label,text}:{label:string;text:string}) { return <div><label>{label}</label><p>{text||<span className="missing-value">Not entered</span>}</p></div>; }

function FormModal({spec,onClose,lang}:{spec:FormSpec;onClose:()=>void;lang:"en"|"kh"}) {
  const [values,setValues]=useState<Record<string,string>>(()=>Object.fromEntries(spec.fields.filter(f=>f.type==="select"&&f.options?.length).map(f=>[f.name,f.options?.[0]?.value||""]))); const [busy,setBusy]=useState(false);
  const choices=(field:Field)=>field.choices?field.choices(values):field.options||[];
  const change=(name:string,value:string)=>setValues(current=>{
    if(name!=="courseId") return {...current,[name]:value};
    const next={...current,courseId:value,learnerId:"",assignmentId:"",quizId:""};
    for(const key of ["learnerId","assignmentId","quizId"]){const field=spec.fields.find(f=>f.name===key);next[key]=field?.choices?.(next)[0]?.value||"";}
    return next;
  });
  const submit=(e:React.FormEvent)=>{e.preventDefault();setBusy(true);spec.onSubmit(values);onClose();};
  return <div className="modal-backdrop" role="presentation" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><form className="modal-card" onSubmit={submit}><div className="modal-head"><div><span className="eyebrow">{lang==="kh"?"បញ្ចូលទិន្នន័យ":"DATA ENTRY"}</span><h2>{spec.title}</h2>{spec.description&&<p>{spec.description}</p>}</div><button className="icon-button" type="button" onClick={onClose} aria-label="Close"><X size={18}/></button></div><div className="modal-fields">{spec.fields.map(field=><label className={`form-field ${field.type==="textarea"?"wide":""}`} key={field.name}><span>{field.label}{field.required&&<b> *</b>}</span>{field.type==="textarea"?<textarea required={field.required} value={values[field.name]||""} onChange={e=>change(field.name,e.target.value)} rows={3} placeholder={field.placeholder}/>:field.type==="select"?<select required={field.required} value={values[field.name]||field.options?.[0]?.value||choices(field)[0]?.value||""} onChange={e=>change(field.name,e.target.value)}><option value="">{lang==="kh"?"ជ្រើសរើស…":"Select…"}</option>{choices(field).map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>:<input required={field.required} type={field.type||"text"} min={field.type==="number"?"1":undefined} max={field.name==="proficiency"?"10":undefined} step={field.type==="number"?"any":undefined} value={values[field.name]||""} onChange={e=>change(field.name,e.target.value)} placeholder={field.placeholder}/>}</label>)}</div><div className="modal-footer"><span>{lang==="kh"?"ចំណុចដែលទទេ នឹងនៅជាទិន្នន័យខ្វះ":"Empty fields stay marked as missing"}</span><div><button type="button" className="button secondary" onClick={onClose}>{lang==="kh"?"បោះបង់":"Cancel"}</button><button type="submit" className="button primary" disabled={busy}>{spec.submit}</button></div></div></form></div>;
}
