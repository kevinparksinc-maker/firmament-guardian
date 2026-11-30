import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { User } from "../drizzle/schema";
import {
  assertAdminAuditAccess,
  buildPromptAuditReport,
  claimAdminAuditPasscode,
  getPromptAuditAuthStatus,
  resetPromptAuditAuthStateForTests,
  revokePromptAuditToken,
  unlockPromptAudit,
} from "./promptAudit";

function makeUser(role: "user" | "admin"): User {
  return {
    id: 1,
    openId: `test-${role}`,
    name: `Test ${role}`,
    email: `${role}@example.com`,
    passwordHash: null,
    loginMethod: "password",
    role,
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };
}

describe("admin prompt audit authentication & live leak checks", () => {
  const originalEnvPasscode = process.env.ADMIN_AUDIT_PASSCODE;

  beforeEach(() => {
    delete process.env.ADMIN_AUDIT_PASSCODE;
    resetPromptAuditAuthStateForTests();
  });

  afterEach(() => {
    if (originalEnvPasscode === undefined) {
      delete process.env.ADMIN_AUDIT_PASSCODE;
    } else {
      process.env.ADMIN_AUDIT_PASSCODE = originalEnvPasscode;
    }
    resetPromptAuditAuthStateForTests();
  });

  it("blocks anonymous and non-admin callers without a valid audit token", () => {
    expect(() => assertAdminAuditAccess(null, undefined)).toThrow(
      /Admin authentication is required/i
    );
    expect(() => assertAdminAuditAccess(makeUser("user"), "forged-token-12345678901234567890123456789012")).toThrow(
      /Admin authentication is required/i
    );
  });

  it("grants automatic access to signed-in admin accounts", () => {
    const admin = makeUser("admin");
    expect(() => assertAdminAuditAccess(admin, undefined)).not.toThrow();
    const status = getPromptAuditAuthStatus(admin);
    expect(status.authorized).toBe(true);
    expect(status.authorizedVia).toBe("admin-role");
  });

  it("supports one-time first-run claim, prevents re-claim, verifies unlock, and supports lock/revoke", () => {
    const initial = getPromptAuditAuthStatus(null);
    expect(initial.authorized).toBe(false);
    expect(initial.requiresFirstRunClaim).toBe(true);

    // Reject weak passcode
    expect(() => claimAdminAuditPasscode("short")).toThrow(/between 10 and 128/i);

    // Claim once
    const claimed = claimAdminAuditPasscode("ObservatoryAudit#2026");
    expect(claimed.token.length).toBeGreaterThanOrEqual(64);
    expect(() => assertAdminAuditAccess(null, claimed.token)).not.toThrow();

    // Prevent silent overwrite
    expect(() => claimAdminAuditPasscode("AnotherStrongPasscode#99")).toThrow(/already been claimed/i);

    // Wrong passcode rejected
    expect(() => unlockPromptAudit("WrongPasscode#2026")).toThrow(/Invalid admin passcode/i);

    // Valid unlock succeeds
    const unlocked = unlockPromptAudit("ObservatoryAudit#2026");
    expect(() => assertAdminAuditAccess(null, unlocked.token)).not.toThrow();

    // Lock / revoke immediately invalidates the token
    expect(revokePromptAuditToken(unlocked.token)).toEqual({ revoked: true });
    expect(() => assertAdminAuditAccess(null, unlocked.token)).toThrow(
      /Admin authentication is required/i
    );
  });

  it("prefers ADMIN_AUDIT_PASSCODE environment variable when configured", () => {
    process.env.ADMIN_AUDIT_PASSCODE = "ServerConfiguredSecret#2026";
    const status = getPromptAuditAuthStatus(null);
    expect(status.authMode).toBe("env-passcode");
    expect(status.requiresFirstRunClaim).toBe(false);

    expect(() => claimAdminAuditPasscode("AttemptClaim#2026")).toThrow(/already configured/i);
    expect(() => unlockPromptAudit("WrongSecret")).toThrow(/Invalid admin passcode/i);

    const session = unlockPromptAudit("ServerConfiguredSecret#2026");
    expect(() => assertAdminAuditAccess(null, session.token)).not.toThrow();
  });

  it("passes all live leak & specificity health checks across core directives and reading surfaces", () => {
    const report = buildPromptAuditReport();
    expect(report.summary.allChecksPassed).toBe(true);
    expect(report.summary.checksPassed).toBe(report.summary.checksTotal);
    expect(report.coreDirectives.length).toBeGreaterThanOrEqual(7);
    expect(report.readingSurfaces.length).toBeGreaterThanOrEqual(7);
    expect(report.automaticKillList.length).toBeGreaterThanOrEqual(10);

    // Ensure no sensitive env values or API key patterns ever appear in the report
    const serialized = JSON.stringify(report);
    expect(serialized).not.toContain("ADMIN_AUDIT_PASSCODE");
    expect(serialized).not.toContain("GEMINI_API_KEY");
    expect(serialized).not.toContain("GROQ_API_KEY");
  });
});
