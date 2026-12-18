"use client";

const TAB_TOKEN_KEY = "clinical_tab_token";
const TAB_USER_KEY = "clinical_tab_user";

export function getTabToken() {
  if (typeof window === "undefined") return "";
  return window.sessionStorage.getItem(TAB_TOKEN_KEY) || "";
}

export function getTabUser() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(TAB_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setTabSession(token, user) {
  if (typeof window === "undefined") return;
  if (token) {
    window.sessionStorage.setItem(TAB_TOKEN_KEY, token);
  }
  if (user) {
    window.sessionStorage.setItem(TAB_USER_KEY, JSON.stringify(user));
  }
  window.dispatchEvent(new Event("clinical-auth-changed"));
}

export function clearTabToken() {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(TAB_TOKEN_KEY);
  window.sessionStorage.removeItem(TAB_USER_KEY);
  window.dispatchEvent(new Event("clinical-auth-changed"));
}

/**
 * Fetch wrapper that attaches this browser tab's isolated session token
 * so multiple tabs (e.g. Doctor in Tab 1, Admin or another Doctor in Tab 2)
 * never overwrite each other.
 */
export async function authFetch(url, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = getTabToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  return fetch(url, { ...options, headers });
}
