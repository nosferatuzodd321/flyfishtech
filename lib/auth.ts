import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { getDb, UserRow } from "./db";

const IS_PROD = process.env.NODE_ENV === "production";
const COOKIE_NAME = "fft_session";
const MAX_AGE = 60 * 60 * 24 * 7;

// Resolve JWT_SECRET lazily, not at module-import time. Next.js's build
// step evaluates route modules with NODE_ENV=production while collecting
// page data, and we don't want to refuse to build just because the build
// machine doesn't have the prod secret in its env. Throwing on first use
// at runtime is just as safe — the first authenticated request will fail
// loudly, and dev runs hit the warning branch instead.
let _secret: string | null = null;
function getSecret(): string {
  if (_secret) return _secret;
  const v = process.env.JWT_SECRET;
  if (v && v.length >= 32) {
    _secret = v;
    return _secret;
  }
  if (IS_PROD) {
    throw new Error(
      "JWT_SECRET must be set to a strong value (>= 32 chars) in production. " +
        "Generate one with: openssl rand -base64 64",
    );
  }
  if (v) {
    // eslint-disable-next-line no-console
    console.warn("[auth] JWT_SECRET is shorter than 32 chars; OK for dev only.");
    _secret = v;
    return _secret;
  }
  _secret = "dev-secret-insecure-do-not-use-in-prod-32chars-min";
  return _secret;
}

export type SessionPayload = {
  uid: number;
  admin: boolean;
};

export function signToken(payload: SessionPayload): string {
  return jwt.sign(payload, getSecret(), {
    expiresIn: MAX_AGE,
    algorithm: "HS256",
  });
}

export function verifyToken(token: string): SessionPayload | null {
  try {
    // Pin the algorithm so a forged token can't downgrade to "none" or swap
    // to an asymmetric alg (algorithm-confusion hardening).
    const decoded = jwt.verify(token, getSecret(), {
      algorithms: ["HS256"],
    }) as SessionPayload;
    return decoded;
  } catch {
    return null;
  }
}

export async function setSessionCookie(payload: SessionPayload) {
  const token = signToken(payload);
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    // Secure-only in production so the cookie never leaks over plain HTTP.
    // In dev we leave it off — localhost isn't HTTPS.
    secure: IS_PROD,
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: IS_PROD,
    path: "/",
    maxAge: 0,
  });
}

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function getCurrentUser(): Promise<UserRow | null> {
  const session = await getSession();
  if (!session) return null;
  const db = await getDb();
  const user = await db
    .prepare("SELECT * FROM users WHERE id = ?")
    .get<UserRow>(session.uid);
  if (!user) return null;
  // If the account has been blocked (by an admin) since the session was
  // issued, treat the request as anonymous and best-effort clear the
  // cookie. We never let a blocked account hold a live session — every
  // page render and every API call lands here.
  if (user.is_blocked) {
    try {
      await clearSessionCookie();
    } catch {
      // We're sometimes called from a context where setting cookies isn't
      // allowed (e.g. during streaming render). Treating as logged-out is
      // still the right outcome.
    }
    return null;
  }
  return user;
}

export async function requireUser(): Promise<UserRow> {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHORIZED");
  return user;
}

export async function requireAdmin(): Promise<UserRow> {
  const user = await requireUser();
  if (!user.is_admin) throw new Error("FORBIDDEN");
  return user;
}
