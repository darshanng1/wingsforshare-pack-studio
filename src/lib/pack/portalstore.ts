"use client";

import type { PackConfig } from "./PackStudio";

export type PortalCategoryId =
  | "food"
  | "beverage"
  | "medicine"
  | "shampoo"
  | "cosmetics"
  | "home"
  | "other";

export type PortalStatus = "draft" | "submitted" | "ready";

export interface PortalRequest {
  id: string;
  createdAt: number;
  updatedAt: number;
  status: PortalStatus;
  category: PortalCategoryId;
  productName: string;
  quantity: string;
  notes: string;
  config: PackConfig;
}

const REQUESTS_KEY = (email: string) => `wfs.portal.requests.${email}`;

function readRequests(email: string): PortalRequest[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(REQUESTS_KEY(email));
    return raw ? (JSON.parse(raw) as PortalRequest[]) : [];
  } catch {
    return [];
  }
}

function writeRequests(email: string, requests: PortalRequest[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(REQUESTS_KEY(email), JSON.stringify(requests));
}

function nextId(existing: PortalRequest[]): string {
  const year = new Date().getFullYear().toString().slice(-2);
  let candidate = "";
  do {
    const n = Math.floor(1000 + Math.random() * 9000);
    candidate = `WFS-${year}-${n}`;
  } while (existing.some((r) => r.id === candidate));
  return candidate;
}

export function listRequests(email: string): PortalRequest[] {
  return readRequests(email).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function getRequest(email: string, id: string): PortalRequest | null {
  return readRequests(email).find((r) => r.id === id) ?? null;
}

export function createRequest(
  email: string,
  input: Omit<PortalRequest, "id" | "createdAt" | "updatedAt">,
): PortalRequest {
  const existing = readRequests(email);
  const now = Date.now();
  const request: PortalRequest = {
    ...input,
    id: nextId(existing),
    createdAt: now,
    updatedAt: now,
  };
  writeRequests(email, [request, ...existing]);
  return request;
}

export function updateRequest(email: string, request: PortalRequest): PortalRequest {
  const existing = readRequests(email);
  const next: PortalRequest = { ...request, updatedAt: Date.now() };
  const found = existing.some((r) => r.id === request.id);
  writeRequests(
    email,
    found ? existing.map((r) => (r.id === request.id ? next : r)) : [next, ...existing],
  );
  return next;
}

export function deleteRequest(email: string, id: string) {
  writeRequests(
    email,
    readRequests(email).filter((r) => r.id !== id),
  );
}
