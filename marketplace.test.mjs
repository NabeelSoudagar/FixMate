import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
await db.exec(
  "create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key,raw_user_meta_data jsonb,email_confirmed_at timestamptz default now());create function auth.uid() returns uuid language sql as $$ select current_setting('test.uid')::uuid $$;",
);
for (const f of [
  "fixmate-login.sql",
  "fixmate-marketplace.sql",
  "fixmate-marketplace.sql",
])
  await db.exec(fs.readFileSync(f, "utf8").trim());
const ids = Array.from({ length: 4 }, () => crypto.randomUUID());
for (let i = 0; i < 4; i++)
  await db.query(
    "insert into auth.users(id,raw_user_meta_data) values ($1,$2)",
    [
      ids[i],
      JSON.stringify({
        full_name: "Test " + i,
        role: i === 0 || i === 3 ? "technician" : "customer",
        ...(i === 0
          ? { specialty: "Plumbing", area: "Whitefield", price: 350 }
          : {}),
      }),
    ],
  );
await db.exec("set role authenticated");
async function call(i, a = "read", p = {}) {
  await db.exec("set test.uid='" + ids[i] + "'");
  return (
    await db.query("select public.fixmate_market($1,$2) as r", [
      a,
      JSON.stringify(p),
    ])
  ).rows[0].r;
}
assert.equal((await call(1)).providers.length, 1);
await call(3, "listing", {
  name: "Existing Tech",
  area: "Park",
  specialty: "AC repair",
  price: 120,
  available: true,
});
assert.equal((await call(1)).providers.length, 2);
const b = {
  id: ids[0],
  area: "Whitefield",
  specialty: "Plumbing",
  price: 350,
  address: "Example street",
  day: new Date(Date.now() + 86400000 + 19800000).toISOString().slice(0, 10),
  slot: "10 AM",
};
const id = await call(1, "book", b);
await assert.rejects(call(2, "book", b), /just booked/);
assert.equal((await call(2)).jobs.length, 0);
assert.equal((await call(0)).jobs[0].id, id);
assert.equal((await call(3)).jobs.length, 0);
await assert.rejects(call(1, "advance", { id, status: 1 }));
await assert.rejects(call(2, "chat", { id, message: "test" }));
await assert.rejects(call(1, "manage", { id: ids[0], verified: true }));
await call(0, "chat", { id, message: "Arriving soon" });
assert.equal((await call(1, "read", { id })).jobs[0].chat.length, 1);
for (let status = 1; status <= 4; status++)
  await call(0, "advance", { id, status });
await call(1, "review", { id, stars: 4, message: "Good" });
assert.equal((await call(2)).providers.find((x) => x.id === ids[0]).rating, 4);

const second = await call(2, "book", { ...b, slot: "3 PM" });
await call(0, "cancel", { id: second });
await call(1, "book", { ...b, slot: "3 PM" });
await call(3, "listing", {
  name: "Existing Tech",
  area: "Park",
  specialty: "AC repair",
  price: 120,
  available: false,
});
assert.equal((await call(2)).providers.length, 1);
await db.exec(
  "reset role;update public.profiles set role='admin' where id='" +
    ids[2] +
    "';set role authenticated",
);
await call(2, "manage", { id: ids[0], verified: true, suspended: true });
assert.equal((await call(1)).providers.length, 0);
await assert.rejects(call(1, "book", { ...b, slot: "6 PM" }));
await call(2, "manage", { id: ids[0], suspended: false });
assert.equal((await call(1)).providers[0].verified, true);
await db.exec(
  "reset role;update auth.users set email_confirmed_at=null where id='" +
    ids[0] +
    "';set role authenticated",
);
assert.equal((await call(1)).providers.length, 0);
await assert.rejects(db.query("select * from fixmate.visits"));
console.log("Marketplace tests passed");
await db.close();
