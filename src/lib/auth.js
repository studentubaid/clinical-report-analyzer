import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { findStaffUserById } from "@/lib/clinicalStore";

export const SESSION_COOKIE_NAME = "clinical_session";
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

/**
 * Reads the signed cookie and re-verifies the user's active status in the database.
 */
export async function getSessionUser() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const payload = verifySessionToken(token);
    if (!payload?.userId) return null;

    const user = await findStaffUserById(payload.userId);
    if (!user || !user.isActive) return null;

    return sanitizeUser(user);
  } catch {
    return null;
  }
}

/**
 * Helper for API Route Handlers to enforce login + role authorization.
 */
export async function requireRole(allowedRoles = []) {
  const user = await getSessionUser();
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
