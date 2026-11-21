import type {
  Express,
  NextFunction,
  Request,
  Response,
  RequestHandler,
} from "express";
import type { PrismaClient } from "../../generated/client/index.js";
export type Claims = { id: string; role: string; authVersion: 3 };
export type ApiRequest = Request & { identity?: Claims; guestKey?: string };
export type AsyncRoute = (
  fn: (req: ApiRequest, res: Response, next: NextFunction) => Promise<unknown>,
) => RequestHandler;
export interface RouteContext {
  app: Express;
  prisma: PrismaClient;
  env: NodeJS.ProcessEnv;
  jwtSecret: string;
  authCookie: string;
  sessionSecurity: ReturnType<
    typeof import("../security/sessions").createSessionSecurity
  >;
  limiter: RequestHandler;
  asyncRoute: AsyncRoute;
  bad: (code?: number, message?: string) => Error & { status: number };
  requireLogin: (req: ApiRequest) => Claims;
  requireAdmin: (req: ApiRequest) => Claims;
  requireSuperAdmin: (req: ApiRequest) => Claims;
  setAuthCookie: (res: Response, payload: Claims) => Promise<void>;
  audit: (actorId: string, action: string, entityId?: string) => Promise<void>;
  isCurrentBSTProgram: (p: {
    institution: { nameUz: string };
    specialty: { slug: string };
    eligibleAfter: string;
  }) => boolean;
}
