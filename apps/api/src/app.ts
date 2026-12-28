import {isPlausibleNickname, normalizePersonName} from '../../../shared/person-name'
import {diagnoseNoRecommendations,studyModeMatches} from '../../../shared/recommendation-availability'
import {authRateKey} from './security/auth-rate-key'
import { createSessionSecurity } from "./security/sessions";
import { requestProtection } from "./security/requests";
import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import type { PrismaClient } from "../generated/client/index.js";
import { z } from "zod";
import { errorHandler } from "./middleware/errors";
import { registerTelegramRoutes } from "./routes/telegram";
import { registerAuthRoutes } from "./routes/auth";
import { registerAdmissionsRoutes } from "./routes/admissions";
import { registerAdminRoutes } from "./routes/admin";
import type { RouteContext } from "./routes/context";
import { randomUUID } from "node:crypto";
import {
  DIMENSIONS,
  calculateCompetencies,
  calculateTrackAffinities,
  eligibleForGrade,
  matchTrackProgram,
  topStrengths,
  type Scores,
} from "./common/engine";

export function createApp(
  prisma: PrismaClient,
  env: NodeJS.ProcessEnv = process.env,
) {
  const app = express();
  const origin = env.WEB_ORIGIN || "http://localhost:5173";
  const jwtSecret = env.JWT_SECRET;
  if (!jwtSecret || jwtSecret.length < 32 || /^(CHANGE_THIS_|REPLACE_WITH_)/.test(jwtSecret))
    throw new Error("Set a sufficiently long JWT_SECRET in apps/api/.env");
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({origin:(incoming,callback)=>callback(null,!incoming||[origin,(env.ADMIN_ORIGIN||(env.NODE_ENV!=='production'?'http://localhost:5174':'')),...(env.NODE_ENV!=='production'?['http://127.0.0.1:5174']:[])].includes(incoming)),credentials:true}));
  app.use(express.json({ limit: "120kb" }));
  app.use(cookieParser());
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit:(req)=>req.path.startsWith('/api/telegram/bot/')?20:120,
    keyGenerator:req=>authRateKey(req,env.BST_BOT_BRIDGE_SECRET,req.ip||'unidentified'),
    standardHeaders: "draft-7",
    legacyHeaders: false,
  });
  const authCookie = "bst_auth",
    guestCookie = "bst_guest";
  type Claims = { id: string; role: string; authVersion: 3 };
  type R = Request & { identity?: Claims; guestKey?: string };
  const asyncRoute =
    (fn: (req: R, res: Response, next: NextFunction) => Promise<unknown>) =>
    (req: Request, res: Response, next: NextFunction) => {
      Promise.resolve(fn(req as R, res, next)).catch(next);
    };
  const bad = (code = 400, message = "Sörov notögri") =>
    Object.assign(new Error(message), { status: code });
  const sessionSecurity = createSessionSecurity(
    jwtSecret!,
    env.NODE_ENV === "production",
    {
      find: (id) =>
        prisma.authSession.findUnique({
          where: { id },
          include: { user: { select: { role: true } } },
        }),
      create: (data) => prisma.authSession.create({ data }),
      remove: (id) => prisma.authSession.deleteMany({ where: { id } }),
      purge: (before) =>
        prisma.authSession.deleteMany({
          where: { expiresAt: { lte: before } },
        }),
    },
  );
  app.use((req, res, next) => {
    res.locals.allowedOrigins = [
      origin,
      (env.ADMIN_ORIGIN||(env.NODE_ENV!=='production'?'http://localhost:5174':'')),
      ...(env.NODE_ENV !== "production" ? ["http://127.0.0.1:5174"] : []),
    ];
    next();
  });
  app.use(requestProtection);
  app.get("/api/health", (_req, res) =>
    res.json({
      ok: true,
      engine: "local-1.0",
      mode: "demo",
      date: new Date().toISOString(),
    }),
  );
  app.get(
    "/api/ready",
    asyncRoute(async (_req, res) => {
      res.setHeader("Cache-Control", "no-store");
      try {
        await prisma.$queryRaw`SELECT 1`;
        await prisma.$queryRaw`SELECT id FROM AuthSession LIMIT 1`;
        await prisma.$queryRaw`SELECT rating FROM TestFeedback LIMIT 1`;
        res.json({ ok: true, database: "available" });
      } catch {
        res.status(503).json({ ok: false, database: "unavailable" });
      }
    }),
  );

  app.use(
    asyncRoute(async (req, res, next) => {
      req.identity = await sessionSecurity.authenticate(
        req.cookies[authCookie] || "",
      );
      let guest = req.cookies[guestCookie];
      if (typeof guest !== "string" || !/^[a-f0-9-]{36}$/.test(guest)) {
        guest = randomUUID();
        res.cookie(guestCookie, guest, {
          httpOnly: true,
          sameSite: "lax",
          secure: env.NODE_ENV === "production",
          maxAge: 365 * 86400_000,
        });
      }
      req.guestKey = guest;
      next();
    }),
  );
  const writeBudget = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 120,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    keyGenerator: (req) => (req as R).identity?.id || req.ip || "unidentified",
  });
  const computationBudget = rateLimit({
    windowMs: 60_000,
    limit: 5,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    keyGenerator: (req) => (req as R).identity?.id || req.ip || "unidentified",
  });
  app.use((req, res, next) => {
    if (
      ["GET", "HEAD", "OPTIONS"].includes(req.method) ||
      req.path.startsWith("/api/telegram/")
    )
      return next();
    writeBudget(req, res, next);
  });
  app.post(
    [
      "/api/tests/sessions/:id/complete",
      "/api/recommendations/:sessionId/recalculate",
    ],
    computationBudget,
  );
  function requireLogin(req: R) {
    if (!req.identity) throw bad(401, "Avval tizimga kiring");
    return req.identity;
  }
  function requireAdmin(req: R) {
    const id = requireLogin(req);
    if (!["admin", "consultant"].includes(id.role))
      throw bad(403, "Ruxsat yetarli emas");
    return id;
  }
  function requireSuperAdmin(req: R) {
    const id = requireLogin(req);
    if (id.role !== "admin") throw bad(403, "Faqat administrator uçun");
    return id;
  }
  const setAuthCookie = (
    res: Response,
    payload: { id: string; role: string; authVersion: 3 },
  ) => sessionSecurity.issue(res, payload);
  async function ownerSession(req: R, id: string) {
    const session = await prisma.testSession.findUnique({ where: { id } });
    if (
      !session ||
      !(
        (session.userId && session.userId === req.identity?.id) ||
        (!session.userId && session.guestKey === req.guestKey)
      )
    )
      throw bad(404, "Test topilmadi");
    return session;
  }
  function presentProgram(program: any) {
    return {
      ...program,
      isDemo:
        program.status === "DEMO" || program.institution?.status === "DEMO",
      ...(program.specialty
        ? {
            specialty: {
              ...program.specialty,
              dimensions: JSON.parse(program.specialty.dimensionsJson),
            },
          }
        : {}),
    };
  }
  async function audit(actorId: string, action: string, entityId?: string) {
    await prisma.adminAuditLog.create({ data: { actorId, action, entityId } });
  }

  const context: RouteContext = {
    app,
    prisma,
    env,
    jwtSecret,
    authCookie,
    sessionSecurity,
    limiter,
    asyncRoute,
    bad,
    requireLogin,
    requireAdmin,
    requireSuperAdmin,
    setAuthCookie,
    audit,
    isCurrentBSTProgram,
  };
  registerTelegramRoutes(context);

  registerAuthRoutes(context);

  // Versioned testing
  app.get(
    "/api/tests/current",
    asyncRoute(async (_req, res) => {
      requireLogin(_req);
      const test = await prisma.testVersion.findFirst({
        where: { isPublished: true },
        orderBy: { version: "desc" },
        include: {
          questions: {
            orderBy: { position: "asc" },
            include: { options: { orderBy: { position: "asc" } } },
          },
        },
      });
      if (!test) throw bad(503, "Test hali e’lon qilinmagan");
      res.json({
        version: test.version,
        id: test.id,
        sections: ["interests", "skills", "scenarios", "preferences", "plans"],
        questions: test.questions.map(({ options, ...q }) => ({
          ...q,
          options: options.map(({ impactJson, ...option }) => option),
        })),
      });
    }),
  );
  // Students who started earlier published test versions can continue them.
  // Old test versions and answer IDs are preserved by the non-destructive seed.
  app.get(
    "/api/tests/versions/:id",
    asyncRoute(async (req, res) => {
      requireLogin(req);
      const test = await prisma.testVersion.findUnique({
        where: { id: req.params.id },
        include: {
          questions: {
            orderBy: { position: "asc" },
            include: { options: { orderBy: { position: "asc" } } },
          },
        },
      });
      if (!test) throw bad(404, "Test versiyasi topilmadi");
      res.json({
        version: test.version,
        id: test.id,
        sections: ["interests", "skills", "scenarios", "preferences", "plans"],
        questions: test.questions.map(({ options, ...q }) => ({
          ...q,
          options: options.map(({ impactJson, ...o }) => o),
        })),
      });
    }),
  );
  app.post(
    "/api/tests/sessions",
    asyncRoute(async (req, res) => {
      const auth=requireLogin(req)
    if(auth.role!=='student')throw bad(403,'Student session required')
    const student=await prisma.user.findUnique({where:{id:auth.id},select:{phone:true,phoneVerifiedAt:true}})
    if(!student?.phone||!student.phoneVerifiedAt)throw bad(403,'Verified phone required')
    const data = z
        .object({
          grade: z.number().int().min(5).max(11),
          nickname: z.string().trim().max(80).transform(normalizePersonName).refine(isPlausibleNickname),
          city: z.string().max(100).optional(),
          language: z.enum(["uz", "ru"]).default("uz"),
          willingToMove: z.boolean().default(false),
          preferredMode: z.enum(["any", "day", "dual", "evening"]).default("any"),
        })
        .parse(req.body);
      const version = await prisma.testVersion.findFirst({
        where: { isPublished: true },
        orderBy: { version: "desc" },
      });
      if (!version) throw bad(503, "Test hozirça mavjud emas");
      const session = await prisma.testSession.create({
        data: {
          ...data,
          testVersionId: version.id,
          userId: auth.id,
          guestKey: null,
        },
      });
      res.status(201).json({ session });
    }),
  );
  app.get(
    "/api/tests/sessions/:id",
    asyncRoute(async (req, res) => {
      await ownerSession(req, req.params.id);
      const session = await prisma.testSession.findUnique({
        where: { id: req.params.id },
        include: { answers: true },
      });
      res.json({ session });
    }),
  );
  app.put(
    "/api/tests/sessions/:id/answers",
    asyncRoute(async (req, res) => {
      const session = await ownerSession(req, req.params.id);
      if (session.completedAt) throw bad(409, "Test allaqaçon yakunlangan");
      const data = z
        .object({
          questionId: z.string(),
          selectedIds: z.array(z.string()).min(1).max(5),
        })
        .parse(req.body);
      const q = await prisma.question.findFirst({
        where: { id: data.questionId, testVersionId: session.testVersionId },
        include: { options: true },
      });
      if (!q) throw bad(404, "Savol topilmadi");
      if (new Set(data.selectedIds).size !== data.selectedIds.length) throw bad(400,"Duplicate selection");
      if (q.kind === "single" && data.selectedIds.length !== 1)
        throw bad(400, "Bitta javobni tanlang");
      if (!data.selectedIds.every((id) => q.options.some((o) => o.id === id)))
        throw bad(400, "Javob varianti notögri");
      const a = await prisma.$transaction(async (tx) => {
        const open = await tx.testSession.updateMany({
          where: { id: session.id, completedAt: null },
          data: { updatedAt: new Date() },
        });
        if (open.count !== 1) throw bad(409, "Test allaqaçon yakunlangan");
        return tx.studentAnswer.upsert({
          where: {
            sessionId_questionId: { sessionId: session.id, questionId: q.id },
          },
          create: {
            sessionId: session.id,
            questionId: q.id,
            selectedIdsJson: JSON.stringify(data.selectedIds),
          },
          update: { selectedIdsJson: JSON.stringify(data.selectedIds) },
        });
      });
      res.json({ answer: a });
    }),
  );
  async function makeRecommendations(
    sessionId: string,
    grade: number,
    city: string | undefined | null,
    willingToMove: boolean,
    language: string,
    preferredMode: string,
  ) {
    const questions = await prisma.question.findMany({
      where: { testVersion: { sessions: { some: { id: sessionId } } } },
      select: { id: true, isRequired: true },
    });
    const answers = await prisma.studentAnswer.findMany({
      where: { sessionId },
    });
    const missing = questions.filter(
      (q) => q.isRequired && !answers.some((a) => a.questionId === q.id),
    );
    if (missing.length)
      throw bad(
        400,
        `Majburiy savollar töliq javoblanmagan: ${missing.length}`,
      );
    const allOptionIds = [
      ...new Set(
        answers.flatMap((a) => JSON.parse(a.selectedIdsJson) as string[]),
      ),
    ];
    const options = await prisma.answerOption.findMany({
      where: { id: { in: allOptionIds } },
    });
    const byId = new Map(options.map((o) => [o.id, o]));
    const inputs = answers.map((a) => ({
      options: (JSON.parse(a.selectedIdsJson) as string[])
        .map((id) => byId.get(id))
        .filter((v): v is NonNullable<typeof v> => !!v),
    }));
    const profile = calculateCompetencies(inputs);
    const trackAffinities = calculateTrackAffinities(inputs);
    const programs = await prisma.educationProgram.findMany({
      where: {
        isActive: true,
        status: { in: ["VERIFIED", "DEMO"] },
        institution: { status: { in: ["VERIFIED", "DEMO"] } },
      },
      include: {
        specialty: true,
        institution: true,
        groups: { where: { isActive: true } },
      },
    });
    const cityKey = (text: string) => {
      const s = text.toLocaleLowerCase().trim();
      return ["buxoro", "бухара", "bukhara"].includes(s)
        ? "bukhara"
        : ["toshkent", "toşkent", "ташкент", "tashkent"].includes(s)
          ? "tashkent"
          : s;
    };
    const eligible = programs.filter(
      (p) =>
        isCurrentBSTProgram(p) &&
        eligibleForGrade(p.eligibleAfter, grade) &&
        (!city ||
          willingToMove ||
          cityKey(p.institution.city) === cityKey(city)),
    );
    const filtered = eligible.filter(
      (p) => studyModeMatches(p,preferredMode),
    );
    const output = filtered
      .map((program) => {
        const target = JSON.parse(program.specialty.dimensionsJson) as Scores;
        const score = matchTrackProgram(
          profile,
          target,
          trackAffinities,
          program.specialty.slug,
        );
        const strength = topStrengths(profile, target);
        // Language is a soft preference, not an invented admission restriction.
        const languageBonus = program.language === language ? 2 : 0;
        const matchedGroup =
          program.groups.find((g) => g.language === language && g.isActive) ||
          program.groups.find((g) => g.isActive);
        return {
          program,
          score: Math.min(100, score + languageBonus),
          strength,
          matchedGroup,
        };
      })
      .sort(
        (a, b) => b.score - a.score || a.program.id.localeCompare(b.program.id),
      )
      .slice(0, 5);
    const availability = output.length ? undefined : diagnoseNoRecommendations(
      programs.filter(isCurrentBSTProgram).map(p=>({...p,city:p.institution.city})),
      {grade,city,willingToMove,preferredMode}
    )
    return { profile, output, availability, algorithmVersion: "local-3.0.0" };
  }
  function recommendationData(sessionId:string,batchId:string,result:Awaited<ReturnType<typeof makeRecommendations>>){
    return result.output.map((row,i)=>({sessionId,batchId,programId:row.program.id,rank:i+1,score:row.score,
      explanationJson:JSON.stringify({strength:row.strength,matchedGroupId:row.matchedGroup?.id||null}),
      competencyJson:JSON.stringify(result.profile),algorithmVersion:result.algorithmVersion}))
  }
  app.post('/api/tests/sessions/:id/complete',asyncRoute(async(req,res)=>{
    const session=await ownerSession(req,req.params.id)
    if(session.completedAt)throw bad(409,'Test allaqaçon yakunlangan')
    const result=await makeRecommendations(session.id,session.grade,session.city,session.willingToMove,session.language,session.preferredMode)
    const batchId=randomUUID()
    await prisma.$transaction(async tx=>{
      const claimed=await tx.testSession.updateMany({where:{id:session.id,completedAt:null,updatedAt:session.updatedAt},data:{completedAt:new Date()}})
      if(claimed.count!==1)throw bad(409,'Test allaqaçon yakunlangan')
      if(result.output.length)await tx.recommendation.createMany({data:recommendationData(session.id,batchId,result)})
    })
    res.json({sessionId:session.id,count:result.output.length})
  }))
  app.post('/api/tests/sessions/:id/feedback',asyncRoute(async(req,res)=>{
    const user = requireLogin(req)
    const session = await ownerSession(req,req.params.id)
    if (user.id !== session.userId) throw bad(404,'Test topilmadi')
    if (!session.completedAt) throw bad(409,'Avval testni yakunlang')
    const {rating} = z.object({rating:z.number().int().min(1).max(5)}).parse(req.body)
    // The first submission wins, even if the browser retries after a timeout.
    const inserted = await prisma.$executeRaw`INSERT INTO TestFeedback (sessionId,rating,createdAt)
      VALUES (${session.id},${rating},${BigInt(Date.now())}) ON CONFLICT(sessionId) DO NOTHING`
    const saved = await prisma.testFeedback.findUniqueOrThrow({where:{sessionId:session.id}})
    res.status(inserted ? 201 : 200).json({rating:saved.rating})
  }))
  app.get('/api/recommendations/:sessionId',asyncRoute(async(req,res)=>{
    const session=await ownerSession(req,req.params.sessionId)
    if(!session.completedAt)throw bad(409,'Avval testni yakunlang')
    const latestRecord=await prisma.recommendation.findFirst({where:{sessionId:session.id},orderBy:[{createdAt:'desc'},{rank:'asc'}],select:{batchId:true}})
    const recommendations=await prisma.recommendation.findMany({where:{sessionId:session.id,batchId:latestRecord?.batchId||'none'},orderBy:[{createdAt:'desc'},{rank:'asc'}],include:{program:{include:{specialty:true,institution:true,groups:{where:{isActive:true}}}}}})
    const latest=recommendations.sort((a,b)=>b.score-a.score||a.rank-b.rank||a.programId.localeCompare(b.programId))
    const feedback=await prisma.testFeedback.findUnique({where:{sessionId:session.id}})
    const fallback = latest.length ? null : await makeRecommendations(session.id,session.grade,session.city,session.willingToMove,session.language,session.preferredMode)
    res.json({session,feedbackRating:feedback?.rating??null,availability:fallback?.availability,profile:latest[0]?JSON.parse(latest[0].competencyJson):fallback?.profile,algorithmVersion:latest[0]?.algorithmVersion||'local-1.0.0',recommendations:latest.map(r=>({id:r.id,rank:r.rank,score:r.score,explanation:JSON.parse(r.explanationJson),program:presentProgram(r.program)})),demoMode:true,disclaimer:'Ballar şartli algoritmik moslikni bildiradi, oqişga kiriş ehtimolini emas. Barcha namuna dasturlar tekşirilishi kerak.'})
  }))
  app.post('/api/recommendations/:sessionId/recalculate',asyncRoute(async(req,res)=>{
    const session=await ownerSession(req,req.params.sessionId)
    if(!session.completedAt)throw bad(409,'Avval testni yakunlang')
    const result=await makeRecommendations(session.id,session.grade,session.city,session.willingToMove,session.language,session.preferredMode)
    if(!result.output.length)throw bad(409,'No matching programs')
    await prisma.recommendation.createMany({data:recommendationData(session.id,randomUUID(),result)})
    res.json({count:result.output.length})
  }))

  // Current public BST catalog. Legacy records remain in SQLite for history.
  const bstProgramGrades: Record<string, string> = {
    "bank-inspector": "NINE",
    "digital-data": "NINE",
    "it-networks": "NINE",
    "graphic-design": "NINE",
    taxation: "ELEVEN",
    logistics: "ELEVEN",
    cybersecurity: "ELEVEN",
    telecom: "ELEVEN",
  };
  function isCurrentBSTProgram(p: {
    institution: { nameUz: string };
    specialty: { slug: string };
    eligibleAfter: string;
  }): boolean {
    return (
      p.institution.nameUz.toLocaleLowerCase().trim() ===
        "buxoro soliq texnikumi" &&
      bstProgramGrades[p.specialty.slug] === p.eligibleAfter
    );
  }

  // Catalog
  app.get(
    "/api/institutions",
    asyncRoute(async (req, res) => {
      const query = z
        .object({ city: z.string().optional(), type: z.string().optional() })
        .parse(req.query);
      const rows = await prisma.institution.findMany({
        where: {
          programs: { some: { isActive: true } },
          ...(query.city ? { city: { contains: query.city } } : {}),
          ...(query.type ? { type: query.type } : {}),
        },
        include: { _count: { select: { programs: true } } },
        orderBy: { nameRu: "asc" },
      });
      res.json({ institutions: rows });
    }),
  );
  app.get(
    "/api/institutions/:id",
    asyncRoute(async (req, res) => {
      const value = await prisma.institution.findUnique({
        where: { id: req.params.id },
        include: {
          programs: {
            where: { isActive: true },
            include: { specialty: true, groups: { where: { isActive: true } } },
          },
        },
      });
      if (!value) throw bad(404, "Ta’lim muassasasi topilmadi");
      res.json({
        institution: {
          ...value,
          programs: value.programs.map((p) => ({
            ...p,
            specialty: { ...p.specialty, dimensionsJson: undefined },
          })),
        },
      });
    }),
  );
  app.get(
    "/api/programs",
    asyncRoute(async (req, res) => {
      const query = z
        .object({
          grade: z.coerce.number().optional(),
          type: z.string().optional(),
          search: z.string().optional(),
          city: z.string().optional(),
        })
        .parse(req.query);
      const programs = await prisma.educationProgram.findMany({
        where: {
          isActive: true,
          ...(query.type ? { institution: { type: query.type } } : {}),
        },
        include: {
          institution: true,
          specialty: true,
          groups: { where: { isActive: true } },
        },
      });
      const list = programs.filter(
        (p) =>
          isCurrentBSTProgram(p) &&
          (!query.grade || eligibleForGrade(p.eligibleAfter, query.grade)) &&
          (!query.city ||
            p.institution.city
              .toLowerCase()
              .includes(query.city.toLowerCase())) &&
          (!query.search ||
            `${p.nameRu} ${p.nameUz} ${p.institution.nameRu}`
              .toLowerCase()
              .includes(query.search.toLowerCase())),
      );
      res.json({ programs: list.map(presentProgram), demoMode: true });
    }),
  );
  app.get(
    "/api/programs/compare",
    asyncRoute(async (req, res) => {
      const ids = String(req.query.ids || "")
        .split(",")
        .slice(0, 3);
      const programs = await prisma.educationProgram.findMany({
        where: { id: { in: ids } },
        include: { institution: true, specialty: true, groups: true },
      });
      res.json({ programs: programs.map(presentProgram) });
    }),
  );
  app.get(
    "/api/programs/:id",
    asyncRoute(async (req, res) => {
      const p = await prisma.educationProgram.findUnique({
        where: { id: req.params.id },
        include: {
          institution: true,
          specialty: true,
          groups: true,
          requirements: true,
        },
      });
      if (!p) throw bad(404, "Dastur topilmadi");
      res.json({ program: presentProgram(p) });
    }),
  );
  app.get(
    "/api/study-groups",
    asyncRoute(async (req, res) => {
      const id =
        typeof req.query.programId === "string"
          ? req.query.programId
          : undefined;
      const groups = await prisma.studyGroup.findMany({
        where: {
          isActive: true,
          ...(id ? { programId: id } : {}),
          program: { isActive: true },
        },
        include: {
          program: { include: { institution: true, specialty: true } },
        },
      });
      res.json({
        groups: groups
          .filter((g) => isCurrentBSTProgram(g.program))
          .map(({ program, ...group }) => group),
      });
    }),
  );

  // Student dashboard
  app.get(
    "/api/profile",
    asyncRoute(async (req, res) => {
      const user = requireLogin(req);
      const profile = await prisma.studentProfile.findUnique({
        where: { userId: user.id },
      });
      res.json({ profile });
    }),
  );
  app.patch(
    "/api/profile",
    asyncRoute(async (req, res) => {
      const user = requireLogin(req);
      const data = z
        .object({
          nickname: z.string().max(60).optional(),
          city: z.string().max(80).optional(),
          grade: z.number().int().min(5).max(11).optional(),
          language: z.enum(["uz", "ru"]).optional(),
        })
        .parse(req.body);
      const profile = await prisma.studentProfile.upsert({
        where: { userId: user.id },
        create: { userId: user.id, ...data },
        update: data,
      });
      res.json({ profile });
    }),
  );
  app.get(
    "/api/profile/results",
    asyncRoute(async (req, res) => {
      const user = requireLogin(req);
      const sessions = await prisma.testSession.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          grade: true,
          nickname: true,
          completedAt: true,
          createdAt: true,
          _count: { select: { recommendations: true } },
        },
      });
      res.json({ sessions });
    }),
  );
  app.get(
    "/api/profile/saved",
    asyncRoute(async (req, res) => {
      const user = requireLogin(req);
      const saved = await prisma.savedProgram.findMany({
        where: { userId: user.id },
        include: {
          program: { include: { institution: true, specialty: true } },
        },
      });
      res.json({
        saved: saved.map((s) => ({ ...s, program: presentProgram(s.program) })),
      });
    }),
  );
  app.post(
    "/api/profile/saved",
    asyncRoute(async (req, res) => {
      const user = requireLogin(req);
      const { programId } = z.object({ programId: z.string() }).parse(req.body);
      if (
        !(await prisma.educationProgram.findUnique({
          where: { id: programId },
        }))
      )
        throw bad(404, "Dastur topilmadi");
      const saved = await prisma.savedProgram.upsert({
        where: { userId_programId: { userId: user.id, programId } },
        create: { userId: user.id, programId },
        update: {},
      });
      res.status(201).json({ saved });
    }),
  );
  app.delete(
    "/api/profile/saved/:programId",
    asyncRoute(async (req, res) => {
      const u = requireLogin(req);
      await prisma.savedProgram.deleteMany({
        where: { userId: u.id, programId: req.params.programId },
      });
      res.json({ ok: true });
    }),
  );
  app.post(
    "/api/consultations",
    limiter,
    asyncRoute(async (req, res) => {
      const data = z
        .object({
          name: z.string().min(2).max(80),
          contact: z.string().min(4).max(160),
          direction: z.string().min(2).max(160),
          preferredTime: z.string().max(80).optional(),
          note: z.string().max(800).optional(),
          consent: z.literal(true),
        })
        .parse(req.body);
      const row = await prisma.consultationRequest.create({
        data: { ...data, userId: req.identity?.id || null },
      });
      res.status(201).json({ id: row.id, status: row.status });
    }),
  );
  app.get(
    "/api/consultations/my",
    asyncRoute(async (req, res) => {
      const u = requireLogin(req);
      res.json({
        consultations: await prisma.consultationRequest.findMany({
          where: { userId: u.id },
          orderBy: { createdAt: "desc" },
        }),
      });
    }),
  );

  // Application submitted after a completed BST assessment. Phone is sourced
  // from verified auth (Telegram contact or OTP), not user-editable form fields.
  registerAdmissionsRoutes(context);

  registerAdminRoutes(context);

  app.use((_req, res) => {
    res.status(404).json({ error: "Sahifa topilmadi" });
  });
  app.use(errorHandler);
  return app;
}
