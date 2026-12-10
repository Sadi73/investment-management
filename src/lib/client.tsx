"use client";
import { createContext, useContext } from "react";

export type Me = { id: string; name: string; email: string; role: "admin" | "member" };
export const MeContext = createContext<Me | null>(null);
export const useMe = () => useContext(MeContext)!;

export async function api<T = any>(url: string, opts?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(url, {
    method: opts?.method ?? (opts?.body ? "POST" : "GET"),
    headers: opts?.body ? { "Content-Type": "application/json" } : undefined,
    body: opts?.body ? JSON.stringify(opts.body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `Request failed (${res.status})`);
  return json as T;
}

export const fmtDate = (d: string | Date) => new Date(d).toISOString().slice(0, 10);
