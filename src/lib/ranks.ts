import type { Permission } from "@/lib/permissions";

/**
 * Az öt alaprang a terv 5. fejezetének jogosultsági mátrixa szerint.
 * A seed és a tesztek is ezt használják, így egy helyen van az igazság.
 */
export type RankDefinition = {
  name: string;
  level: number;
  permissions: Permission[];
  isSystem: boolean;
};

export const RANK_NAMES = {
  CHIEF: "Chief Of CID",
  CAPTAIN: "Detective Captain",
  SERGEANT: "Detective Sergeant",
  DETECTIVE: "Detective",
  PROBATIONARY: "Probationary Detective",
} as const;

const ALL_PERMISSIONS: Permission[] = [
  "DUTY_SELF",
  "CASE_CREATE",
  "CASE_EDIT_ANY",
  "CASE_DELETE",
  "DUTY_MANAGE_OTHERS",
  "RANK_ASSIGN",
  "AUDIT_VIEW",
  "ACCOUNT_DELETE",
];

export const DEFAULT_RANKS: RankDefinition[] = [
  {
    name: RANK_NAMES.CHIEF,
    level: 100,
    permissions: ALL_PERMISSIONS,
    isSystem: true,
  },
  {
    name: RANK_NAMES.CAPTAIN,
    level: 80,
    permissions: [
      "DUTY_SELF",
      "CASE_CREATE",
      "CASE_EDIT_ANY",
      "DUTY_MANAGE_OTHERS",
      "RANK_ASSIGN",
      "AUDIT_VIEW",
    ],
    isSystem: true,
  },
  {
    name: RANK_NAMES.SERGEANT,
    level: 60,
    permissions: [
      "DUTY_SELF",
      "CASE_CREATE",
      "CASE_EDIT_ANY",
      "DUTY_MANAGE_OTHERS",
    ],
    isSystem: true,
  },
  {
    name: RANK_NAMES.DETECTIVE,
    level: 40,
    permissions: ["DUTY_SELF", "CASE_CREATE"],
    isSystem: true,
  },
  {
    name: RANK_NAMES.PROBATIONARY,
    level: 20,
    permissions: ["DUTY_SELF", "CASE_CREATE"],
    isSystem: true,
  },
];
