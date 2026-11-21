import { z } from "zod";
import {
  randomUUID,
  randomInt,
  createHash,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { rateLimit } from "express-rate-limit";
import type { ApiRequest as R, RouteContext } from "./context";

export function registerTelegramRoutes(context: RouteContext) {
  const {
    app,
    prisma,
    env,
    jwtSecret,
    limiter,
    asyncRoute,
    bad,
    setAuthCookie,
  } = context;
  // Telegram bot -> web login handoff. Bot secrets never reach the browser.
  // The Telegram adapter must validate contact.user_id === message.from.id.
  const bridgeSecret = env.BST_BOT_BRIDGE_SECRET;
  const botIdentity = z.string().regex(/^\d{1,20}$/);
  const hashLink = (token: string) =>
    createHash("sha256").update(token).digest("hex");
  function requireBotBridge(req: R) {
    if (
      !bridgeSecret ||
      bridgeSecret.length < 32 ||
      bridgeSecret.includes("REPLACE_WITH_")
    )
      throw bad(503, "Telegram ulanishi sozlanmagan");
    const provided = req.header("x-bst-bot-secret") || "";
    const expectedHash = createHash("sha256").update(bridgeSecret).digest();
    const providedHash = createHash("sha256").update(provided).digest();
    if (!timingSafeEqual(expectedHash, providedHash))
      throw bad(401, "Botga ruxsat yo‘q");
  }
  // Admins sometimes use their own Telegram number to test the student journey
  // while developing locally. Keep their stored staff role, but ONLY permit the
  // student handoff from loopback and NEVER in NODE_ENV=production. A Telegram
  // handoff always receives a role=student cookie (not an admin cookie).
  function studentOnly(u: { role: string }, req: R) {
    if (u.role === "student") return;
    const fromLoopback = /^(127\.0\.0\.1|::1|::ffff:127\.0\.0\.1)$/.test(
      req.ip || "",
    );
    if (
      env.NODE_ENV !== "production" &&
      fromLoopback &&
      ["admin", "consultant"].includes(u.role)
    )
      return;
    throw bad(403, "Telegram arizalari faqat o‘quvchilar uchun");
  }
  async function issueHandoff(userId: string) {
    const token = randomBytes(32).toString("base64url");
    await prisma.telegramLoginTicket.deleteMany({
      where: { OR: [{ expiresAt: { lt: new Date() } }, { userId }] },
    });
    await prisma.telegramLoginTicket.create({
      data: {
        tokenHash: hashLink(token),
        userId,
        expiresAt: new Date(Date.now() + 5 * 60_000),
      },
    });
    return token;
  }
  // Telegram chat OTP: the bot receives the code over its private bridge and
  // delivers it in the same verified Telegram chat. Only the hash is persisted.
  const telegramOtpHash = (telegramId: string, code: string) =>
    createHash("sha256")
      .update(`${telegramId}:${code}:${jwtSecret}`)
      .digest("hex");
  const telegramOtpCode = z.string().regex(/^\d{6}$/);
  async function beginTelegramOtp(
    telegramId: string,
    phone: string,
    allowStaffReq?: R,
  ) {
    const byTelegram = await prisma.user.findUnique({ where: { telegramId } });
    if (byTelegram && byTelegram.phone !== phone)
      throw bad(409, "Bu Telegram profili boshqa raqamga bog‘langan");
    let user = await prisma.user.findUnique({ where: { phone } });
    if (user) {
      studentOnly(user, allowStaffReq!);
      if (user.telegramId && user.telegramId !== telegramId)
        throw bad(409, "Telefon boshqa Telegram profiliga bog‘langan");
    }
    const previous = await prisma.telegramOtpChallenge.findUnique({
      where: { telegramId },
    });
    const now = new Date();
    if (previous && now.getTime() - previous.issuedAt.getTime() < 60_000)
      throw bad(429, "Yangi kodni 60 soniyadan keyin so‘rang");
    if (user)
      user = await prisma.user.update({
        where: { id: user.id },
        data: { telegramId, phoneVerifiedAt: null },
      });
    else
      user = await prisma.user.create({
        data: { phone, telegramId, phoneVerifiedAt: null, role: "student" },
      });
    await prisma.telegramLoginTicket.deleteMany({ where: { userId: user.id } });
    const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
    await prisma.telegramOtpChallenge.upsert({
      where: { telegramId },
      update: {
        userId: user.id,
        codeHash: telegramOtpHash(telegramId, code),
        issuedAt: now,
        expiresAt: new Date(now.getTime() + 300_000),
        attempts: 0,
      },
      create: {
        telegramId,
        userId: user.id,
        codeHash: telegramOtpHash(telegramId, code),
        issuedAt: now,
        expiresAt: new Date(now.getTime() + 300_000),
      },
    });
    return code;
  }
  async function verifyTelegramOtp(
    telegramId: string,
    code: string,
    allowStaffReq?: R,
  ) {
    const challenge = await prisma.telegramOtpChallenge.findUnique({
      where: { telegramId },
    });
    const now = new Date();
    if (!challenge || challenge.expiresAt <= now || challenge.attempts >= 5)
      throw bad(401, "Kod eskirgan. /start orqali qayta boshlang.");
    const expected = createHash("sha256").update(challenge.codeHash).digest();
    const actual = createHash("sha256")
      .update(telegramOtpHash(telegramId, code))
      .digest();
    if (!timingSafeEqual(expected, actual)) {
      await prisma.telegramOtpChallenge.updateMany({
        where: {
          telegramId,
          codeHash: challenge.codeHash,
          attempts: { lt: 5 },
        },
        data: { attempts: { increment: 1 } },
      });
      throw bad(401, "Kod noto‘g‘ri. Qayta urinib ko‘ring.");
    }
    const removed = await prisma.telegramOtpChallenge.deleteMany({
      where: {
        telegramId,
        codeHash: challenge.codeHash,
        expiresAt: { gt: now },
        attempts: { lt: 5 },
      },
    });
    if (removed.count !== 1)
      throw bad(401, "Kod ishlatilgan. /start orqali qayta boshlang.");
    const user = await prisma.user.findUnique({
      where: { id: challenge.userId },
    });
    if (!user || user.telegramId !== telegramId)
      throw bad(401, "Telegram ma’lumotlari mos kelmadi");
    studentOnly(user, allowStaffReq!);
    await prisma.user.update({
      where: { id: user.id },
      data: { phoneVerifiedAt: now },
    });
    return { token: await issueHandoff(user.id), expiresIn: 300 };
  }
  app.post(
    "/api/telegram/bot/contact",
    limiter,
    asyncRoute(async (req, res) => {
      requireBotBridge(req);
      const { telegramId, phone } = z
        .object({
          telegramId: botIdentity,
          phone: z.string().regex(/^\+998\d{9}$/),
        })
        .parse(req.body);
      const code = await beginTelegramOtp(telegramId, phone, req);
      res.json({ ok: true, code, expiresIn: 300 });
    }),
  );
  app.post(
    "/api/telegram/bot/otp/verify",
    limiter,
    asyncRoute(async (req, res) => {
      requireBotBridge(req);
      const { telegramId, code } = z
        .object({ telegramId: botIdentity, code: telegramOtpCode })
        .parse(req.body);
      res.json(await verifyTelegramOtp(telegramId, code, req));
    }),
  );
  app.post(
    "/api/telegram/bot/handoff",
    limiter,
    asyncRoute(async (req, res) => {
      requireBotBridge(req);
      const { telegramId } = z
        .object({ telegramId: botIdentity })
        .parse(req.body);
      const user = await prisma.user.findUnique({ where: { telegramId } });
      if (!user || !user.phone || !user.phoneVerifiedAt)
        throw bad(401, "Avval Telegram OTP kodini tasdiqlang");
      studentOnly(user, req);
      res.json({ token: await issueHandoff(user.id), expiresIn: 300 });
    }),
  );
  // Telegram confirmation outbox. The existing aiogram process uses the bridge
  // secret to claim and acknowledge messages; the website never sees Telegram IDs.
  // A persisted queue survives bot restarts and makes application submission
  // independent from Telegram availability.
  const noticeLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 400,
    standardHeaders: "draft-7",
    legacyHeaders: false,
  });
  app.post(
    "/api/telegram/bot/notifications/claim",
    noticeLimiter,
    asyncRoute(async (req, res) => {
      requireBotBridge(req);
      const now = new Date();
      const stale = new Date(now.getTime() - 2 * 60_000);
      // Prevent an interrupted fifth attempt from remaining claimed forever.
      await prisma.telegramApplicationNotice.updateMany({
        where: {
          status: "sending",
          attempts: { gte: 5 },
          claimedAt: { lte: stale },
        },
        data: { status: "failed", claimedAt: null, claimToken: null },
      });
      for (let attempt = 0; attempt < 4; attempt++) {
        const row = await prisma.telegramApplicationNotice.findFirst({
          where: {
            attempts: { lt: 5 },
            OR: [
              { status: "pending", nextAttemptAt: { lte: now } },
              { status: "sending", claimedAt: { lte: stale } },
            ],
          },
          include: {
            application: { include: { program: true, session: true } },
          },
          orderBy: { createdAt: "asc" },
        });
        if (!row) {
          res.json({ notification: null });
          return;
        }
        const claimToken = randomUUID();
        const claimed = await prisma.telegramApplicationNotice.updateMany({
          where: { id: row.id, status: row.status, claimedAt: row.claimedAt },
          data: {
            status: "sending",
            claimedAt: now,
            claimToken,
            attempts: { increment: 1 },
          },
        });
        if (claimed.count !== 1) continue;
        res.json({
          notification: {
            id: row.id,
            claimToken,
            telegramId: row.telegramId,
            applicationId: row.applicationId,
            programNameUz: row.application.program.nameUz,
            programNameRu: row.application.program.nameRu,
            language: row.application.session.language,
          },
        });
        return;
      }
      res.json({ notification: null });
    }),
  );
  app.post(
    "/api/telegram/bot/notifications/ack",
    noticeLimiter,
    asyncRoute(async (req, res) => {
      requireBotBridge(req);
      const { id, claimToken, delivered } = z
        .object({
          id: z.string().min(10).max(80),
          claimToken: z.string().uuid(),
          delivered: z.boolean(),
        })
        .parse(req.body);
      const notice = await prisma.telegramApplicationNotice.findUnique({
        where: { id },
      });
      if (
        !notice ||
        notice.status !== "sending" ||
        notice.claimToken !== claimToken
      )
        throw bad(409, "Xabar navbati yangilangan");
      const failureStatus = notice.attempts >= 5 ? "failed" : "pending";
      const retryMs = Math.min(
        10 * 60_000,
        10_000 * Math.pow(3, Math.min(notice.attempts, 4)),
      );
      const updated = await prisma.telegramApplicationNotice.updateMany({
        where: { id, status: "sending", claimToken },
        data: {
          status: delivered ? "sent" : failureStatus,
          sentAt: delivered ? new Date() : null,
          claimedAt: null,
          claimToken: null,
          nextAttemptAt: delivered
            ? new Date()
            : new Date(Date.now() + retryMs),
        },
      });
      if (updated.count !== 1) throw bad(409, "Xabar navbati yangilangan");
      res.json({ ok: true });
    }),
  );

  app.post(
    "/api/telegram/consume",
    limiter,
    asyncRoute(async (req, res) => {
      const { token } = z
        .object({
          token: z
            .string()
            .min(40)
            .max(100)
            .regex(/^[A-Za-z0-9_-]+$/),
        })
        .parse(req.body);
      const now = new Date();
      const key = hashLink(token);
      const ticket = await prisma.telegramLoginTicket.findUnique({
        where: { tokenHash: key },
        include: { user: true },
      });
      if (!ticket || ticket.expiresAt <= now)
        throw bad(401, "Havola eskirgan. Telegram botdan yangisini oling.");
      studentOnly(ticket.user, req);
      // Single-use claim: a concurrent replay cannot consume the same token twice.
      const consumed = await prisma.telegramLoginTicket.deleteMany({
        where: { tokenHash: key, expiresAt: { gt: now } },
      });
      if (consumed.count !== 1) throw bad(401, "Havola allaqachon ishlatilgan");
      await setAuthCookie(res, {
        id: ticket.user.id,
        role: "student",
        authVersion: 3,
      });
      // Do not attach old anonymous tests from shared devices to a Telegram identity.
      res.json({
        ok: true,
        user: { id: ticket.user.id, phone: ticket.user.phone, role: "student" },
      });
    }),
  );
}
