import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { isValidObjectId } from "mongoose";
import { connectDB } from "./db";
import { getSessionUser, type SessionUser } from "./auth";
import { BatchMember, Batch } from "./models";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

type Ctx<P> = { params: Promise<P> };

/**
 * Wraps a route handler: connects DB, enforces auth + role on the BACKEND, maps errors.
 */
export function route<P = Record<string, string>>(
  opts: { role?: "admin" | "any" },
  fn: (req: Request, user: SessionUser, params: P) => Promise<unknown>,
) {
  return async (req: Request, ctx: Ctx<P>) => {
    try {
      await connectDB();
      const user = await getSessionUser();
      if (!user) throw new ApiError(401, "Not signed in");
      if (opts.role === "admin" && user.role !== "admin") throw new ApiError(403, "Admin only");
      const params = ctx?.params ? await ctx.params : ({} as P);
      const out = await fn(req, user, params);
      return out instanceof Response ? out : NextResponse.json(out ?? { ok: true });
    } catch (e) {
      return errorResponse(e);
    }
  };
}

/** For public routes (login, register). */
export function publicRoute(fn: (req: Request) => Promise<unknown>) {
  return async (req: Request) => {
    try {
      await connectDB();
      const out = await fn(req);
      return out instanceof Response ? out : NextResponse.json(out ?? { ok: true });
    } catch (e) {
      return errorResponse(e);
    }
  };
}

function errorResponse(e: unknown) {
  if (e instanceof ApiError) return NextResponse.json({ error: e.message }, { status: e.status });
  if (e instanceof ZodError) {
    return NextResponse.json(
      { error: e.issues.map((i) => i.message).join("; ") || "Invalid input" },
      { status: 400 },
    );
  }
  const code = (e as { code?: number })?.code;
  if (code === 11000) return NextResponse.json({ error: "Duplicate record" }, { status: 409 });
  console.error(e);
  return NextResponse.json({ error: "Server error" }, { status: 500 });
}

export function oid(id: string, what = "record") {
  if (!isValidObjectId(id)) throw new ApiError(404, `${what} not found`);
  return id;
}

export async function readJson(req: Request) {
  try {
    return await req.json();
  } catch {
    throw new ApiError(400, "Invalid JSON body");
  }
}

/**
 * Batch access check. Admin: any batch. Member: only batches they're assigned to.
 * Unassigned batches return 404 so IDs can't be probed.
 */
export async function loadBatchFor(user: SessionUser, batchId: string) {
  oid(batchId, "Batch");
  const batch = await Batch.findById(batchId);
  if (!batch) throw new ApiError(404, "Batch not found");
  if (user.role !== "admin") {
    const m = await BatchMember.exists({ batchId, userId: user.id });
    if (!m) throw new ApiError(404, "Batch not found");
  }
  return batch;
}

export function assertActive(batch: { status: string }) {
  if (batch.status !== "active") {
    throw new ApiError(409, "Batch is Completed (read-only). Reopen it to make changes.");
  }
}

export function pageParams(req: Request) {
  const u = new URL(req.url);
  const page = Math.max(1, Number(u.searchParams.get("page")) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(u.searchParams.get("pageSize")) || 10));
  const dir = u.searchParams.get("sort") === "asc" ? 1 : -1;
  return { page, pageSize, dir: dir as 1 | -1 };
}
