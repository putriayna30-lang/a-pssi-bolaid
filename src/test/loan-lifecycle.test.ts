import { describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

import { canPerformFederationLoanAction } from "@/lib/data-adapter";

describe("Federation loan lifecycle UI guards", () => {
  it("separates guardian consent from federation approval", () => {
    expect(canPerformFederationLoanAction("pending_guardian", "approve")).toBe(false);
    expect(canPerformFederationLoanAction("pending_guardian", "reject")).toBe(true);
    expect(canPerformFederationLoanAction("pending_asprov", "approve")).toBe(true);
    expect(canPerformFederationLoanAction("pending_asprov", "reject")).toBe(true);
    expect(canPerformFederationLoanAction("approved", "approve")).toBe(false);
    expect(canPerformFederationLoanAction("completed", "reject")).toBe(false);
  });

  it("allows completion only for an approved active loan", () => {
    expect(canPerformFederationLoanAction("approved", "complete")).toBe(true);
    expect(canPerformFederationLoanAction("pending_guardian", "complete")).toBe(false);
    expect(canPerformFederationLoanAction("recalled", "complete")).toBe(false);
    expect(canPerformFederationLoanAction("completed", "complete")).toBe(false);
  });
});
