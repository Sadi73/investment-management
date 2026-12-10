// End-to-end API test against an in-memory MongoDB and the production build.
// Usage: npx next build && npx tsx scripts/e2e.ts
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { MongoMemoryServer } from "mongodb-memory-server";

const PORT = 3111;
const base = `http://localhost:${PORT}`;

class Client {
  cookie = "";
  async req(method: string, path: string, body?: unknown) {
    const res = await fetch(base + path, {
      method,
      headers: { "Content-Type": "application/json", ...(this.cookie ? { cookie: this.cookie } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const sc = res.headers.get("set-cookie");
    if (sc) this.cookie = sc.split(";")[0];
    return { status: res.status, json: (await res.json().catch(() => ({}))) as any };
  }
}

async function main() {
  const mongo = await MongoMemoryServer.create();
  const env = {
    ...process.env,
    MONGODB_URI: mongo.getUri("e2e"),
    AUTH_SECRET: "test-secret-test-secret-test-secret",
    ADMIN_EMAIL: "admin@test.com",
    ADMIN_PASSWORD: "AdminPass123",
    APP_URL: base,
    PORT: String(PORT),
  };
  const seed = spawn("npx", ["tsx", "scripts/seed-admin.ts"], { env, stdio: "inherit", shell: true });
  await new Promise((r) => seed.on("exit", r));
  const server = spawn("npx", ["next", "start", "-p", String(PORT)], { env, stdio: "pipe", shell: true });
  for (let i = 0; i < 60; i++) {
    try { await fetch(base + "/login"); break; } catch { await new Promise((r) => setTimeout(r, 500)); }
  }

  try {
    const admin = new Client();
    // auth
    assert.equal((await admin.req("GET", "/api/batches")).status, 401);
    assert.equal((await admin.req("POST", "/api/auth/login", { email: "admin@test.com", password: "wrong" })).status, 401);
    assert.equal((await admin.req("POST", "/api/auth/login", { email: "admin@test.com", password: "AdminPass123" })).status, 200);

    // invitations + registration
    const links: string[] = [];
    for (const e of ["a@test.com", "b@test.com", "c@test.com"]) {
      const r = await admin.req("POST", "/api/invitations", { email: e });
      assert.equal(r.status, 200);
      links.push(r.json.link);
    }
    const members: Record<string, { c: Client; id: string }> = {};
    for (const [i, n] of ["A", "B", "C"].entries()) {
      const token = new URL(links[i]).searchParams.get("token")!;
      const c = new Client();
      const reg = await c.req("POST", "/api/auth/register", { token, name: n, password: "Password123" });
      assert.equal(reg.status, 200, JSON.stringify(reg.json));
      members[n] = { c, id: reg.json.id };
      // token cannot be reused
      assert.equal((await new Client().req("POST", "/api/auth/register", { token, name: n, password: "Password123" })).status, 400);
    }
    assert.equal((await admin.req("GET", "/api/invitations")).json.filter((i: any) => i.status === "accepted").length, 3);

    // member cannot do admin things
    assert.equal((await members.A.c.req("POST", "/api/invitations", { email: "x@test.com" })).status, 403);
    assert.equal((await members.A.c.req("GET", "/api/members")).status, 403);

    // batch with units 10/6/4
    const bad = await admin.req("POST", "/api/batches", { name: "X", startDate: "2026-12-01", members: [{ userId: members.A.id, unitCount: 1.5 }] });
    assert.equal(bad.status, 400);
    const dup = await admin.req("POST", "/api/batches", { name: "X", startDate: "2026-12-01", members: [{ userId: members.A.id, unitCount: 1 }, { userId: members.A.id, unitCount: 2 }] });
    assert.equal(dup.status, 400);
    const cb = await admin.req("POST", "/api/batches", {
      name: "December 2026",
      startDate: "2026-12-01",
      members: [
        { userId: members.A.id, unitCount: 10 },
        { userId: members.B.id, unitCount: 6 },
      ],
    });
    assert.equal(cb.status, 200);
    const bid = cb.json.id;
    assert.equal((await admin.req("POST", `/api/batches/${bid}/members`, { userId: members.A.id, unitCount: 1 })).status, 409);
    assert.equal((await admin.req("POST", `/api/batches/${bid}/members`, { userId: members.C.id, unitCount: 4 })).status, 200);
    // second batch that C is NOT in
    const other = (await admin.req("POST", "/api/batches", { name: "Other", startDate: "2027-01-01", members: [{ userId: members.A.id, unitCount: 1 }] })).json.id;

    let d = (await admin.req("GET", `/api/batches/${bid}`)).json;
    assert.equal(d.summary.totalUnits, 20);
    assert.equal(d.summary.totalContribution, 10_000_000);
    assert.equal(d.batch.endDate.slice(0, 10), "2027-02-28");

    // purchase / sale per SRS example
    assert.equal((await admin.req("POST", `/api/batches/${bid}/purchases`, { purchaseDate: "2026-12-05", itemName: "Rice", unitPrice: "1000.555", quantity: 100 })).status, 400);
    const p1 = (await admin.req("POST", `/api/batches/${bid}/purchases`, { purchaseDate: "2026-12-05", itemName: "Rice", unitPrice: "1000", quantity: 100 })).json.id;
    const p2 = (await admin.req("POST", `/api/batches/${bid}/purchases`, { purchaseDate: "2026-12-06", itemName: "Oil", unitPrice: "500", quantity: 10 })).json.id;
    // sale before purchase date rejected
    assert.equal((await admin.req("POST", `/api/batches/${bid}/sales`, { purchaseId: p1, sellingDate: "2026-12-01", unitPrice: "1200" })).status, 400);
    // later-month sale stays in the December batch
    const sale = await admin.req("POST", `/api/batches/${bid}/sales`, { purchaseId: p1, sellingDate: "2027-01-15", unitPrice: "1200" });
    assert.equal(sale.status, 200);
    // duplicate sale blocked
    assert.equal((await admin.req("POST", `/api/batches/${bid}/sales`, { purchaseId: p1, sellingDate: "2027-01-16", unitPrice: "1300" })).status, 409);
    // concurrent duplicate sales: exactly one wins
    const race = await Promise.all([1, 2, 3].map(() => admin.req("POST", `/api/batches/${bid}/sales`, { purchaseId: p2, sellingDate: "2027-01-20", unitPrice: "600" })));
    assert.equal(race.filter((r) => r.status === 200).length, 1);
    // purchase quantity can't change once sold
    assert.equal((await admin.req("PATCH", `/api/purchases/${p1}`, { purchaseDate: "2026-12-05", itemName: "Rice", unitPrice: "1000", quantity: 50 })).status, 409);

    // add an unsold purchase; verify exclusion from realized P/L
    await admin.req("POST", `/api/batches/${bid}/purchases`, { purchaseDate: "2027-02-01", itemName: "Sugar", unitPrice: "100", quantity: 5 });
    d = (await admin.req("GET", `/api/batches/${bid}`)).json;
    const s = d.summary;
    // p1: +1,901,000 paisa. p2: amount 500*10=5000.00, comm 22.50, cost 5022.50; sale 6000, comm 27, net 5973 => +950.50
    assert.equal(s.realizedNet, 1_901_000 + 95_050);
    assert.equal(s.unsoldCount, 1);
    assert.equal(s.unsoldInventoryCost, 50_000 + 225);
    assert.equal(s.investorPool + s.businessShare, s.realizedNet);
    assert.equal(d.members.reduce((a: number, m: any) => a + m.share, 0), s.investorPool);
    const inv = (await admin.req("GET", `/api/batches/${bid}/purchases?sold=0`)).json;
    assert.equal(inv.total, 1);

    // member visibility
    const ma = await members.A.c.req("GET", `/api/batches/${bid}`);
    assert.equal(ma.status, 200);
    assert.equal(ma.json.me.unitCount, 10);
    assert.equal(ma.json.members[0].email, undefined);
    assert.equal((await members.C.c.req("GET", `/api/batches/${other}`)).status, 404);
    assert.equal((await members.C.c.req("GET", `/api/batches/${other}/purchases`)).status, 404);
    assert.equal((await members.C.c.req("GET", `/api/batches`)).json.length, 1);
    assert.equal((await members.A.c.req("POST", `/api/batches/${bid}/purchases`, { purchaseDate: "2026-12-05", itemName: "x", unitPrice: "1", quantity: 1 })).status, 403);
    assert.equal((await members.A.c.req("PATCH", `/api/batches/${bid}`, { status: "completed" })).status, 403);

    // close => read-only; reopen
    assert.equal((await admin.req("PATCH", `/api/batches/${bid}`, { status: "completed" })).status, 200);
    assert.equal((await admin.req("POST", `/api/batches/${bid}/purchases`, { purchaseDate: "2027-02-02", itemName: "x", unitPrice: "1", quantity: 1 })).status, 409);
    assert.equal((await admin.req("PATCH", `/api/batches/${bid}/members/${members.A.id}`, { unitCount: 11 })).status, 409);
    assert.equal((await admin.req("PATCH", `/api/batches/${bid}`, { status: "active" })).status, 200);
    assert.equal((await admin.req("PATCH", `/api/batches/${bid}/members/${members.A.id}`, { unitCount: 11 })).status, 200);

    // pagination
    const pg = (await admin.req("GET", `/api/batches/${bid}/purchases?page=1&pageSize=2&sort=asc`)).json;
    assert.equal(pg.items.length, 2);
    assert.equal(pg.total, 3);

    // dashboard
    const dash = (await admin.req("GET", "/api/dashboard")).json;
    assert.equal(dash.members, 3);
    assert.equal(dash.saleCount, 2);

    // logout
    await admin.req("POST", "/api/auth/logout", {});
    console.log("e2e passed");
  } finally {
    spawn("taskkill", ["/pid", String(server.pid), "/T", "/F"], { shell: true });
    await mongo.stop();
  }
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
