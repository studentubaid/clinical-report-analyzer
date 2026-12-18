"use client";

const TAB_TOKEN_KEY = "clinical_tab_token";

export function getTabToken() {
  if (typeof window === "undefined") return "";
  return window.sessionStorage.getItem(TAB_TOKEN_KEY) || "";
}

export function setTabToken(token) {
  if (typeof window === "undefined") return;
  if (token) {
    window.sessionStorage.setItem(TAB_TOKEN_KEY, token);
  } else {
    window.sessionStorage.removeItem(TAB_TOKEN_KEY);
  }
}

export function clearTabToken() {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(TAB_TOKEN_KEY);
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
