# CID – Nyomozati rendszer

Többfelhasználós nyomozati rendszer a BCSO Criminal Investigation Division
számára. A korábbi egyfájlos, `localStorage`-ra épülő `CID.html` helyett közös
adatbázis, szerveroldali jogosultság és megbízható szolgálati idő.

- **Keretrendszer:** Next.js 16 (App Router) + React 19 + TypeScript
- **Adatbázis:** PostgreSQL + Prisma 7 (driver adapterrel)
- **Belépés:** Auth.js v5 + Discord OAuth2 (`identify`), adatbázis-session
- **Validáció:** Zod
- **UI:** Tailwind CSS 4 + shadcn/ui, a régi CID sötét téma színeivel
- **Tesztek:** Vitest (egység) + Playwright (E2E)
- **Biztonság:** nonce-alapú CSP (proxy), auth rate limit, security headers,
  `/api/health` adatbázis-ellenőrzés

## Futtatott üzletek a MVP alatt

- **Angyalok (Fase 0–1):** auth + karakter + rangok + duty + dashboard.
- **Nyomozati akták:** létrehozás, szerkesztés, törlés, státuszkezelés,
  keresés, ügyszámszűrés, prioritás szűrő, akta részletes nézet
  (`/cases/[id]`), megjegyzések, bizonyíték-linkek, nyomozók hozzárendelése.
- **Duty:** önmagad start/stop, vezetői kidutyztatás és lezárás, csapat 7/30 napos
  összesítése, élő számláló.
- **Egyenletes profil:** karakterváltás, új IC karakter, karakterarchiválás,
  karakter törlés, fiók törlés, jogosultságok.
- **Audit:** az aktus-szintű és az új műveletek (megjegyzés, hozzárendelés,
  karakter, fiók) bekerülnek.

## Projektterv, terv, állapot

A projektterv: [`CID nyomozati rendszer – projektterv.md`](./CID%20nyomozati%20rendszer%20–%20projektterv.md)
A terv áttekintése: [`docs/projektterv-attekintes.md`](./docs/projektterv-attekintes.md)
Az elkészültség állapota: [`docs/allapot.md`](./docs/allapot.md)
Az üzemeltetési útmutató: [`docs/uzemeltetes.md`](./docs/uzemeltetes.md)

## Helyi futtatás (Docker nélkül)

A helyi adatbázis a **Prisma Dev** PGlite-alapú Postgres szervere, így nincs
szükség Dockerre vagy külön telepített PostgreSQL-re. Éles környezetben
természetesen valódi Postgres kell (lásd [Telepítés](#telepítés)).

### 1. Követelmények

- Node.js 20.9 vagy újabb (ajánlott: 24 LTS)
- npm

> Windows PowerShell alatt az `npm.ps1` / `npx.ps1` le lehet tiltva. Ilyenkor
> használj `npm.cmd` / `npx.cmd` parancsokat.

### 2. Függőségek és környezet

```powershell
npm install
Copy-Item .env.example .env
```

### 3. Adatbázis indítása

```powershell
npm run db:start
```

A parancs kiírja a `DATABASE_URL`-t (pl.
`postgres://postgres:postgres@localhost:51214/template1?sslmode=disable`).
**Ezt írd be a `.env` fájlba.** A port újraindításnál változhat, ezért mindig a
kiírt értéket használd. Állapot ellenőrzése: `npx prisma dev ls`.

Ezután:

```powershell
npm run db:deploy   # migrációk alkalmazása
npm run db:seed     # 5 rendszerrang + tulajdonos (ha be van állítva)
npm run db:check    # séma és a duty-egyediség ellenőrzése
```

### 4. Discord OAuth beállítása

1. Hozz létre egy alkalmazást a
   [Discord Developer Portalon](https://discord.com/developers/applications).
2. **OAuth2 → Redirects:** `http://localhost:3000/api/auth/callback/discord`
3. Másold a **Client ID** és **Client Secret** értékeket a `.env`-be:

```env
AUTH_DISCORD_ID="..."
AUTH_DISCORD_SECRET="..."
```

4. Generálj titkot: `npx auth secret` (vagy `openssl rand -base64 32`), és írd
   be `AUTH_SECRET` néven.
5. Add meg a saját Discord ID-det `OWNER_DISCORD_ID`-ként. Ezzel a fiókkal az
   első belépéskor automatikusan létrejön a **Chief Of CID** karakter.

### 5. Indítás

```powershell
npm run dev
```

Nyisd meg: <http://localhost:3000>

## Belépés Discord nélkül (fejlesztéshez)

Ha még nincs Discord OAuth kulcs, a bejelentkezés mögötti oldalak helyi
munkamenettel is kipróbálhatók:

```powershell
npm run db:dev-session
```

A parancs kiír egy `authjs.session-token` cookie-t (és egy Dev Sergeant
karaktert hoz létre). A böngészőben: DevTools → Application → Cookies →
`http://localhost:3000`, vedd fel a cookie-t, majd nyisd meg a `/dashboard`
oldalt. A script éles környezetben nem fut le.

## Fontosabb npm parancsok

| Parancs                  | Mit csinál                                                |
| ------------------------ | --------------------------------------------------------- |
| `npm run dev`            | Fejlesztői szerver                                        |
| `npm run build`          | Production build (Turbopack)                              |
| `npm run start`          | Production szerver indítása build után                    |
| `npm run lint`           | ESLint                                                    |
| `npm run typecheck`      | TypeScript ellenőrzés                                     |
| `npm run test`           | Vitest egységtesztek                                      |
| `npm run test:e2e`       | Playwright E2E (előbb: `npx playwright install chromium`) |
| `npm run format`         | Prettier formázás                                         |
| `npm run db:start`       | Helyi Prisma Dev Postgres indítása (`cid` néven)          |
| `npm run db:stop`        | Helyi adatbázis leállítása                                |
| `npm run db:generate`    | Prisma kliens generálása                                  |
| `npm run db:migrate`     | Új migráció fejlesztés közben                             |
| `npm run db:deploy`      | Meglévő migrációk alkalmazása                             |
| `npm run db:seed`        | Rangok és tulajdonos seedelése                            |
| `npm run db:check`       | Adatbázis-séma ellenőrzése                                |
| `npm run db:dev-session` | Helyi munkamenet Discord nélkül                           |
| `npm run db:studio`      | Prisma Studio                                             |

## Projekt felépítése

```
prisma/
  schema.prisma          # adatmodell
  migrations/            # SQL migrációk (kézi részleges indexszel)
  seed.ts                # rangok + tulajdonos
src/
  app/
    (app)/               # bejelentkezett felület (layout + oldalak)
      dashboard/ cases/ duty/ intel/ ranks/ audit/ profile/
    (auth)/login/        # Discord belépő
    welcome/             # első belépés: IC karakter létrehozása
    api/auth/[...nextauth]/
    _actions/            # server actionök (auth, character, cases, duty, ranks)
  components/            # AppShell, CID badge, formok, shadcn/ui
  lib/
    auth.ts              # Auth.js konfiguráció
    session.ts           # session + aktív karakter
    authorization.ts     # szerveroldali requirePermission
    permissions.ts       # tiszta RBAC szabályok (tesztelt)
    ranks.ts             # 5 rendszerrang és jogaik
    duty.ts              # duty számítások (tesztelt)
    prisma.ts            # Prisma kliens singleton
    validations/         # Zod sémák
  generated/prisma/      # generált Prisma kliens (git-ignorált)
scripts/                 # db-check, dev-session
e2e/                     # Playwright tesztek
docs/                    # terv-áttekintés és állapot
```

## Jogosultsági modell

A rang jogosultságai explicit listában élnek (`Rank.permissions`), nem
rangnévben keresett szövegként. A szerver minden server actionben újra ellenőrzi
a jogot; a menü és a gombok csak vizuálisan követik ugyanezt.

| Jogosultság                 | Chief | Captain | Sergeant | Detective | Probationary |
| --------------------------- | :---: | :-----: | :------: | :-------: | :----------: |
| Saját duty                  |   ✔   |    ✔    |    ✔     |     ✔     |      ✔       |
| Akta létrehozása            |   ✔   |    ✔    |    ✔     |     ✔     |      ✔       |
| Mások aktáinak szerkesztése |   ✔   |    ✔    |    ✔     |     –     |      –       |
| Mások kidutyztatása         |   ✔   |    ✔    |    ✔     |     –     |      –       |
| Rang kiosztása              |   ✔   |    ✔    |    –     |     –     |      –       |
| Audit napló                 |   ✔   |    ✔    |    –     |     –     |      –       |
| Akta / fiók törlése         |   ✔   |    –    |    –     |     –     |      –       |

Szigorítás a tervhez képest: rangot csak **nálad alacsonyabb** rangú
karakternek adhatsz, és csak **nálad alacsonyabb** rangot; magadat nem
módosíthatod. Mások duty-ját is csak alacsonyabb rangúnál kezelheted.

## Biztonsági alapelvek

- Minden oldal és server action a szerveren ellenőrzi a munkamenetet és a jogot.
- Az ügyszám (`CID-ÉÉÉÉ-NNNN`) tranzakción belüli, atomi számlálóból készül.
- Egy karakteren egyszerre csak egy nyitott duty session lehet – ezt a
  PostgreSQL részleges egyedi indexe is kikényszeríti.
- Az audit bejegyzések a módosítással azonos tranzakcióban íródnak.
- A duty hossza a szerver `startedAt`/`endedAt` értékeiből számol, nem a kliens
  órájából.
- Az Auth.js adatbázis-sessiont használ; a Discord tokent nem tároljuk.

## Tesztek

```powershell
npm run test         # jogosultságok + duty számítások + rate limit
npm run test:e2e     # smoke: login oldal, védett oldal átirányítás
```

Az E2E első futtatása előtt szükséges:

```powershell
npx playwright install chromium
```

## Adatbázis mentés és visszaállítás

```powershell
npm run db:start
npm run backup   # scripts/backup.sh (pg_dump) – DB URL és BACKUP_DIR env
npm run restore   # scripts/restore.sh
```

A parancsok: `npm run backup`, `npm run restore` a scriptok könyvtárából való
futtatását jelentik. Részletes útmutató: [`docs/uzemeltetes.md`](./docs/uzemeltetes.md).

## Telepítés

A projekt szándékosan nem tartalmaz Docker Compose-t. Éles üzemhez:

1. **Adatbázis:** managed Postgres (Neon, Supabase, RDS) vagy saját VPS-en futó
   PostgreSQL. A `DATABASE_URL`-t állítsd be, majd `npm run db:deploy`.
2. **Alkalmazás:** Vercel (ajánlott a Next.js-hez) vagy VPS + Node.
   - Vercelen a `AUTH_URL` automatikus; VPS + reverse proxy esetén:
     `AUTH_URL="https://cid.example.com"` és `AUTH_TRUST_HOST="true"`.
3. **Környezeti változók:** `DATABASE_URL`, `AUTH_SECRET`,
   `AUTH_DISCORD_ID`, `AUTH_DISCORD_SECRET`, `OWNER_DISCORD_ID`.
4. **Discord redirect:** vedd fel az éles
   `https://<domain>/api/auth/callback/discord` címet is.
5. **Mentés:** napi adatbázis-mentés (szolgáltatótól függően snapshot vagy
   `pg_dump`). A mentés visszaállítását is tesztelni kell.

## Ismert megkötések

- **Auth.js v5 még beta** (`5.0.0-beta.32`). Az API stabilnak tűnik, de éles
  előtt érdemes követni a kiadásokat.
- **Prisma 7** driver adaptert (`@prisma/adapter-pg`) és ESM-et használ; a
  generált kliens a `src/generated/prisma` mappában van.
- A **Cache Components** szándékosan ki van kapcsolva: az alkalmazás minden
  oldala bejelentkezéshez kötött, és az Auth.js kriptográfiai hívásai nem
  férnek össze a statikus shell előrenderelésével.
- Ha az `npm install` után egy natív csomag (pl. `@next/swc-*`,
  `@tailwindcss/oxide-*`) „nem Win32 alkalmazás” hibát ad, telepítsd újra:
  `npm install --force` (vagy töröld az adott csomag mappáját, majd
  `npm install`). Ez az npm opcionális függőségek ismert hibája.
- A karakterváltás, a fiók-/karaktertörlés, az akták szerkesztése és a
  megjegyzések a következő mérföldkövek (lásd `docs/allapot.md`).

Ezen funkciók most már megvalósultak (lásd a `docs/allapot.md`
feladatállapotát): karakterváltás, archiválás, törlés, új karakter, fiók
törölés, aktaszerkesztés/törlés, megjegyzés, nyomozó-hozzárendelés, vezetői
duty-kezelés.
