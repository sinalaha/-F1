/**
 * E2E: login → create audit → calculator → report (PDF HTML) → AI summary
 * Usage: node scripts/e2e-flow.mjs [baseUrl]
 */
const BASE = process.argv[2] || "http://localhost:3000";
const EMAIL = "admin@audit.local";
const PASSWORD = "admin123";

const jar = new Map();

function storeCookies(res) {
  const raw = res.headers.getSetCookie?.() ?? [];
  for (const c of raw) {
    const part = c.split(";")[0];
    const eq = part.indexOf("=");
    if (eq > 0) jar.set(part.slice(0, eq), part.slice(eq + 1));
  }
}

function cookieHeader() {
  if (jar.size === 0) return "";
  return Array.from(jar.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");
}

async function fetchApp(path, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  const ch = cookieHeader();
  if (ch) headers.Cookie = ch;
  const res = await fetch(`${BASE}${path}`, { ...opts, headers, redirect: "manual" });
  storeCookies(res);
  return res;
}

async function login() {
  const csrfRes = await fetchApp("/api/auth/csrf");
  if (!csrfRes.ok) throw new Error(`csrf: ${csrfRes.status}`);
  const { csrfToken } = await csrfRes.json();

  const body = new URLSearchParams({
    csrfToken,
    email: EMAIL,
    password: PASSWORD,
    callbackUrl: `${BASE}/audits`,
    json: "true",
  });

  const signRes = await fetchApp("/api/auth/callback/credentials", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (signRes.status !== 200) {
    const t = await signRes.text();
    throw new Error(`login failed ${signRes.status}: ${t.slice(0, 200)}`);
  }

  const sessionRes = await fetchApp("/api/auth/session");
  const session = await sessionRes.json();
  if (!session?.user?.email) throw new Error("no session after login");
  return session;
}

function log(step, ok, detail = "") {
  const mark = ok ? "OK" : "FAIL";
  console.log(`[${mark}] ${step}${detail ? ` — ${detail}` : ""}`);
}

async function main() {
  const results = [];

  try {
    const session = await login();
    log("Login", true, session.user.email);

    const createRes = await fetchApp("/api/audits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        companyName: `E2E Test ${Date.now()}`,
        industry: "retail",
        periodMode: "month",
        consentAccepted: true,
      }),
    });
    const createBody = await createRes.json();
    if (!createRes.ok) {
      log("Create audit", false, createBody.error || createRes.status);
      process.exit(1);
    }
    const auditId = createBody.id;
    log("Create audit", true, auditId);

    const calcInputs = [
      { key: "leads_per_period", value: 120, source: "manual" },
      { key: "avg_check", value: 55000, source: "manual" },
      { key: "conversion_rate", value: 0.18, source: "manual" },
      { key: "team_size", value: 8, source: "manual" },
      { key: "estimated_automation_cost", value: 350000, source: "manual" },
    ];
    const calcRes = await fetchApp(`/api/audits/${auditId}/calculator`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ inputs: calcInputs }),
    });
    const calcBody = await calcRes.json();
    log("Calculator save", calcRes.ok, calcRes.ok ? `saved ${calcBody.saved}` : calcBody.error);

    const calcGet = await fetchApp(`/api/audits/${auditId}/calculator`);
    const calcList = await calcGet.json();
    log("Calculator read", calcGet.ok && Array.isArray(calcList), `rows ${Array.isArray(calcList) ? calcList.length : 0}`);

    const pdfRes = await fetchApp("/api/pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ auditId }),
    });
    const pdfBody = await pdfRes.json();
    const hasHtml = Boolean(pdfBody.html && pdfBody.html.length > 500);
    log("Report (PDF/HTML)", pdfRes.ok && hasHtml, pdfRes.ok ? `html ${pdfBody.html?.length ?? 0} chars` : pdfBody.error);

    const pages = [
      `/audits/${auditId}`,
      `/audits/${auditId}/calculator`,
      `/audits/${auditId}/report`,
    ];
    for (const p of pages) {
      const pr = await fetchApp(p);
      log(`Page ${p}`, pr.status === 200, `status ${pr.status}`);
    }

    console.log("\n--- AI (Ollama) — может занять 1–3 мин ---");
    const aiRes = await fetchApp("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ auditId, type: "global_summary" }),
    });
    const aiBody = await aiRes.json();
    const aiOk =
      aiRes.ok &&
      aiBody.status === "completed" &&
      aiBody.output &&
      (aiBody.output.global_summary || aiBody.output.top_problems?.length);
    log(
      "AI summary",
      aiOk,
      aiRes.ok
        ? `${aiBody.model}, ${aiBody.durationMs ?? "?"}ms`
        : aiBody.error || aiRes.status
    );

    const auditRes = await fetchApp(`/api/audits/${auditId}`);
    const audit = await auditRes.json();
    log("Audit detail API", auditRes.ok, audit?.client?.companyName || "");

    console.log("\n=== E2E завершён ===");
    console.log(`Audit ID: ${auditId}`);
    process.exit(aiOk ? 0 : 2);
  } catch (e) {
    console.error("[FAIL]", e.message);
    process.exit(1);
  }
}

main();
