import { z } from "zod";
import {
  randomUUID,
  randomInt,
  createHash,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import type { ApiRequest as R, RouteContext } from "./context";
import type { Claims } from "./context";

export function registerAuthRoutes(context: RouteContext) {
  const {
    sessionSecurity,
    app,
    prisma,
    env,
    jwtSecret,
    authCookie,
    limiter,
    asyncRoute,
    bad,
    requireLogin,
    setAuthCookie,
  } = context;
  // Phone sign-in: one-time code, no email/password. SMS provider deliberately not faked.
  // Local demo only: print code to the backend terminal, available on loopback.
  type OtpChallenge = {
    phone: string;
    digest: Buffer;
    expiresAt: number;
    attempts: number;
  };
  const otpChallenges = new Map<string, OtpChallenge>();
  const lastOtpRequest = new Map<string, number>();
  const otpDigest = (id: string, code: string) =>
    createHash("sha256").update(`${id}:${code}:${jwtSecret}`).digest();
  const phoneSchema = z
    .string()
    .regex(/^\+998\d{9}$/, "Raqam +998XXXXXXXXX formatida bölişi kerak");
  const devPhoneOtpEnabled = (req: R) =>
    env.NODE_ENV !== "production" &&
    env.BST_DEV_OTP === "true" &&
    /^(127\.0\.0\.1|::1|::ffff:127\.0\.0\.1)$/.test(req.ip || "");
  app.post(
    "/api/auth/phone/request",
    limiter,
    asyncRoute(async (req, res) => {
      const { phone } = z.object({ phone: phoneSchema }).parse(req.body);
      if (!devPhoneOtpEnabled(req))
        throw bad(503, "SMS xizmati sozlanmagan. Lokal rejimdan foydalaning.");
      const now = Date.now();
      for (const [id, c] of otpChallenges)
        if (c.expiresAt < now) otpChallenges.delete(id);
      for (const [phone, issuedAt] of lastOtpRequest)
        if (now - issuedAt >= 60_000) lastOtpRequest.delete(phone);
      if (otpChallenges.size >= 1000)
        throw bad(429, "Too many verification requests");
      const last = lastOtpRequest.get(phone) || 0;
      if (now - last < 60_000)
        throw bad(429, "Yangi kodni 60 soniyadan keyin sörang");
      const id = randomUUID(),
        code = String(randomInt(0, 1_000_000)).padStart(6, "0");
      otpChallenges.set(id, {
        phone,
        digest: otpDigest(id, code),
        expiresAt: now + 5 * 60_000,
        attempts: 0,
      });
      lastOtpRequest.set(phone, now);
      console.info(
        "Development OTP issued; code is available only through the explicitly enabled local development response",
      );
      res.json({
        requestId: id,
        expiresIn: 300,
        delivery: "local-development",
        developmentCode: code,
      });
    }),
  );
  app.post(
    "/api/auth/phone/verify",
    limiter,
    asyncRoute(async (req, res) => {
      const { requestId, code } = z
        .object({
          requestId: z.string().uuid(),
          code: z.string().regex(/^\d{6}$/),
        })
        .parse(req.body);
      const c = otpChallenges.get(requestId);
      if (!c || c.expiresAt < Date.now())
        throw bad(401, "Kodning amal qiliş muddati tugagan. Yangi kod sörang.");
      c.attempts++;
      if (c.attempts > 5) {
        otpChallenges.delete(requestId);
        throw bad(429, "Urinışlar soni tügadi. Yangi kod sörang.");
      }
      if (!timingSafeEqual(c.digest, otpDigest(requestId, code)))
        throw bad(401, "Tasdiqlaş kodi notögri");
      otpChallenges.delete(requestId);
      let user = await prisma.user.findUnique({ where: { phone: c.phone } });
      if (!user)
        user = await prisma.user.create({
          data: {
            phone: c.phone,
            phoneVerifiedAt: new Date(),
            role: "student",
          },
        });
      else if (!user.phoneVerifiedAt)
        user = await prisma.user.update({
          where: { id: user.id },
          data: { phoneVerifiedAt: new Date() },
        });
      await setAuthCookie(res, {
        id: user.id,
        role: user.role,
        authVersion: 3,
      });
      await prisma.testSession.updateMany({
        where: { guestKey: req.guestKey, userId: null },
        data: { userId: user.id, guestKey: null },
      });
      res.json({ user: { id: user.id, phone: user.phone, role: user.role } });
    }),
  );
  // Legacy email/password endpoints deliberately disabled: phone is the only login method.
  app.post("/api/auth/login", (_req, res) =>
    res.status(410).json({ error: "Telefon raqami orqali kiring" }),
  );
  app.post("/api/auth/register", (_req, res) =>
    res.status(410).json({ error: "Telefon raqami orqali röyxatdan öting" }),
  );
  app.post(
    "/api/auth/logout",
    asyncRoute(async (req, res) => {
      await sessionSecurity.revoke(req.cookies[authCookie] || "");
      res.clearCookie(authCookie);
      res.json({ ok: true });
    }),
  );
  app.get(
    "/api/auth/me",
    asyncRoute(async (req, res) => {
      if (!req.identity) {
        res.json({ user: null });
        return;
      }
      const user = await prisma.user.findUnique({
        where: { id: req.identity.id },
        select: { id: true, phone: true, role: true, profile: true },
      });
      // Return the session's scoped role, not the database's staff role,
      // so a Telegram student session never appears to be an admin session.
      res.json({ user: user ? { ...user, role: req.identity.role } : null });
    }),
  );
  app.delete(
    "/api/auth/me",
    asyncRoute(async (req, res) => {
      const user = requireLogin(req);
 const account=await prisma.user.findUnique({where:{id:user.id},select:{role:true}})
 if(account?.role!=='student')throw bad(403,'Staff accounts require administrator-managed removal')
 if(await prisma.adminAuditLog.count({where:{actorId:user.id}}))throw bad(409,'Account retention requires administrator review')
      await prisma.$transaction(async (tx) => {
        await tx.telegramOtpChallenge.deleteMany({where:{userId:user.id}})
        await tx.testSession.deleteMany({ where: { userId: user.id } }); // cascades answers and recommendations
        await tx.consultationRequest.deleteMany({ where: { userId: user.id } });
        await tx.learningTask.deleteMany({where:{path:{userId:user.id}}})
        await tx.learningPath.deleteMany({ where: { userId: user.id } });
        await tx.user.delete({ where: { id: user.id } }); // cascades profile and saved programs
      });
      res.clearCookie(authCookie);
      res.json({ ok: true });
    }),
  );
}
