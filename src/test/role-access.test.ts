import { describe, expect, it } from "vitest";
import { activeAssignedRoles, canSelectRole, rolesForRoute } from "@/lib/role-access";
import type { RoleKey } from "@/lib/boladid-data";

const testingRoles: RoleKey[] = ["player", "parent", "coach", "academy", "competition", "apssi", "pssi", "referee", "scout", "admin"];

describe("Live admin workspace testing", () => {
  it.each(testingRoles)("allows the explicitly assigned %s workspace", (role) => {
    expect(canSelectRole(testingRoles, role)).toBe(true);
  });
  it("never grants unassigned roles merely because the account is admin", () => {
    expect(canSelectRole(["admin"], "referee")).toBe(false);
  });
  it("keeps club/EPA disabled even if assigned", () => {
    expect(canSelectRole([...testingRoles, "club"], "club")).toBe(false);
    expect(activeAssignedRoles([...testingRoles, "club"])).toHaveLength(10);
    expect(rolesForRoute([...testingRoles, "club"], "/app/club")).toEqual([]);
  });
  it("offers assigned referee-capable roles without bypassing the active player role", () => {
    expect(rolesForRoute(testingRoles, "/app/referee/")).toEqual(["competition", "pssi", "referee"]);
    expect(rolesForRoute(["player", "admin"], "/app/referee")).toEqual([]);
  });
  it("does not allow ordinary players to select admin", () => {
    expect(canSelectRole(["player"], "admin")).toBe(false);
  });
});