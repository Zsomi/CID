# Megvalósítási állapot

Utolsó frissítés: 2026. december 1.

Jelölés: ✅ kész · 🟡 részben kész · ⬜ nincs kész · 🔄 a tervtől eltérő
megoldás

## Ellátott minőségi kapuk

| Kapu                                     | Állapot                                                             |
| ---------------------------------------- | ------------------------------------------------------------------- |
| `npm run lint`                           | ✅ tiszta                                                           |
| `npm run typecheck`                      | ✅ tiszta                                                           |
| `npm run test`                           | ✅ 29 teszt (jogosultságok, duty, rate limit)                       |
| `npm run build`                          | ✅ éles build                                                       |
| Manuális oldalpróba (session cookie-val) | ✅ dashboard, cases, cases/[id], duty, ranks, audit, profile, intel |
| Playwright smoke                         | ✅ 2 teszt helyben lefutott                                         |
| Valódi Discord belépés                   | ⬜ OAuth kulcsok hiányában még nem tesztelt                         |

## Phase 0 – Alapok

| #    | Feladat                                | Állapot | Megjegyzés                                               |
| ---- | -------------------------------------- | ------- | -------------------------------------------------------- |
| T-01 | Next.js + TypeScript, ESLint, Prettier | ✅      | Next 16.4, React 19, TS 5.9                              |
| T-02 | Docker Compose + `.env`                | 🔄      | Docker helyett Prisma Dev; `.env.example` kész           |
| T-03 | Prisma séma + első migráció            | ✅      | 12 modell, részleges duty-index kézzel a migrációban     |
| T-04 | CI: lint, typecheck, tesztek           | ✅      | `.github/workflows/ci.yml` (build + Playwright smoke is) |
| T-05 | Tailwind + shadcn/ui, CID téma         | ✅      | A régi paletta tokeneken, sötét téma                     |

## Phase 1 – MVP

### E1 – Discord belépés

| #    | Feladat                      | Állapot | Megjegyzés                                                                |
| ---- | ---------------------------- | ------- | ------------------------------------------------------------------------- |
| T-06 | Auth.js Discord + DB session | ✅      | `src/lib/auth.ts`; élesben még nem próbált                                |
| T-07 | IC karakter első belépéskor  | 🟡      | Létrehozás kész (`/welcome`, `/profile` új karakter); karakterváltás kész |
| T-08 | Tulajdonos-seed env-ből      | ✅      | seed + első belépéskori bootstrap                                         |

### E2 – Rangok és jogosultságok

| #    | Feladat                             | Állapot | Megjegyzés                                                     |
| ---- | ----------------------------------- | ------- | -------------------------------------------------------------- |
| T-09 | Rank + Permission, 5 alaprang       | ✅      | `prisma/seed.ts`, `src/lib/ranks.ts`                           |
| T-10 | Szerveroldali `requirePermission()` | 🔄      | `authorizeAction` minden server actionben (middleware helyett) |
| T-11 | Jogosultság szerinti menü/gombok    | ✅      | `AppShell` és oldalszintű ellenőrzés                           |

### E3 – Akták alap

| #    | Feladat                          | Állapot | Megjegyzés                                     |
| ---- | -------------------------------- | ------- | ---------------------------------------------- |
| T-12 | Case CRUD + Zod                  | ✅      | Létrehozás, szerkesztés, törlés, státuszváltás |
| T-13 | Lista, keresés, prioritás szűrés | ✅      | Lista + keresés + prioritás szűrő              |
| T-14 | Akta létrehozó/szerkesztő űrlap  | ✅      | Létrehozó + szerkesztő űrlap                   |

### E4 – Akták bővítése

| #    | Feladat                         | Állapot | Megjegyzés                                   |
| ---- | ------------------------------- | ------- | -------------------------------------------- |
| T-15 | Státusz + előzmények            | ✅      | Státuszváltás + audit; státusz-előzmények UI |
| T-16 | Nyomozók hozzárendelése         | ✅      | `CaseAssignee` UI a `/cases/[id]` oldalon    |
| T-17 | Megjegyzések, bizonyíték-linkek | ✅      | `CaseNote` + felirat/bizonyíték-link UI      |
| T-18 | Gyanúsítottak külön entitásként | ⬜      | Jelenleg szabad szöveges mező                |

### E5 – Duty alap

| #    | Feladat                                | Állapot | Megjegyzés                                 |
| ---- | -------------------------------------- | ------- | ------------------------------------------ |
| T-19 | DutySession, szerveroldali start/stop  | ✅      | Részleges egyedi index + tranzakciós audit |
| T-20 | Élő számláló a szerver `startedAt`-ből | ✅      | `DutyTimer` (kliens, 1 mp-es frissítés)    |
| T-21 | Szolgálati napló és összegzés          | ✅      | 7 / 30 napos és teljes összeg              |

### E6 – Vezetői duty-kezelés

| #    | Feladat                       | Állapot | Megjegyzés                                               |
| ---- | ----------------------------- | ------- | -------------------------------------------------------- |
| T-22 | Mások kidutyztatása           | ✅      | Vezetői panel (`/duty` táblázat, lezárás/kidutyztatás)   |
| T-23 | Heti összesítő karakterenként | ✅      | Vezetői panel: csapat 7/30 napos + per-karacter 7/30 nap |

### E7 – Rangkiosztás és audit

| #    | Feladat               | Állapot | Megjegyzés                                                 |
| ---- | --------------------- | ------- | ---------------------------------------------------------- |
| T-24 | Rangkiosztó felület   | 🟡      | Meglévő rang kiosztása kész; egyedi rang létrehozása nincs |
| T-25 | Ranglépési szabály    | ✅      | Szigorítás: csak alacsonyabb cél és alacsonyabb új rang    |
| T-26 | AuditLog + megtekintő | ✅      | Legutóbbi 100 bejegyzés, `AUDIT_VIEW` joggal               |

### E8 – Saját profil

| #    | Feladat                              | Állapot | Megjegyzés                                                   |
| ---- | ------------------------------------ | ------- | ------------------------------------------------------------ |
| T-27 | Profil, karakter archiválása/törlése | ✅      | Archiválás, törlés, karakterváltás, új karakter, fiók törlés |

### E9 – Szabályzat

| #    | Feladat                     | Állapot | Megjegyzés                 |
| ---- | --------------------------- | ------- | -------------------------- |
| T-28 | Feladatlista + rangleírások | ✅      | `/intel`, a régi szöveggel |

## Phase 2 – Minőség és kiadás

| #    | Feladat                               | Állapot | Megjegyzés                                                         |
| ---- | ------------------------------------- | ------- | ------------------------------------------------------------------ |
| T-29 | Rate limit, biztonsági fejlécek, CSRF | ✅      | Proxy CSP + auth rate limit; CSP/rate limit                        |
| T-30 | Egységtesztek                         | ✅      | 29 teszt: RBAC + duty + rate limit                                 |
| T-31 | Playwright E2E                        | ✅      | 2 smoke teszt (login, védett átirányítás); teljes folyamat később  |
| T-32 | Régi localStorage export/import       | ⬜      | Nyitott kérdés: kell-e egyáltalán                                  |
| T-33 | Deploy, HTTPS, napi mentés            | 🟡      | Dokumentáció + scriptok kész (`docs/uzemeltetes.md`); deploy valós |
| T-34 | README és üzemeltetési leírás         | ✅      | README + `docs/uzemeltetes.md`, backup/restore scriptok            |

## Ismert hiányosságok

- Nincs valódi Discord belépéssel végzett próba (nincsenek OAuth kulcsok).
- Nincs akta szerkesztés/törlés, akta-megjegyzés, nyomozó-hozzárendelés – **kész**.
- Nincs karakterváltó felület és fióktörlés – **kész**.
- Nincs vezetői duty-kezelő felület (mások lezárása/kidutyztatása) – **kész**.
- Nincs csapatstatisztika és rangonkénti létszám – **kész (7/30 napos csapat)**.
- Nincs CSP, rate limit, biztonsági fejléc-csomag – **kész** (proxy + next.config).
- Nincs éles deploy és mentési eljárás – **dokumentálva** (`docs/uzemeltetes.md`).

## Következő mérföldkő javaslata

1. Discord OAuth kulcsok + valódi belépés tesztelése.
2. Biztonsági review (CSP, rate limit) – a proxy szintűk kész; figyel a nonce-injekcióra.
3. Deploy és mentés (T-33) valós környezetben.
4. Akta szerkesztés és státusz-előzmények (E3/E4 maradék), akkor a Vezetői panel.
5. E4/T-18: gyanúsítottak külön entitásként, E8/T-27 maradék.

A feladatlista szerint most az Akta szerkesztés utáni státusz-előzmények UI és a
vezetői heti-csoportösszeg/ranglétszám elkészült ebben a körben.
