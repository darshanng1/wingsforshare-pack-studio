"use client";

import type { PackConfig } from "./PackStudio";

export interface SavedDesign {
  id: string;
  name: string;
  savedAt: number;
  config: PackConfig;
}

export type UnlockTier = "render" | "bundle";

export interface UnlockRecord {
  id: string;
  tier: UnlockTier;
  orderRef: string;
  utr: string;
  amountInr: number;
  packLabel: string;
  unlockedAt: number;
}

export interface UserRecord {
  email: string;
  name: string;
}

const SESSION_KEY = "wfs.session";
const USERS_KEY = "wfs.users";
const DESIGNS_KEY = (email: string) => `wfs.designs.${email}`;
const UNLOCKS_KEY = (email: string) => `wfs.unlocks.${email}`;

function readJson<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function getSession(): UserRecord | null {
  return readJson<UserRecord>(SESSION_KEY);
}

export const DEMO_ACCOUNT = {
  email: "demo@wingsforshare.com",
  name: "Demo Tester",
  password: "demo1234",
} as const;

export function signUp(email: string, name: string, password: string): UserRecord {
  const key = email.trim().toLowerCase();
  const cleanName = name.trim() || "Customer";
  const users = readJson<Record<string, { name: string; pass: string }>>(USERS_KEY) ?? {};
  if (users[key]) throw new Error("An account with this email already exists. Please sign in.");
  users[key] = { name: cleanName, pass: hash(password) };
  writeJson(USERS_KEY, users);
  const user = { email: key, name: cleanName };
  writeJson(SESSION_KEY, user);
  return user;
}

export function signIn(email: string, password: string): UserRecord {
  const key = email.trim().toLowerCase();
  const users = readJson<Record<string, { name: string; pass: string }>>(USERS_KEY) ?? {};
  const rec = users[key];
  if (!rec || rec.pass !== hash(password)) throw new Error("Wrong email or password.");
  const user = { email: key, name: rec.name };
  writeJson(SESSION_KEY, user);
  return user;
}

/** One-click local test account (never grants free paid-API access). */
export function signInAsDemo(): UserRecord {
  const users = readJson<Record<string, { name: string; pass: string }>>(USERS_KEY) ?? {};
  users[DEMO_ACCOUNT.email] = {
    name: DEMO_ACCOUNT.name,
    pass: hash(DEMO_ACCOUNT.password),
  };
  writeJson(USERS_KEY, users);
  const user = { email: DEMO_ACCOUNT.email, name: DEMO_ACCOUNT.name };
  writeJson(SESSION_KEY, user);
  return user;
}

export function signOut() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(SESSION_KEY);
}

export function resetPassword(email: string, newPassword: string): UserRecord {
  const key = email.trim().toLowerCase();
  const users = readJson<Record<string, { name: string; pass: string }>>(USERS_KEY) ?? {};
  const rec = users[key];
  if (!rec) {
    throw new Error("No account found for this email on this device. Please create an account.");
  }
  if (newPassword.length < 4) {
    throw new Error("New password must be at least 4 characters.");
  }
  users[key] = { ...rec, pass: hash(newPassword) };
  writeJson(USERS_KEY, users);
  const user = { email: key, name: rec.name };
  writeJson(SESSION_KEY, user);
  return user;
}

function hash(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${h1}-${h2}-${text.length}`;
}

export function listDesigns(email: string): SavedDesign[] {
  return readJson<SavedDesign[]>(DESIGNS_KEY(email)) ?? [];
}

export function saveDesign(email: string, name: string, config: PackConfig): SavedDesign {
  const designs = listDesigns(email);
  const design: SavedDesign = {
    id: `d${Date.now()}`,
    name,
    savedAt: Date.now(),
    config,
  };
  designs.unshift(design);
  writeJson(DESIGNS_KEY(email), designs.slice(0, 30));
  return design;
}

export function deleteDesign(email: string, id: string) {
  writeJson(
    DESIGNS_KEY(email),
    listDesigns(email).filter((d) => d.id !== id)
  );
}

export function listUnlocks(email: string): UnlockRecord[] {
  return readJson<UnlockRecord[]>(UNLOCKS_KEY(email)) ?? [];
}

export function recordUnlock(
  email: string,
  input: Omit<UnlockRecord, "id" | "unlockedAt">
): UnlockRecord {
  const existing = listUnlocks(email);
  const rec: UnlockRecord = {
    ...input,
    id: `u${Date.now()}`,
    unlockedAt: Date.now(),
  };
  existing.unshift(rec);
  writeJson(UNLOCKS_KEY(email), existing.slice(0, 50));
  return rec;
}
