import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import { findStaffUserById } from "@/lib/clinicalStore";

export const SESSION_COOKIE_NAME = "clinical_session";
export const ROLE_COOKIE_NAMES = {
  nurse: "clinical_session_nurse",
  doctor: "clinical_session_doctor",
  admin: "clinical_session_admin",
};

const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours
let warnedMissingSecret = false;

function getAuthSecret() {
  const configured = process.env.AUTH_SECRET;
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (process.env.NODE_ENV === "production" && !warnedMissingSecret) {
    warnedMissingSecret = true;
    console.warn(
      "[ClinicalPulse Security] AUTH_SECRET is not set (min 16 chars). Using fallback secret — set AUTH_SECRET in .env.local and Vercel before real clinical use."
    );
  }
  return "dev-only-clinical-auth-secret-change-in-prod";
}

export function getRoleCookieName(role) {
  return ROLE_COOKIE_NAMES[role] || SESSION_COOKIE_NAME;
}

export function signSessionToken(user) {
  const payload = {
    userId: String(user._id),
    username: user.username,
    fullName: user.fullName,
    role: user.role,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const signature = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encodedPayload)
    .digest("base64url");
  return `${encodedPayload}.${signature}`;
}

export function verifySessionToken(token) {
  if (!token || !token.includes(".")) return null;
  const [encodedPayload, signature] = token.split(".");
  if (!encodedPayload || !signature) return null;

  const expectedSig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encodedPayload)
    .digest("base64url");

  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf-8"));
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function sanitizeUser(user) {
  if (!user) return null;
  return {
    _id: String(user._id),
    username: user.username,
    fullName: user.fullName,
    role: user.role,
    department: user.department || "",
    isActive: Boolean(user.isActive),
    createdAt: user.createdAt,
  };
}

function collectCandidateTokens(cookieStore, preferredRoles = []) {
  const tokens = [];

  for (const role of preferredRoles) {
    const roleCookie = cookieStore.get(getRoleCookieName(role))?.value;
    if (roleCookie) tokens.push(roleCookie);
  }

  // Also check other role cookies & generic cookie as fallback
  for (const name of [
    ROLE_COOKIE_NAMES.admin,
    ROLE_COOKIE_NAMES.doctor,
    ROLE_COOKIE_NAMES.nurse,
    SESSION_COOKIE_NAME,
  ]) {
    const val = cookieStore.get(name)?.value;
    if (val && !tokens.includes(val)) {
      tokens.push(val);
    }
  }

  return tokens;
}

/**
 * Resolves the signed-in staff user for the current request/tab.
 * Prioritizes per-tab Authorization Bearer token, then role-scoped cookies.
 */
export async function getSessionUser(preferredRoles = []) {
  try {
    const headerStore = await headers();
    const authHeader = headerStore.get("authorization") || "";
    const bearerToken = authHeader.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : "";

    if (bearerToken) {
      const payload = verifySessionToken(bearerToken);
      if (payload?.userId) {
        const user = await findStaffUserById(payload.userId);
        if (user && user.isActive) {
          return sanitizeUser(user);
        }
      }
      return null;
    }

    const cookieStore = await cookies();
    const roles = Array.isArray(preferredRoles) ? preferredRoles : [preferredRoles];
    const candidates = collectCandidateTokens(cookieStore, roles);

    for (const token of candidates) {
      const payload = verifySessionToken(token);
      if (!payload?.userId) continue;
      if (roles.length > 0 && !roles.includes(payload.role)) continue;

      const user = await findStaffUserById(payload.userId);
      if (user && user.isActive) {
        return sanitizeUser(user);
      }
    }

    // If preferredRoles was passed and none matched, check any active role so AccessDenied can show who is logged in
    if (roles.length > 0) {
      for (const token of candidates) {
        const payload = verifySessionToken(token);
        if (!payload?.userId) continue;
        const user = await findStaffUserById(payload.userId);
        if (user && user.isActive) {
          return sanitizeUser(user);
        }
      }
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Helper for API Route Handlers to enforce login + role authorization.
 */
export async function requireRole(allowedRoles = []) {
  const user = await getSessionUser(allowedRoles);
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Authentication required. Please sign in." },
        { status: 401 }
      ),
    };
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: `Access denied. Required role: ${allowedRoles.join(" or ")}.` },
        { status: 403 }
      ),
    };
  }

  return { user, errorResponse: null };
}
