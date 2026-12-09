import { expect, type Page, type Response } from "@playwright/test";

export const API_URL = (process.env.API_URL ?? "http://localhost:8000").replace(/\/+$/, "");

export const DEMO_ACCOUNTS = {
  ADMIN: "admin@travelexplore.com",
  PARTNER: "partner@travelexplore.com",
  CONTRIBUTOR: "contributor@travelexplore.com",
  USER: "user@travelexplore.com",
} as const;
export type Role = keyof typeof DEMO_ACCOUNTS;

const sessions = new Map<Role, { token: string; user: unknown }>();

/** Sign in through the API once per role and reuse the token. */
export async function apiLogin(role: Role) {
  const cached = sessions.get(role);
  if (cached) return cached;
  const res = await fetch(`${API_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: DEMO_ACCOUNTS[role], password: process.env.DEMO_PASSWORD }),
  });
  if (!res.ok) throw new Error(`login ${role} failed: ${res.status} ${await res.text()}`);
  const session = (await res.json()) as { token: string; user: unknown };
  sessions.set(role, session);
  return session;
}

/** Make the page start signed in as `role` (same storage keys as the auth context). */
export async function signInAs(page: Page, role: Role) {
  const { token, user } = await apiLogin(role);
  await page.addInitScript(
    ([t, u]) => {
      localStorage.setItem("auth_token", t);
      localStorage.setItem("auth_user", u);
    },
    [token, JSON.stringify(user)] as const
  );
}

/**
 * Collects problems while a page runs: API calls answering 401/5xx, failed
 * requests to our own API, and uncaught page errors. Call `assertClean()` at the end.
 */
export function watchForProblems(page: Page) {
  const problems: string[] = [];
  page.on("response", (response: Response) => {
    const url = response.url();
    if (url.startsWith(API_URL) && (response.status() === 401 || response.status() >= 500)) {
      problems.push(`${response.status()} ${response.request().method()} ${url}`);
    }
  });
  page.on("requestfailed", (request) => {
    // ERR_ABORTED = the page navigated away or reloaded mid-request: not a fault.
    if (request.failure()?.errorText.includes("ERR_ABORTED")) return;
    if (request.url().startsWith(API_URL)) {
      problems.push(`failed ${request.method()} ${request.url()} (${request.failure()?.errorText})`);
    }
  });
  page.on("pageerror", (error) => problems.push(`page error: ${error.message}`));
  return {
    problems,
    assertClean: () => expect(problems, problems.join("\n")).toEqual([]),
  };
}

/** Every <img> on the page that is in view has actually decoded (no broken images). */
export async function expectImagesLoaded(page: Page, selector = "img") {
  await page.waitForLoadState("networkidle");
  const broken = await page.$$eval(selector, (imgs) =>
    (imgs as HTMLImageElement[])
      .filter((img) => img.complete && img.naturalWidth === 0 && img.getBoundingClientRect().width > 0)
      .map((img) => img.currentSrc || img.src)
  );
  expect(broken, `broken images:\n${broken.join("\n")}`).toEqual([]);
}

export async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`);
  if (!res.ok) throw new Error(`${path} -> ${res.status}`);
  return (await res.json()) as T;
}
