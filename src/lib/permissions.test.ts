import { describe, expect, it } from "vitest";

import {
  canAssignRank,
  canCommentOnCase,
  canDeleteCase,
  canEditCase,
  canManageDutyFor,
  canModerateNote,
  hasPermission,
  type ActorLike,
  type RankLike,
} from "@/lib/permissions";
import { DEFAULT_RANKS, RANK_NAMES } from "@/lib/ranks";

function rank(name: (typeof RANK_NAMES)[keyof typeof RANK_NAMES]): RankLike {
  const definition = DEFAULT_RANKS.find((item) => item.name === name);
  if (!definition) throw new Error(`Unknown rank: ${name}`);
  return { id: definition.name, ...definition };
}

function actor(
  rankName: Parameters<typeof rank>[0],
  characterId = "actor",
): ActorLike {
  return { characterId, rank: rank(rankName) };
}

describe("hasPermission", () => {
  it("a Chief minden jogosultsággal rendelkezik", () => {
    expect(hasPermission(rank(RANK_NAMES.CHIEF), "RANK_ASSIGN")).toBe(true);
    expect(hasPermission(rank(RANK_NAMES.CHIEF), "ACCOUNT_DELETE")).toBe(true);
  });

  it("a Detective nem oszthat rangot és nem szerkeszthet más aktát", () => {
    expect(hasPermission(rank(RANK_NAMES.DETECTIVE), "RANK_ASSIGN")).toBe(
      false,
    );
    expect(hasPermission(rank(RANK_NAMES.DETECTIVE), "CASE_EDIT_ANY")).toBe(
      false,
    );
  });

  it("hiányzó rangra hamis", () => {
    expect(hasPermission(null, "DUTY_SELF")).toBe(false);
  });
});

describe("canAssignRank", () => {
  it("a Chief kioszthat rangot alacsonyabb rangúnak", () => {
    const result = canAssignRank(
      actor(RANK_NAMES.CHIEF),
      { characterId: "target", rank: rank(RANK_NAMES.DETECTIVE) },
      rank(RANK_NAMES.CAPTAIN),
    );
    expect(result).toEqual({ ok: true });
  });

  it("a Captain nem oszthat ki Chief rangot", () => {
    const result = canAssignRank(
      actor(RANK_NAMES.CAPTAIN),
      { characterId: "target", rank: rank(RANK_NAMES.SERGEANT) },
      rank(RANK_NAMES.CHIEF),
    );
    expect(result).toEqual({ ok: false, reason: "RANK_NOT_LOWER" });
  });

  it("a Sergeant nem rendelkezik RANK_ASSIGN joggal", () => {
    const result = canAssignRank(
      actor(RANK_NAMES.SERGEANT),
      { characterId: "target", rank: rank(RANK_NAMES.DETECTIVE) },
      rank(RANK_NAMES.PROBATIONARY),
    );
    expect(result).toEqual({ ok: false, reason: "MISSING_PERMISSION" });
  });

  it("saját magát senki nem módosíthatja", () => {
    const result = canAssignRank(
      actor(RANK_NAMES.CHIEF, "same"),
      { characterId: "same", rank: rank(RANK_NAMES.DETECTIVE) },
      rank(RANK_NAMES.PROBATIONARY),
    );
    expect(result).toEqual({ ok: false, reason: "SELF_CHANGE" });
  });

  it("egyenlő rangút nem lehet módosítani", () => {
    const result = canAssignRank(
      actor(RANK_NAMES.CAPTAIN),
      { characterId: "target", rank: rank(RANK_NAMES.CAPTAIN) },
      rank(RANK_NAMES.DETECTIVE),
    );
    expect(result).toEqual({ ok: false, reason: "TARGET_NOT_LOWER" });
  });
});

describe("canEditCase", () => {
  it("mindenki szerkesztheti a saját aktáját", () => {
    expect(canEditCase(actor(RANK_NAMES.PROBATIONARY), "actor")).toBe(true);
  });

  it("mások aktáját csak CASE_EDIT_ANY joggal lehet szerkeszteni", () => {
    expect(canEditCase(actor(RANK_NAMES.DETECTIVE), "other")).toBe(false);
    expect(canEditCase(actor(RANK_NAMES.SERGEANT), "other")).toBe(true);
  });
});

describe("canCommentOnCase", () => {
  it("a létrehozó és a hozzárendelt nyomozó írhat megjegyzést", () => {
    expect(
      canCommentOnCase(actor(RANK_NAMES.DETECTIVE, "creator"), "creator", []),
    ).toBe(true);
    expect(
      canCommentOnCase(actor(RANK_NAMES.PROBATIONARY, "assignee"), "creator", [
        "assignee",
      ]),
    ).toBe(true);
  });

  it("a CASE_EDIT_ANY jog nélküli, nem érintett nyomozó nem írhat", () => {
    expect(
      canCommentOnCase(actor(RANK_NAMES.DETECTIVE, "outsider"), "creator", [
        "assignee",
      ]),
    ).toBe(false);
  });

  it("a vezető bármely aktához írhat", () => {
    expect(
      canCommentOnCase(actor(RANK_NAMES.SERGEANT, "leader"), "creator", []),
    ).toBe(true);
  });
});

describe("canDeleteCase és canModerateNote", () => {
  it("aktát csak CASE_DELETE joggal lehet törölni", () => {
    expect(canDeleteCase(actor(RANK_NAMES.CHIEF))).toBe(true);
    expect(canDeleteCase(actor(RANK_NAMES.CAPTAIN))).toBe(false);
  });

  it("a saját megjegyzést bárki törölheti, másét csak vezető", () => {
    expect(canModerateNote(actor(RANK_NAMES.DETECTIVE, "me"), "me")).toBe(true);
    expect(canModerateNote(actor(RANK_NAMES.DETECTIVE, "me"), "other")).toBe(
      false,
    );
    expect(canModerateNote(actor(RANK_NAMES.SERGEANT, "me"), "other")).toBe(
      true,
    );
  });
});

describe("canManageDutyFor", () => {
  it("a Captain kidutyztathat egy Sergeantet", () => {
    expect(
      canManageDutyFor(actor(RANK_NAMES.CAPTAIN), {
        characterId: "target",
        rank: rank(RANK_NAMES.SERGEANT),
      }),
    ).toBe(true);
  });

  it("a Sergeant nem zárhatja le a Captain duty-ját", () => {
    expect(
      canManageDutyFor(actor(RANK_NAMES.SERGEANT), {
        characterId: "target",
        rank: rank(RANK_NAMES.CAPTAIN),
      }),
    ).toBe(false);
  });

  it("a Detective nem kezelhet más duty-t", () => {
    expect(
      canManageDutyFor(actor(RANK_NAMES.DETECTIVE), {
        characterId: "target",
        rank: rank(RANK_NAMES.PROBATIONARY),
      }),
    ).toBe(false);
  });
});
