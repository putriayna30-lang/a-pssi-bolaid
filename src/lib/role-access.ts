import { roles, type RoleKey } from "./boladid-data";

// Workspace selection never grants database permissions or changes identity.
export function activeAssignedRoles(assigned: readonly RoleKey[]): RoleKey[] {
  return [...new Set(assigned)].filter((key) => !roles[key].inactive);
}

export function canSelectRole(assigned: readonly RoleKey[], role: RoleKey): boolean {
  return activeAssignedRoles(assigned).includes(role);
}

export const roleRoutePermissions: Record<RoleKey, string[]> = {
  player: [
    "/app",
    "/app/football-id",
    "/app/journey",
    "/app/passport",
    "/app/discover",
    "/app/inbox",
    "/app/finance",
    "/app/settings",
  ],
  parent: [
    "/app",
    "/app/football-id",
    "/app/journey",
    "/app/inbox",
    "/app/finance",
    "/app/settings",
  ],
  coach: [
    "/app",
    "/app/team",
    "/app/education",
    "/app/analytics",
    "/app/discover",
    "/app/inbox",
    "/app/finance",
    "/app/settings",
  ],
  academy: [
    "/app",
    "/app/academy",
    "/app/team",
    "/app/analytics",
    "/app/finance",
    "/app/inbox",
    "/app/settings",
  ],
  competition: [
    "/app",
    "/app/competition",
    "/app/referee",
    "/app/finance",
    "/app/inbox",
    "/app/settings",
  ],
  apssi: [
    "/app",
    "/app/review",
    "/app/education",
    "/app/analytics",
    "/app/admin",
    "/app/finance",
    "/app/inbox",
    "/app/settings",
  ],
  pssi: [
    "/app",
    "/app/review",
    "/app/education",
    "/app/competition",
    "/app/referee",
    "/app/analytics",
    "/app/admin",
    "/app/finance",
    "/app/inbox",
    "/app/settings",
  ],
  referee: ["/app", "/app/referee", "/app/inbox", "/app/finance", "/app/settings"],
  scout: ["/app", "/app/scout", "/app/analytics", "/app/discover", "/app/inbox", "/app/settings"],
  club: ["/app", "/app/tournament-registration"],
  admin: ["/app", "/app/admin", "/app/finance", "/app/inbox", "/app/settings"],
};

export function rolesForRoute(assigned: readonly RoleKey[], path: string): RoleKey[] {
  const normalized = path.replace(/\/+$/, "") || "/";
  return activeAssignedRoles(assigned).filter((key) =>
    roleRoutePermissions[key].includes(normalized),
  );
}
