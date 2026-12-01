import { hasPermission, type Permission } from "@/lib/permissions";
import {
  getSessionContext,
  type SessionCharacter,
  type SessionContext,
} from "@/lib/session";

export class PermissionDeniedError extends Error {
  readonly permission: Permission;

  constructor(permission: Permission) {
    super(`Hiányzó jogosultság: ${permission}`);
    this.name = "PermissionDeniedError";
    this.permission = permission;
  }
}

export type AuthorizedContext = SessionContext & {
  character: SessionCharacter;
};

export type ActionAuthorization =
  { ok: true; context: AuthorizedContext } | { ok: false; error: string };

/** Szerveroldali védelem oldalakhoz és server actionökhoz. */
export async function authorizeAction(
  permission: Permission,
): Promise<ActionAuthorization> {
  const context = await getSessionContext();

  if (!context) {
    return {
      ok: false,
      error: "Lejárt a munkamenet. Jelentkezz be újra.",
    };
  }

  if (!context.character) {
    return {
      ok: false,
      error: "Nincs aktív karaktered. Előbb hozz létre egyet.",
    };
  }

  if (!hasPermission(context.character.rank, permission)) {
    return {
      ok: false,
      error: "Nincs jogosultságod ehhez a művelethez.",
    };
  }

  return {
    ok: true,
    context: context as AuthorizedContext,
  };
}
