import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { createHash, randomBytes } from "node:crypto";
import type { Server } from "node:http";
import type { PrismaClient } from "../generated/client/index.js";
import jwt from "jsonwebtoken";
import { createApp } from "./app";
import { AUTH_ISSUER, AUTH_AUDIENCE } from "./security/sessions";
import { createPrismaClient } from "./database";

const require = createRequire(import.meta.url);
const secret = randomBytes(48).toString("hex");
const bridge = randomBytes(48).toString("hex");
let directory: string, prisma: PrismaClient, server: Server, base: string;
let student: string,
  stranger: string,
  unverified: string,
  admin: string,
  consultant: string;
let session: string, unfinished: string, program: string;
const cookie = (id: string, role = "student", expiresIn = 600) =>
  `bst_auth=${jwt.sign({ id, role, authVersion: 3 }, secret, { expiresIn, issuer: AUTH_ISSUER, audience: AUTH_AUDIENCE, subject: id, jwtid: `fixture-${id}` })}`;
async function request(
  path: string,
  method = "GET",
  body?: unknown,
  auth?: string,
) {
  return fetch(base + path, {
    method,
    headers: {
      "x-bst-request": "1",
      ...(body ? { "content-type": "application/json" } : {}),
      ...(auth ? { cookie: auth } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}
const application = () => ({
  sessionId: session,
  programId: program,
  fullName: "Karimov Azizbek",
  birthDate: "2008-03-15",
  school: "Buxoro shahar — 1-maktab (davlat)",
  consent: true,
});

// Every cookie fixture has a persisted session, just like a real login.
async function securityUser(role = "student") {
  const user = await prisma.user.create({
    data: { role, phoneVerifiedAt: new Date() },
  });
  await prisma.authSession.create({
    data: {
      id: `fixture-${user.id}`,
      userId: user.id,
      role,
      expiresAt: new Date(Date.now() + 600000),
    },
  });
  return user.id;
}

beforeAll(async () => {
  const cache = resolve("../../.cache");
  await mkdir(cache, { recursive: true });
  directory = await mkdtemp(join(cache, "bst-api-test-"));
  const url = "file:" + join(directory, "test.db").replaceAll("\\", "/");
  await writeFile(join(directory, "test.db"), "");
  execFileSync(
    process.execPath,
    [
      require.resolve("prisma/build/index.js"),
      "migrate",
      "deploy",
      "--schema",
      resolve("prisma/schema.prisma"),
    ],
    { env: { ...process.env, DATABASE_URL: url }, stdio: "pipe" },
  );
  execFileSync(
    process.execPath,
    [
      require.resolve("prisma/build/index.js"),
      "migrate",
      "diff",
      "--from-config-datasource",
      "--to-schema",
      resolve("prisma/schema.prisma"),
      "--exit-code",
    ],
    { env: { ...process.env, DATABASE_URL: url }, stdio: "pipe" },
  );
  prisma = createPrismaClient(url);
  for (const role of [
    "student",
    "stranger",
    "unverified",
    "admin",
    "consultant",
  ]) {
    const user = await prisma.user.create({
      data: {
        phone:
          "+99890000000" +
          ["student", "stranger", "unverified", "admin", "consultant"].indexOf(
            role,
          ),
        role: ["admin", "consultant"].includes(role) ? role : "student",
        phoneVerifiedAt: role === "unverified" ? null : new Date(),
        telegramId: role === "student" ? "123456789" : null,
      },
    });
    await prisma.authSession.create({
      data: {
        id: `fixture-${user.id}`,
        userId: user.id,
        role: user.role,
        expiresAt: new Date(Date.now() + 600000),
      },
    });
    if (role === "student") student = user.id;
    if (role === "stranger") stranger = user.id;
    if (role === "unverified") unverified = user.id;
    if (role === "admin") admin = user.id;
    if (role === "consultant") consultant = user.id;
  }
  const institution = await prisma.institution.create({
    data: {
      nameRu: "BST",
      nameUz: "Buxoro soliq texnikumi",
      city: "Buxoro",
      type: "TECHNIKUM",
      descriptionRu: "",
      descriptionUz: "",
    },
  });
  const specialty = await prisma.specialty.create({
    data: {
      slug: "digital-data",
      nameRu: "Data",
      nameUz: "Data",
      descriptionRu: "",
      descriptionUz: "",
      dimensionsJson: "{}",
    },
  });
  program = (
    await prisma.educationProgram.create({
      data: {
        institutionId: institution.id,
        specialtyId: specialty.id,
        nameRu: "Data",
        nameUz: "Data",
        eligibleAfter: "NINE",
      },
    })
  ).id;
  const version = await prisma.testVersion.create({
    data: { version: 1, isPublished: true },
  });
  session = (
    await prisma.testSession.create({
      data: {
        userId: student,
        testVersionId: version.id,
        grade: 9,
        completedAt: new Date(),
      },
    })
  ).id;
  unfinished = (
    await prisma.testSession.create({
      data: { userId: student, testVersionId: version.id, grade: 9 },
    })
  ).id;
  await prisma.recommendation.create({
    data: {
      sessionId: session,
      programId: program,
      score: 90,
      rank: 1,
      explanationJson: "{}",
      competencyJson: "{}",
    },
  });
  const app = createApp(prisma, {
    NODE_ENV: "production",
    JWT_SECRET: secret,
    BST_BOT_BRIDGE_SECRET: bridge,
  });
  server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  if (!address || typeof address === "string")
    throw new Error("No HTTP test port");
  base = `http://127.0.0.1:${address.port}`;
}, 30000);

afterAll(async () => {
  if (server)
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  if (prisma) await prisma.$disconnect();
  if (directory) await rm(directory, { recursive: true, force: true });
});

describe("Authorization over HTTP", () => {
  it("reads legacy numeric timestamps and preserves their storage format", async () => {
    const timestamp = Date.UTC(2020, 0, 2);
    await prisma.$executeRaw`INSERT INTO User (id,role,createdAt) VALUES ('legacy-timestamp-user','student',${timestamp})`;
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: "legacy-timestamp-user" },
    });
    expect(user.createdAt.getTime()).toBe(timestamp);
    const values = await prisma.$queryRaw<
      Array<{ storage: string }>
    >`SELECT typeof(createdAt) AS storage FROM User WHERE id=${student}`;
    expect(values[0].storage).toBe("integer");
  });
  it("reports readiness without exposing database errors", async () => {
    expect((await request("/api/ready")).status).toBe(200);
    const unavailable = vi
      .spyOn(prisma, "$queryRaw")
      .mockRejectedValueOnce(new Error("private database details"));
    try {
      const response = await request("/api/ready");
      expect(response.status).toBe(503);
      expect(await response.json()).toEqual({
        ok: false,
        database: "unavailable",
      });
      expect((await request("/api/health")).status).toBe(200);
    } finally {
      unavailable.mockRestore();
    }
  });
  it("rejects anonymous, malformed and expired authentication", async () => {
    for (const auth of [
      undefined,
      "bst_auth=invalid",
      cookie(student, "student", -1),
    ]) {
      expect(
        (await request("/api/profile", "GET", undefined, auth)).status,
      ).toBe(401);
    }
  });
  it("enforces staff and super-admin permissions", async () => {
    expect((await request("/api/admin/dashboard")).status).toBe(401);
    expect(
      (await request("/api/admin/dashboard", "GET", undefined, cookie(student)))
        .status,
    ).toBe(403);
    for (const [id, role] of [
      [admin, "admin"],
      [consultant, "consultant"],
    ]) {
      expect(
        (
          await request(
            "/api/admin/dashboard",
            "GET",
            undefined,
            cookie(id, role),
          )
        ).status,
      ).toBe(200);
    }
    const institution = {
      nameRu: "Test college",
      nameUz: "Test college",
      city: "Buxoro",
      type: "COLLEGE",
    };
    expect(
      (
        await request(
          "/api/admin/institutions",
          "POST",
          institution,
          cookie(consultant, "consultant"),
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await request(
          "/api/admin/institutions",
          "POST",
          institution,
          cookie(admin, "admin"),
        )
      ).status,
    ).toBe(201);
    expect(
      await prisma.adminAuditLog.count({
        where: { actorId: admin, action: "institution:create" },
      }),
    ).toBe(1);
    const body = {
      nameRu: "Test",
      nameUz: "Test",
      city: "Buxoro",
      type: "COLLEGE",
    };
    expect(
      (
        await request(
          "/api/admin/institutions",
          "POST",
          body,
          cookie(consultant, "consultant"),
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await request(
          "/api/admin/institutions",
          "POST",
          body,
          cookie(admin, "admin"),
        )
      ).status,
    ).toBe(201);
  });
  it("hides another student’s sessions", async () => {
    expect(
      (
        await request(
          "/api/tests/sessions/" + session,
          "GET",
          undefined,
          cookie(stranger),
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await request(
          "/api/tests/sessions/" + session,
          "GET",
          undefined,
          cookie(student),
        )
      ).status,
    ).toBe(200);
  });
  it("revokes staff access after demotion and rejects deleted identities", async () => {
    const staff = await prisma.user.create({ data: { role: "admin" } });
    await prisma.authSession.create({
      data: {
        id: `fixture-${staff.id}`,
        userId: staff.id,
        role: "admin",
        expiresAt: new Date(Date.now() + 600000),
      },
    });
    const auth = cookie(staff.id, "admin");
    expect(
      (await request("/api/admin/dashboard", "GET", undefined, auth)).status,
    ).toBe(200);
    await prisma.user.update({
      where: { id: staff.id },
      data: { role: "student" },
    });
    expect(
      (await request("/api/admin/dashboard", "GET", undefined, auth)).status,
    ).toBe(401);
    await prisma.user.delete({ where: { id: staff.id } });
    expect(
      (await request("/api/profile", "GET", undefined, cookie(staff.id)))
        .status,
    ).toBe(401);
  });
});

describe("Admissions over HTTP", () => {
  it("requires verified phone, session ownership, completion and valid consent", async () => {
    expect(
      (await request("/api/admissions", "POST", application())).status,
    ).toBe(401);
    expect(
      (
        await request(
          "/api/admissions",
          "POST",
          application(),
          cookie(unverified),
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await request(
          "/api/admissions",
          "POST",
          application(),
          cookie(stranger),
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await request(
          "/api/admissions",
          "POST",
          { ...application(), sessionId: unfinished },
          cookie(student),
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await request(
          "/api/admissions",
          "POST",
          { ...application(), consent: false },
          cookie(student),
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await request(
          "/api/admissions",
          "POST",
          { ...application(), birthDate: "2008-02-31" },
          cookie(student),
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await request(
          "/api/admissions",
          "POST",
          { ...application(), programId: "not-recommended-program" },
          cookie(student),
        )
      ).status,
    ).toBe(400);
  });
  it("submits once, queues one confirmation and protects application details", async () => {
    const results = await Promise.all([
      request("/api/admissions", "POST", application(), cookie(student)),
      request("/api/admissions", "POST", application(), cookie(student)),
    ]);
    const first = results.find((response) => response.status === 201)!;
    const retry = results.find((response) => response.status === 200)!;
    expect(results.map((response) => response.status).sort()).toEqual([
      200, 201,
    ]);
    expect(first.status).toBe(201);
    const created = (await first.json()) as { id: string };
    expect(retry.status).toBe(200);
    expect(await retry.json()).toMatchObject({
      id: created.id,
      alreadySubmitted: true,
    });
    expect(await prisma.admissionApplication.count()).toBe(1);
    expect(await prisma.telegramApplicationNotice.count()).toBe(1);
    const other = await request(
      "/api/admissions/by-session/" + session,
      "GET",
      undefined,
      cookie(stranger),
    );
    expect(await other.json()).toEqual({ application: null });
  });
});

describe("Telegram handoff over HTTP", () => {
  it("verifies a bot OTP once and issues a usable browser handoff", async () => {
    const botPost = (path: string, body: unknown) =>
      fetch(base + path, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-bst-bot-secret": bridge,
        },
        body: JSON.stringify(body),
      });
    const contact = await botPost("/api/telegram/bot/contact", {
      telegramId: "777777777",
      phone: "+998900000007",
    });
    expect(contact.status).toBe(200);
    const { code } = (await contact.json()) as { code: string };
    const verified = await botPost("/api/telegram/bot/otp/verify", {
      telegramId: "777777777",
      code,
    });
    expect(verified.status).toBe(200);
    const { token } = (await verified.json()) as { token: string };
    expect(
      (await request("/api/telegram/consume", "POST", { token })).status,
    ).toBe(200);
    expect(
      (
        await botPost("/api/telegram/bot/otp/verify", {
          telegramId: "777777777",
          code,
        })
      ).status,
    ).toBe(401);
  });
  it("rejects unauthenticated bot access", async () => {
    expect(
      (
        await request("/api/telegram/bot/contact", "POST", {
          telegramId: "123456789",
          phone: "+998900000000",
        })
      ).status,
    ).toBe(401);
  });
  it("rejects expired tickets and consumes valid tickets once with a student-scoped cookie", async () => {
    for (const expired of [true, false]) {
      const token = randomBytes(32).toString("base64url");
      await prisma.telegramLoginTicket.create({
        data: {
          tokenHash: createHash("sha256").update(token).digest("hex"),
          userId: student,
          expiresAt: new Date(Date.now() + (expired ? -60000 : 60000)),
        },
      });
      const result = await request("/api/telegram/consume", "POST", { token });
      expect(result.status).toBe(expired ? 401 : 200);
      if (!expired) {
        const auth = result.headers
          .getSetCookie()
          .find((value) => value.startsWith("bst_auth="))!;
        expect(auth).toContain("HttpOnly");
        expect(auth).toContain("Secure");
        const me = await request(
          "/api/auth/me",
          "GET",
          undefined,
          auth.split(";")[0],
        );
        expect(((await me.json()) as { user: unknown }).user).toMatchObject({
          id: student,
          role: "student",
        });
        expect(
          (await request("/api/telegram/consume", "POST", { token })).status,
        ).toBe(401);
      }
    }
  });
  it("rejects expired and exhausted OTP challenges", async () => {
    for (const exhausted of [false, true]) {
      const telegramId = exhausted ? "222222222" : "333333333";
      await prisma.telegramOtpChallenge.create({
        data: {
          telegramId,
          userId: student,
          codeHash: "invalid",
          expiresAt: new Date(Date.now() + (exhausted ? 60000 : -60000)),
          attempts: exhausted ? 5 : 0,
        },
      });
      const result = await fetch(base + "/api/telegram/bot/otp/verify", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-bst-bot-secret": bridge,
        },
        body: JSON.stringify({ telegramId, code: "123456" }),
      });
      expect(result.status).toBe(401);
    }
  });
});

describe("Security regressions", () => {
  let isolated: Server, oldBase: string;
  beforeAll(async () => {
    oldBase = base;
    isolated = createApp(prisma, {
      NODE_ENV: "production",
      JWT_SECRET: secret,
      BST_BOT_BRIDGE_SECRET: bridge,
    }).listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => isolated.once("listening", resolve));
    base = `http://127.0.0.1:${(isolated.address() as { port: number }).port}`;
  });
  afterAll(async () => {
    base = oldBase;
    await new Promise<void>((resolve) => isolated.close(() => resolve()));
  });
  const staffRoutes: [string, string][] = [
    ["GET", "/api/admin/dashboard"],
    ["GET", "/api/admin/consultations"],
    ["GET", "/api/admin/admissions"],
    ["PATCH", "/api/admin/admissions/missing"],
    ["PATCH", "/api/admin/consultations/missing"],
    ["GET", "/api/admin/questions"],
    ["PATCH", "/api/admin/questions/missing"],
    ["GET", "/api/admin/institutions"],
    ["POST", "/api/admin/institutions"],
    ["PATCH", "/api/admin/institutions/missing"],
    ["GET", "/api/admin/programs"],
    ["POST", "/api/admin/programs"],
    ["PATCH", "/api/admin/programs/missing"],
    ["GET", "/api/admin/groups"],
    ["POST", "/api/admin/groups"],
    ["PATCH", "/api/admin/groups/missing"],
  ];
  for (const [method, path] of staffRoutes) {
    it(`${method} ${path}: anonymous denied and student cannot invoke staff functions`, async () => {
      expect(
        (
          await request(
            path,
            method,
            method === "GET" ? undefined : {},
            undefined,
          )
        ).status,
      ).toBe(401);
      expect(
        (
          await request(
            path,
            method,
            method === "GET" ? undefined : {},
            cookie(student),
          )
        ).status,
      ).toBe(403);
    });
  }
  for (const path of [
    "/api/admin/questions/missing",
    "/api/admin/institutions/missing",
    "/api/admin/programs/missing",
    "/api/admin/groups/missing",
  ]) {
    it(`consultant cannot perform super-admin mutation ${path}`, async () => {
      expect(
        (await request(path, "PATCH", {}, cookie(consultant, "consultant")))
          .status,
      ).toBe(403);
    });
  }
  it("server revokes a copied token when logging out", async () => {
    const id = await securityUser(),
      auth = cookie(id);
    expect((await request("/api/profile", "GET", undefined, auth)).status).toBe(
      200,
    );
    expect((await request("/api/auth/logout", "POST", {}, auth)).status).toBe(
      200,
    );
    expect((await request("/api/profile", "GET", undefined, auth)).status).toBe(
      401,
    );
  });
  it("rejects wrong issuer, audience, algorithm, missing expiry and unregistered sessions", async () => {
    for (const options of [
      { issuer: "other", audience: AUTH_AUDIENCE },
      { issuer: AUTH_ISSUER, audience: "other" },
      {
        issuer: AUTH_ISSUER,
        audience: AUTH_AUDIENCE,
        algorithm: "HS512" as const,
      },
    ]) {
      const token = jwt.sign(
        { id: student, role: "student", authVersion: 3 },
        secret,
        {
          subject: student,
          jwtid: `fixture-${student}`,
          expiresIn: 600,
          ...options,
        },
      );
      expect(
        (await request("/api/profile", "GET", undefined, "bst_auth=" + token))
          .status,
      ).toBe(401);
    }
    const unsignedExpiry = jwt.sign(
      { id: student, role: "student", authVersion: 3 },
      secret,
      {
        issuer: AUTH_ISSUER,
        audience: AUTH_AUDIENCE,
        subject: student,
        jwtid: `fixture-${student}`,
      },
    );
    expect(
      (
        await request(
          "/api/profile",
          "GET",
          undefined,
          "bst_auth=" + unsignedExpiry,
        )
      ).status,
    ).toBe(401);
    expect(
      (
        await request(
          "/api/profile",
          "GET",
          undefined,
          cookie("nonexistent-user"),
        )
      ).status,
    ).toBe(401);
  });
  it("rejects expired database sessions independently of JWT expiry", async () => {
    const id = await securityUser();
    await prisma.authSession.update({
      where: { id: `fixture-${id}` },
      data: { expiresAt: new Date(0) },
    });
    expect(
      (await request("/api/profile", "GET", undefined, cookie(id))).status,
    ).toBe(401);
  });
  it("blocks CSRF with null/untrusted origins and missing verification header", async () => {
    for (const origin of ["https://attacker.example", "null"]) {
      const response = await fetch(base + "/api/auth/logout", {
        method: "POST",
        headers: { cookie: cookie(student), origin, "x-bst-request": "1" },
      });
      expect(response.status).toBe(403);
    }
    expect(
      (
        await fetch(base + "/api/auth/logout", {
          method: "POST",
          headers: { cookie: cookie(student) },
        })
      ).status,
    ).toBe(403);
    expect(
      (await request("/api/profile", "GET", undefined, cookie(student))).status,
    ).toBe(200);
  });
  it("does not mass-assign role or identity through profile input", async () => {
    const response = await request(
      "/api/profile",
      "PATCH",
      { nickname: "Safe name", role: "admin", userId: admin },
      cookie(student),
    );
    expect(response.status).toBe(200);
    expect(
      (await prisma.user.findUniqueOrThrow({ where: { id: student } })).role,
    ).toBe("student");
    expect(
      await prisma.studentProfile.findUnique({ where: { userId: admin } }),
    ).toBeNull();
  });
  it("limits expensive requests even if forwarded IP headers are forged", async () => {
    const id = await securityUser();
    for (let i = 0; i < 6; i++) {
      const response = await fetch(
        base + "/api/recommendations/not-owned/recalculate",
        {
          method: "POST",
          headers: {
            cookie: cookie(id),
            "content-type": "application/json",
            "x-bst-request": "1",
            "x-forwarded-for": `198.51.100.${i}`,
          },
          body: "{}",
        },
      );
      expect(response.status).toBe(i === 5 ? 429 : 404);
    }
  });
  it("completes an assessment once under concurrent requests", async () => {
    const id = await securityUser();
    const row = await prisma.testSession.create({
      data: {
        userId: id,
        testVersionId: (await prisma.testVersion.findFirstOrThrow()).id,
        grade: 9,
      },
    });
    const results = await Promise.all([
      request(`/api/tests/sessions/${row.id}/complete`, "POST", {}, cookie(id)),
      request(`/api/tests/sessions/${row.id}/complete`, "POST", {}, cookie(id)),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    const batches = await prisma.recommendation.groupBy({
      by: ["batchId"],
      where: { sessionId: row.id },
    });
    expect(batches).toHaveLength(1);
  });
  it("does not expose stack traces for malformed or oversized JSON", async () => {
    for (const body of ["{", '{"value":"' + "x".repeat(130000) + '"}']) {
      const response = await fetch(base + "/api/profile", {
        method: "PATCH",
        headers: {
          cookie: cookie(student),
          "content-type": "application/json",
          "x-bst-request": "1",
        },
        body,
      });
      expect([400, 413]).toContain(response.status);
      const text = await response.text();
      expect(text).not.toContain("node_modules");
      expect(response.headers.get("x-powered-by")).toBeNull();
    }
  });
});

describe('Account and assessment security',()=>{
 it('new assessments require a verified student',async()=>{
  for(const [auth,status] of [[undefined,401],[cookie(unverified),403],[cookie(admin,'admin'),403]] as const){
   expect((await request('/api/tests/sessions','POST',{grade:9},auth)).status).toBe(status)
  }
 })
 it('account removal deletes learning tasks atomically and revokes sessions',async()=>{
  const id=await securityUser()
  const path=await prisma.learningPath.create({data:{userId:id,programId:program,tasks:{create:{titleRu:'Task',titleUz:'Task'}}}})
  expect((await request('/api/auth/me','DELETE',undefined,cookie(id))).status).toBe(200)
  expect(await prisma.user.findUnique({where:{id}})).toBeNull()
  expect(await prisma.learningTask.count({where:{pathId:path.id}})).toBe(0)
  expect((await request('/api/profile','GET',undefined,cookie(id))).status).toBe(401)
 })
 it('staff cannot erase audit-linked accounts through the student endpoint',async()=>{
  expect((await request('/api/auth/me','DELETE',undefined,cookie(admin,'admin'))).status).toBe(403)
  expect(await prisma.adminAuditLog.count({where:{actorId:admin}})).toBeGreaterThan(0)
 })
 for(const path of ['/api/cf-admin/overview','/api/directions']){
  it(`local administration ${path} is disabled in production`,async()=>{
   for(const auth of [undefined,cookie(student),cookie(consultant,'consultant'),cookie(admin,'admin')]){
    expect((await request(path,'GET',undefined,auth)).status).toBe(403)
   }
  })
 }
})

describe('Protected endpoint boundaries',()=>{
 let isolated:Server,oldBase:string
 beforeAll(async()=>{oldBase=base;isolated=createApp(prisma,{NODE_ENV:'production',JWT_SECRET:secret,BST_BOT_BRIDGE_SECRET:bridge}).listen(0,'127.0.0.1');await new Promise<void>(resolve=>isolated.once('listening',resolve));base=`http://127.0.0.1:${(isolated.address() as {port:number}).port}`})
 afterAll(async()=>{base=oldBase;await new Promise<void>(resolve=>isolated.close(()=>resolve()))})
 for(const [method,path] of [['GET','/api/profile'],['PATCH','/api/profile'],['GET','/api/profile/results'],['GET','/api/profile/saved'],['POST','/api/profile/saved'],['DELETE','/api/profile/saved/missing'],['GET','/api/consultations/my'],['GET','/api/admissions/by-session/missing'],['POST','/api/admissions'],['DELETE','/api/auth/me']]){
  it(`${method} ${path} rejects anonymous callers`,async()=>{expect((await request(path,method,method==='GET'?undefined:{})).status).toBe(401)})
 }
 for(const path of ['contact','otp/verify','handoff','notifications/claim','notifications/ack']){
  it(`bot bridge ${path} requires its independent secret`,async()=>{expect((await request('/api/telegram/bot/'+path,'POST',{})).status).toBe(401)})
 }
 it('CORS exposes credentials only to explicitly configured origins',async()=>{
  const response=await fetch(base+'/api/profile',{headers:{origin:'https://attacker.example',cookie:cookie(student)}})
  expect(response.headers.get('access-control-allow-origin')).toBeNull()
  const trusted=await fetch(base+'/api/profile',{headers:{origin:'http://localhost:5173',cookie:cookie(student)}})
  expect(trusted.headers.get('access-control-allow-origin')).toBe('http://localhost:5173')
 })
})

it('rolls back an authorized admin mutation if its audit record cannot be written',async()=>{
 const before=await prisma.institution.count()
 expect((await request('/api/admin/dashboard','GET',undefined,cookie(admin,'admin'))).status).toBe(200)
 await prisma.$executeRawUnsafe("CREATE TRIGGER audit_failure BEFORE INSERT ON AdminAuditLog BEGIN SELECT RAISE(ABORT,'synthetic audit failure'); END")
 try{
  const response=await request('/api/admin/institutions','POST',{nameRu:'Rollback College',nameUz:'Rollback College',city:'Buxoro',type:'COLLEGE'},cookie(admin,'admin'))
  expect(response.status).toBeGreaterThanOrEqual(400)
  expect([401,403]).not.toContain(response.status)
  expect(await prisma.institution.count()).toBe(before)
 }finally{await prisma.$executeRawUnsafe('DROP TRIGGER audit_failure')}
})

describe('Student results and application validation',()=>{
  it('stores one rating per completed test and returns it on reload',async()=>{
    const path = '/api/tests/sessions/'+session+'/feedback'
    const auth = cookie(student)
    expect((await request(path,'POST',{rating:4})).status).toBe(401)
    expect((await request(path,'POST',{rating:4},cookie(stranger))).status).toBe(404)
    expect((await request('/api/tests/sessions/'+unfinished+'/feedback','POST',{rating:4},auth)).status).toBe(409)
    for (const rating of [0,6,4.5,'5']) expect((await request(path,'POST',{rating},auth)).status).toBe(400)
    expect((await request(path,'POST',{rating:4},auth)).status).toBe(201)
    expect(await (await request(path,'POST',{rating:2},auth)).json()).toEqual({rating:4})
    expect(await (await request('/api/recommendations/'+session,'GET',undefined,auth)).json()).toMatchObject({feedbackRating:4})
  })
  it('rejects invalid school and name before accepting a duplicate',async()=>{
    for(const fields of [{school:'Missing'},{fullName:'1234567'}])
      expect((await request('/api/admissions','POST',{...application(),...fields},cookie(student))).status).toBe(400)
  })
})
