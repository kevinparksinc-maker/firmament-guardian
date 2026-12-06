import { NOT_ADMIN_ERR_MSG, UNAUTHED_ERR_MSG } from '@shared/const';
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import type { TrpcContext } from "./context";
import { clientKey, takeAiBudget } from "./security";

const t = initTRPC.context<TrpcContext>().create({
  transformer: superjson,
});

const enforceAiBudget = t.middleware(async ({ ctx, next }) => {
  const req = ctx.req;
  const hasRealRequest = Boolean(req && (req.ip || req.socket?.remoteAddress));
  if (hasRealRequest && req) {
    const budget = takeAiBudget({
      ip: clientKey(req),
      userId: ctx.user?.id ?? null,
    });
    if (!budget.allowed) {
      throw new TRPCError({
        code: "TOO_MANY_REQUESTS",
        message: budget.message,
      });
    }
  }
  return next();
});

export const router = t.router;
export const publicProcedure = t.procedure;
export const aiProcedure = publicProcedure.use(enforceAiBudget);

const requireUser = t.middleware(async opts => {
  const { ctx, next } = opts;

  if (ctx.authError) throw ctx.authError;
  if (!ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  }

  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

export const protectedProcedure = t.procedure.use(requireUser);

export const adminProcedure = t.procedure.use(
  t.middleware(async opts => {
    const { ctx, next } = opts;

    if (ctx.authError) throw ctx.authError;
    if (!ctx.user || ctx.user.role !== 'admin') {
      throw new TRPCError({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
    }

    return next({
      ctx: {
        ...ctx,
        user: ctx.user,
      },
    });
  }),
);
