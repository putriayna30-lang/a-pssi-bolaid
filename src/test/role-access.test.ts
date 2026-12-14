import { describe, expect, it, vi } from "vitest";
import { activeAssignedRoles, canSelectRole, rolesForRoute } from "@/lib/role-access";
import type { RoleKey } from "@/lib/boladid-data";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

import { extractInitials } from "@/components/boladid/role-context";

const testingRoles: RoleKey[] = [
  "player",
  "parent",
  "coach",
  "academy",
  "competition",
  "apssi",
  "pssi",
  "referee",
  "scout",
  "admin",
];

describe("Live admin workspace testing", () => {
  it.each(testingRoles)("allows the explicitly assigned %s workspace", (role) => {
    expect(canSelectRole(testingRoles, role)).toBe(true);
  });
  it("never grants unassigned roles merely because the account is admin", () => {
    expect(canSelectRole(["admin"], "referee")).toBe(false);
  });
  it("allows clubs to register for tournaments without opening the EPA workspace", () => {
    expect(canSelectRole([...testingRoles, "club"], "club")).toBe(true);
    expect(activeAssignedRoles([...testingRoles, "club"])).toHaveLength(11);
    expect(rolesForRoute(["club"], "/app/tournament-registration")).toEqual(["club"]);
    expect(rolesForRoute(["club"], "/app/club")).toEqual([]);
    expect(rolesForRoute(["club"], "/app/competition")).toEqual([]);
  });
  it("keeps academy participation separate from the organizer console", () => {
    expect(rolesForRoute(["academy"], "/app/tournament-registration")).toEqual([]);
    expect(rolesForRoute(["academy"], "/app/competition")).toEqual([]);
  });
  it("offers assigned referee-capable roles without bypassing the active player role", () => {
    expect(rolesForRoute(testingRoles, "/app/referee/")).toEqual([
      "competition",
      "pssi",
      "referee",
    ]);
    expect(rolesForRoute(["player", "admin"], "/app/referee")).toEqual([]);
  });
  it("does not allow ordinary players to select admin", () => {
    expect(canSelectRole(["player"], "admin")).toBe(false);
  });
  it("allows explicitly assigned federation roles to open the federal admin loan queue", () => {
    expect(rolesForRoute(["apssi"], "/app/admin")).toEqual(["apssi"]);
    expect(rolesForRoute(["pssi"], "/app/admin")).toEqual(["pssi"]);
  });
});

describe("Workspace profile initials", () => {
  it("uses the first initials of a full name", () => {
    expect(extractInitials("Budi Santoso")).toBe("BS");
  });

  it("uses the first two characters for a single-word name or email", () => {
    expect(extractInitials("admin@pssi.id")).toBe("AD");
  });

  it("uses the neutral fallback for a missing name", () => {
    expect(extractInitials("  ")).toBe("ID");
    expect(extractInitials(null)).toBe("ID");
  });
});
