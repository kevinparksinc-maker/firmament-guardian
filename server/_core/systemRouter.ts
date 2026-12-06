import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { notifyOwner } from "./notification";
import { getLLMProviderStatus } from "./llm";
import {
  assertAdminAuditAccess,
  buildPromptAuditReport,
  claimAdminAuditPasscode,
  getPromptAuditAuthStatus,
  revokePromptAuditToken,
  unlockPromptAudit,
} from "../promptAudit";
import { adminProcedure, publicProcedure, router } from "./trpc";

function assertDevOrAdmin(user: { role?: string | null } | null | undefined) {
  if (process.env.NODE_ENV !== "production") return;
  if (user?.role === "admin") return;
  throw new TRPCError({
    code: "FORBIDDEN",
    message: "Administrator authentication is required in production.",
  });
}

export const systemRouter = router({
  health: publicProcedure
    .input(
      z.object({
        timestamp: z.number().min(0, "timestamp cannot be negative"),
      })
    )
    .query(() => ({
      ok: true,
    })),

  providerStatus: publicProcedure.query(() => getLLMProviderStatus()),

  promptAuditStatus: publicProcedure
    .input(z.object({ adminToken: z.string().max(256).optional() }).optional())
    .query(({ ctx, input }) =>
      getPromptAuditAuthStatus(ctx.user, input?.adminToken)
    ),

  claimAdminAuditPasscode: publicProcedure
    .input(
      z.object({
        passcode: z
          .string()
          .min(10, "Passcode must be at least 10 characters.")
          .max(128, "Passcode is too long."),
      })
    )
    .mutation(({ ctx, input }) => claimAdminAuditPasscode(input.passcode, ctx.user)),

  unlockPromptAudit: publicProcedure
    .input(
      z.object({
        passcode: z.string().min(1, "Enter your admin passcode.").max(128),
      })
    )
    .mutation(({ input }) => unlockPromptAudit(input.passcode)),

  lockPromptAudit: publicProcedure
    .input(z.object({ adminToken: z.string().max(256).optional() }).optional())
    .mutation(({ input }) => revokePromptAuditToken(input?.adminToken)),

  promptAudit: publicProcedure
    .input(z.object({ adminToken: z.string().max(256).optional() }).optional())
    .query(({ ctx, input }) => {
      assertAdminAuditAccess(ctx.user, input?.adminToken);
      return buildPromptAuditReport();
    }),

  notifyOwner: adminProcedure
    .input(
      z.object({
        title: z.string().min(1, "title is required"),
        content: z.string().min(1, "content is required"),
      })
    )
    .mutation(async ({ input }) => {
      const delivered = await notifyOwner(input);
      return {
        success: delivered,
      } as const;
    }),
});
