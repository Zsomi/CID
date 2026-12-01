# A projektterv áttekintése

Ez a dokumentum a
[`CID nyomozati rendszer – projektterv`](../CID%20nyomozati%20rendszer%20–%20projektterv.md)
áttekintését rögzíti: mi erős benne, hol érdemes dönteni, és miben tért el a
megvalósítás a tervtől. A terv tartalma nem változott; a döntések és az
eltérések itt, illetve a [állapot](./allapot.md) dokumentumban vannak.

## Összkép

A terv jó alap: a problémák (közös adat, kliensoldali jogosultság, gyenge
jelszókezelés, XSS, kliensórára épülő duty) pontosan meg vannak fogalmazva, a
fázisok és a függőségek követhetők, a jogosultsági mátrix pedig konkrét.

A 34 feladatból az MVP gerince (E0–E3, E5, E7–E9) egyértelmű és jól
sorrendezett. A becslés reálisnak tűnik egy tapasztalt fejlesztőnek, de a
„9 személyhét” csak akkor tartható, ha a nyitott kérdésekre hamar döntés
születik.

## Ami erős a tervben

- **A User → Character szétválasztás.** A régi rendszer egy Discord-névhez több
  IC fiókot engedett; ez a modell ezt megtartja, és később is bővíthető.
- **Explicit jogosultságok.** A rangnévben keresett szöveg helyett
  `Permission[]` a `Rank`-on; ez tesztelhető és szerveroldalon kényszeríthető.
- **Részleges egyedi index a duty-ra.** A terv külön kiemeli, hogy karakterenként
  egyszerre csak egy nyitott session lehet; ez adatbázis-szinten a
  legmegbízhatóbb.
- **Fázisolás és kritikus út.** Az E0 → E1 → E2 sorrend helyes: minden más a
  belépésre és a jogosultságokra épül.
- **A régi adatok migrációja opcionális.** A T-32 tudatosan késői feladat, nem
  blokkolja az MVP-t.

## Észrevételek és döntési pontok

1. **Auth.js v5 beta.**
   A terv „Auth.js”-t ír, a jelenlegi stabil `next-auth` a 4.x, az App Routerhez
   viszont az 5-ös sor való. A projekt `5.0.0-beta.32`-t használ. Ez működik, de
   éles előtt érdemes a legfrissebb beta/RC verzióra frissíteni és a
   regressziókat végigpróbálni.

2. **Docker helyett Prisma Dev.**
   A T-02 Docker Compose-t ír elő. A megvalósítás – a „ne dockerezzünk”
   megkötés miatt – helyette a Prisma Dev PGlite-alapú Postgres szerverét
   használja. Ez lokálisan elegendő, de **élesben valódi PostgreSQL kell**, és a
   T-33 (mentés) továbbra is kötelező. A Docker alternatíva később bármikor
   visszavezethető; a séma és a migrációk nem Docker-specifikusak.

3. **Duty: karakterenként, nem globálisan.**
   A régi `CID.html` egy globális „ki van szolgálatban” állapotot tartott. Az új
   modell karakterhez köti a sessiont, mert egy Discord-fiókhoz több karakter is
   tartozhat, és a vezetői duty-kezelés is karakterre szól. Ez szándékos
   eltérés, a terv 4. fejezetével összhangban.

4. **A részleges egyedi index nem fejezhető ki Prisma sémában.**
   A `DutySession` nyitott sessionre vonatkozó szabálya kézzel került a
   migrációba:

   ```sql
   CREATE UNIQUE INDEX "DutySession_one_open_per_character"
       ON "DutySession" ("characterId")
       WHERE "endedAt" IS NULL;
   ```

   Ezt a `npm run db:check` ellenőrzi, és a duty indító action a `P2002`
   hibára is felkészül.

5. **Rang- és duty-eszkaláció szigorítása.**
   A terv csak annyit mond, hogy „nem lehet nálad magasabb vagy egyenlő rangút
   módosítani”. A megvalósítás ezt kiterjeszti:
   - rangot csak **alacsonyabb** rangú karakternek lehet adni,
   - a kiosztandó rang is **alacsonyabb** kell legyen,
   - magadat senki nem módosíthatja,
   - más duty-ját is csak alacsonyabb rangúnál lehet kezelni.

   Ez biztonságosabb, de a vezetőséggel érdemes jóváhagyatni, mert a Captain
   így nem tud másik Captaint kinevezni – ezt a terv sem zárja ki egyértelműen.

6. **Ügyszám-generálás.**
   A terv nem részletezi, hogyan lesz az ügyszám egyedi. A megvalósítás évenkénti
   `CaseCounter` sort használ, tranzakción belül növelve
   (`CID-ÉÉÉÉ-NNNN`). Így párhuzamos mentésnél sem csúszhat el a számozás.

7. **Időzóna.**
   A duty és a dátumok `Europe/Budapest` időzónában jelennek meg, a tárolás
   UTC-ben történik. Ezt a felület és a tesztek is így várják; a szerver
   időzónájától független.

8. **Audit napló és tranzakciók.**
   A terv „AuditLog” modellt ír, de nem mondja ki, hogy a módosítással azonos
   tranzakcióban kell írni. A megvalósítás így tesz (akta, duty, rang), hogy ne
   maradjon napló nélküli változás. A napló bejegyzései nem módosíthatók.

9. **Adatvédelem és GDPR.**
   A rendszer valós személyek Discord-azonosítóját és IC nevét tárolja. A terv
   említi az adatvédelmet, de nem rendel hozzá feladatot. Élesítés előtt
   szükséges: adatkezelési tájékoztató, törlési eljárás (a T-27 és az
   `ACCOUNT_DELETE` már mutat rá), valamint a mentések titkosítása és
   hozzáférés-korlátozása.

10. **Biztonsági fejlécek és rate limit.**
    A T-29 a Phase 2-ben van, ami rendben van, de az Auth.js és a server actionök
    miatt érdemes korán bevezetni legalább a CSP-t, a `X-Frame-Options` /
    `frame-ancestors` fejlécet és egy egyszerű rate limitet a belépésre.

11. **Playwright E2E a Discord OAuth miatt.**
    Valódi Discord belépést E2E-ben nem érdemes tesztelni. A projektben egy
    adatbázis-session cookie-val lehet hitelesített oldalakat tesztelni
    (`npm run db:dev-session`). A jelenlegi smoke tesztek a belépő oldalt és a
    védett oldal átirányítását fedik; a teljes „belépés → akta → duty” folyamat
    a T-31 következő iterációja.

12. **Hiányzó backup/üzemeltetési terv.**
    A T-33 csak annyit ír, hogy „napi adatbázis-mentés”. Konkrétum kell:
    hol tárolódik a mentés, mennyi a megőrzés, ki fér hozzá, és hogyan lett
    visszaállítás tesztelve. Docker nélkül ez legalább annyira fontos, mert a
    helyi Prisma Dev adatbázis nem éles üzemre való.

## Eltérések a megvalósításban

| Terv                                   | Megvalósítás                                   | Ok                                                                                         |
| -------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------ |
| T-02 Docker Compose                    | Prisma Dev (`npm run db:start`)                | „Ne dockerezzünk” megkötés                                                                 |
| T-10 middleware                        | Server action / oldal szintű `authorizeAction` | Next.js 16 middleware csak Edge-en fut, a Prisma nem; a védelem a data access layerben van |
| REST CRUD API (T-12)                   | Server actions + Zod                           | Kevesebb végpont, ugyanaz a szerveroldali védelem                                          |
| Rangkiosztás „egyedi rang létrehozása” | Csak meglévő rang kiosztása                    | Az MVP-hez elég; az egyedi rang későbbi bővítés                                            |
| Duty heti összesítő csapatra           | Saját 7/30 napos és teljes összesítő           | A csapatstatisztika az E6 következő lépése                                                 |

## Nyitott kérdések (a terv 8. fejezete)

Ezekre továbbra is döntés kell:

1. **Egy Discord-fiókhoz több IC karakter?** A modell támogatja, de a
   karakterváltó felület még nincs kész. Ha nem kell, a Character modell
   egyszerűsíthető – viszont a séma most már erre épül.
2. **Ki oszthat rangot?** A jelenlegi szabály: Chief és Captain, de csak
   alacsonyabb rangúnak. A Captain → Captain előléptetés tiltott; ez
   jóváhagyandó.
3. **Hol fut?** VPS + saját Postgres, vagy Vercel + managed Postgres. A
   választás a T-33-at és a mentést határozza meg.
4. **Kell a régi `localStorage` adatok átvitele?** Ha nem, a T-32 törölhető a
   backlogból. Ha igen, export/import formátumot kell tervezni.

## Javasolt következő lépések

1. A négy nyitott kérdés eldöntése (különösen a hosztolás és a rangkiosztás).
2. A Discord OAuth kulcsok beszerzése és a valódi belépés végigpróbálása.
3. A hiányzó MVP-darabok pótlása: akta szerkesztés, státusz-előzmények,
   karakterváltás, saját fiók törlése.
4. Biztonsági kör: CSP, rate limit, session cookie beállítások, mentés.
5. E2E bővítése a teljes „akta → duty” folyamatra.
