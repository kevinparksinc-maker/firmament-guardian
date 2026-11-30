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
    .mutation(({ input }) => claimAdminAuditPasscode(input.passcode)),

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
