/**
 * Tiszta jogosultsági logika (terv 5. fejezet).
 *
 * Ez a modul szándékosan nem importál Prismát, Next.js-t vagy sessiont, így
 * egységteszttel lefedhető, és ugyanaz a szabály fut a szerveren és a
 * felületen (menü/gombok elrejtése).
 */

export const PERMISSIONS = [
  "DUTY_SELF",
  "CASE_CREATE",
  "CASE_EDIT_ANY",
  "CASE_DELETE",
  "DUTY_MANAGE_OTHERS",
  "RANK_ASSIGN",
  "AUDIT_VIEW",
  "ACCOUNT_DELETE",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const PERMISSION_LABELS: Record<Permission, string> = {
  DUTY_SELF: "Saját duty",
  CASE_CREATE: "Akta létrehozása",
  CASE_EDIT_ANY: "Mások aktáinak szerkesztése",
  CASE_DELETE: "Akta törlése",
  DUTY_MANAGE_OTHERS: "Mások kidutyztatása",
  RANK_ASSIGN: "Rang kiosztása",
  AUDIT_VIEW: "Audit napló megtekintése",
  ACCOUNT_DELETE: "Fiók törlése",
};

export type RankLike = {
  id: string;
  name: string;
  level: number;
  permissions: readonly Permission[];
};

export type ActorLike = {
  characterId: string;
  rank: RankLike;
};

export type TargetLike = {
  characterId: string;
  rank: RankLike;
};

export function hasPermission(
  rank: RankLike | null | undefined,
  permission: Permission,
): boolean {
  return rank?.permissions.includes(permission) ?? false;
}

export function hasAnyPermission(
  rank: RankLike | null | undefined,
  permissions: readonly Permission[],
): boolean {
  return permissions.some((permission) => hasPermission(rank, permission));
}

export function canEditCase(
  actor: ActorLike,
  caseCreatedById: string,
): boolean {
  if (actor.characterId === caseCreatedById) return true;
  return hasPermission(actor.rank, "CASE_EDIT_ANY");
}

/**
 * Megjegyzést az akta létrehozója, a hozzárendelt nyomozók, illetve
 * CASE_EDIT_ANY joggal rendelkező vezetők írhatnak.
 */
export function canCommentOnCase(
  actor: ActorLike,
  caseCreatedById: string,
  assigneeIds: readonly string[],
): boolean {
  if (hasPermission(actor.rank, "CASE_EDIT_ANY")) return true;
  if (actor.characterId === caseCreatedById) return true;
  return assigneeIds.includes(actor.characterId);
}

/** Akta törlése csak CASE_DELETE joggal (Chief Of CID). */
export function canDeleteCase(actor: ActorLike): boolean {
  return hasPermission(actor.rank, "CASE_DELETE");
}

/** Saját megjegyzés, vagy CASE_EDIT_ANY joggal bármelyik megjegyzés törölhető. */
export function canModerateNote(actor: ActorLike, authorId: string): boolean {
  if (actor.characterId === authorId) return true;
  return hasPermission(actor.rank, "CASE_EDIT_ANY");
}

export type RankChangeError =
  "MISSING_PERMISSION" | "SELF_CHANGE" | "TARGET_NOT_LOWER" | "RANK_NOT_LOWER";

export type RankChangeCheck =
  { ok: true } | { ok: false; reason: RankChangeError };

/**
 * Rang kiosztásának szabálya (T-25):
 * - a módosítónak RANK_ASSIGN joga kell legyen,
 * - saját magát nem módosíthatja,
 * - csak nálánál alacsonyabb rangú karaktert módosíthat,
 * - a legmagasabb rangú vezető a saját rangját is kioszthatja alacsonyabb
 *   rangú karakternek.
 */
export function canAssignRank(
  actor: ActorLike,
  target: TargetLike,
  nextRank: RankLike,
  allowSameRank = false,
): RankChangeCheck {
  if (!hasPermission(actor.rank, "RANK_ASSIGN")) {
    return { ok: false, reason: "MISSING_PERMISSION" };
  }
  if (actor.characterId === target.characterId) {
    return { ok: false, reason: "SELF_CHANGE" };
  }
  if (target.rank.level >= actor.rank.level) {
    return { ok: false, reason: "TARGET_NOT_LOWER" };
  }
  if (
    nextRank.level > actor.rank.level ||
    (nextRank.level === actor.rank.level && !allowSameRank)
  ) {
    return { ok: false, reason: "RANK_NOT_LOWER" };
  }
  return { ok: true };
}

/**
 * Mások duty-jának kezelése. A terv csak a jogosultságot rögzíti; itt
 * szigorításként szerepel, hogy csak alacsonyabb rangút lehet kidutyztatni,
 * különben egy Sergeant egy Captaint is lezárhatna.
 */
export function canManageDutyFor(
  actor: ActorLike,
  target: TargetLike,
): boolean {
  if (!hasPermission(actor.rank, "DUTY_MANAGE_OTHERS")) return false;
  if (actor.characterId === target.characterId) return false;
  return actor.rank.level > target.rank.level;
}

export function rankChangeErrorMessage(reason: RankChangeError): string {
  switch (reason) {
    case "MISSING_PERMISSION":
      return "Nincs jogosultságod rangot kiosztani.";
    case "SELF_CHANGE":
      return "A saját rangodat nem módosíthatod.";
    case "TARGET_NOT_LOWER":
      return "Csak nálad alacsonyabb rangú karaktert módosíthatsz.";
    case "RANK_NOT_LOWER":
      return "Csak nálad alacsonyabb rangot oszthatsz ki.";
  }
}
