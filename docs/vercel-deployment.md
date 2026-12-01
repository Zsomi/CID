# Vercel telepítési előkészítés

Az alkalmazás Next.js szerverként fut. Ne állítsd statikus export módba: a bejelentkezés, a server actionök és az adatbázis-kérések szerveroldali futtatást igényelnek.

## 1. Git és Vercel projekt

1. Tedd a projektet egy GitHub, GitLab vagy Bitbucket repóba. A `.env` fájl ne kerüljön a repóba; a `.gitignore` már kizárja.
2. A Vercelben válaszd az **Add New → Project** lehetőséget, és importáld a repót.
3. Framework preset: **Next.js**. Root directory: a projekt gyökere. Build command: `npm run build`; ezt a `package.json` már tartalmazza. A build Prisma Clientet generál, majd elkészíti a Next.js alkalmazást.
4. Node.js verzióként válassz támogatott, aktuális LTS kiadást (például Node.js 22.x).

## 2. Környezeti változók

Add meg ezeket a Vercel projekt **Settings → Environment Variables** részén. A Production és Preview változókat külön kezeld:

| Név | Kötelező | Érték |
| --- | --- | --- |
| `DATABASE_URL` | Igen | A PostgreSQL adatbázis kapcsolati URL-je. Vercel **Production** alatt az éles DB URL-jét add meg; a Preview-hoz lehetőleg külön tesztadatbázist használj. |
| `AUTH_SECRET` | Igen | Véletlenszerű, erős titok; generálható `npx auth secret` paranccsal. Ugyanazt a titkot használd az adott környezet összes deploymentjénél. |
| `CRON_SECRET` | Igen a naplókarbantartáshoz | Véletlenszerű titok a napi auditnapló-takarító végpont védelméhez. Állítsd be Vercel **Production** környezetében; Preview környezetben a Vercel Cron nem fut. |
| `OWNER_DISCORD_ID` | Nem | A tulajdonos regisztrációs felhasználóneve kisbetűs formában. Beállításakor az első regisztráció ezzel a névvel vezetői rangot kap. |
| `OWNER_IC_NAME` | Nem | A tulajdonos automatikusan létrehozott karakterének neve; alapértelmezésben `CID Owner`. |

Ne tegyél titkos értéket `NEXT_PUBLIC_` kezdetű változóba. Az Auth.js konfiguráció `trustHost: true` beállítást használ, ezért Vercelen nem kell külön `AUTH_URL` vagy `AUTH_TRUST_HOST` változó.

PostgreSQL URL-ben TLS használatakor add meg explicit módon az `sslmode=verify-full` értéket. A kliens ezt automatikusan erre normalizálja, ha a szolgáltató URL-je `require`, `prefer` vagy `verify-ca` értéket tartalmaz; ez megőrzi a jelenlegi `pg` kliens TLS-viselkedését, és megszünteti a figyelmeztetést.

A `vercel.json` naponta 03:00 UTC-kor meghívja az auditnapló-karbantartó végpontot. A takarítás végleg törli a 30 napnál régebbi auditbejegyzéseket; a végpont Bearer hitelesítést kér.

## 3. Adatbázis és migrációk

Az első éles telepítés előtt ellenőrizd, hogy a Production `DATABASE_URL` a megfelelő adatbázisra mutat, majd alkalmazd a már verziókezelt migrációkat:

```bash
npm run db:deploy
```

Az alkalmazás regisztrációjához az alap rangoknak is szerepelniük kell az adatbázisban. Ha ez egy üres adatbázis, futtasd egyszer a seedet megbízható gépről a Production adatbázisra mutató `DATABASE_URL`-lel:

```bash
npm run db:seed
```

A seed az alap rangokat szinkronizálja. Ha a `OWNER_DISCORD_ID` és az opcionális `OWNER_IC_NAME` is be van állítva, tulajdonosi fiókot is előkészíthet; csak akkor állítsd be, ha ezt szeretnéd. A Preview adatbázis migrációit külön kezeld. Ne futtasd a migrációt automatikusan minden buildnél.

## 4. Telepítés előtti ellenőrzés

- A Vercel Production és Preview környezetéhez a helyes, külön kezelt adatbázis URL tartozik.
- A `DATABASE_URL` és `AUTH_SECRET` mindkét szükséges környezetben meg van adva.
- Az adatbázis migrációi lefutottak, és az alap rangok léteznek.
- A belépés/regisztráció működéséhez szükséges Auth.js titok nem változik deploymentenként.
- A Vercel projekt ugyanazt a repót és projektgyökeret használja, ahol a `package.json` található.

Ez az útmutató előkészíti a projektet; telepítéshez a Git repót Vercelhez kell kapcsolni, majd ott elindítani a deploymentet.
