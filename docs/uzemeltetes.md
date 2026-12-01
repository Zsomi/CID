# Üzemeltetési útmutató

Ez a dokumentum a CID rendszer éles üzembe helyezését, mentését és
karbantartását írja le. A helyi fejlesztés Docker nélkül, Prisma Dev
adatbázissal fut (lásd a [README](../README.md)); az itt leírt éles környezet
valódi PostgreSQL-t igényel.

## 1. Architektúra-választás

Két reális út van. A választás a T-33 nyitott kérdése, ezért mindkettő
szerepel.

|            | Vercel + managed Postgres                            | VPS + saját Postgres                   |
| ---------- | ---------------------------------------------------- | -------------------------------------- |
| Alkalmazás | Vercel (Next.js natív)                               | Node.js + systemd + Nginx              |
| Adatbázis  | Neon, Supabase, RDS                                  | ugyanazon a VPS-en vagy külön gépen    |
| Előny      | nulla szerverkarbantartás, automatikus HTTPS         | teljes kontroll, olcsóbb nagy adatnál  |
| Hátrány    | serverless rate limit instance-onként, hideg indítás | saját mentés, frissítés, monitorozás   |
| Mentés     | szolgáltató snapshot + saját `pg_dump`               | saját `pg_dump` cron + offsite másolat |

Akármelyiket választod, a `DATABASE_URL`, az `AUTH_SECRET` és a Discord OAuth
kulcsok ugyanazok.

## 2. Környezeti változók

Élesben kötelező:

```env
DATABASE_URL="postgres://user:jelszo@host:5432/cid?sslmode=require"
AUTH_SECRET="<openssl rand -base64 32>"
AUTH_DISCORD_ID="<Discord application client id>"
AUTH_DISCORD_SECRET="<Discord application client secret>"
OWNER_DISCORD_ID="<a tulajdonos Discord ID-je>"
```

VPS + reverse proxy esetén emellett:

```env
AUTH_URL="https://cid.example.com"
AUTH_TRUST_HOST="true"
NODE_ENV="production"
```

Ne használd élesben a `.env.example` fejlesztői `DATABASE_URL`-jét, és ne
commitolj valódi titkot.

### Discord OAuth

A Discord Developer Portalon az OAuth2 → Redirects alatt vedd fel:

```
https://cid.example.com/api/auth/callback/discord
```

A helyi `http://localhost:3000/api/auth/callback/discord` mellett ez külön
bejegyzés.

## 3. Első telepítés (VPS)

```bash
# Node.js 24 LTS és PostgreSQL kliens
sudo apt install -y postgresql-client

git clone <repo> /opt/cid
cd /opt/cid
npm ci
npx prisma generate
```

Hozz létre egy adatbázist és egy csak a szükséges jogokkal rendelkező SQL
felhasználót. Példa:

```sql
CREATE USER cid WITH PASSWORD '...';
CREATE DATABASE cid OWNER cid;
```

Állítsd be a `.env`-et, majd:

```bash
npx prisma migrate deploy
npx prisma db seed
npm run build
```

A `db:seed` az öt rendszerrangot hozza létre, és ha az `OWNER_DISCORD_ID` be van
állítva, a tulajdonos első belépésekor létrejön a Chief Of CID karakter.

### systemd szolgáltatás

`/etc/systemd/system/cid.service`:

```ini
[Unit]
Description=CID nyomozati rendszer
After=network.target postgresql.service

[Service]
Type=simple
User=cid
WorkingDirectory=/opt/cid
EnvironmentFile=/opt/cid/.env
ExecStart=/usr/bin/npm run start
Restart=always
RestartSec=5
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now cid
```

### Nginx reverse proxy

```nginx
server {
    listen 443 ssl http2;
    server_name cid.example.com;

    ssl_certificate     /etc/letsencrypt/live/cid.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/cid.example.com/privkey.pem;

    client_max_body_size 2m;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

A biztonsági fejléceket (CSP, HSTS, `X-Frame-Options`, stb.) maga a Next.js
alkalmazás állítja be, ezeket a proxyban nem kell duplikálni. Az `X-Forwarded-For`
viszont kell, mert a bejelentkezési rate limit ebből képzi a kulcsot.

### Vercel

1. Importáld a repót, állítsd be a környezeti változókat.
2. Build command: `npm run build`; a `prisma generate` a `postinstall` vagy a
   build része legyen.
3. Minden deploy előtt futtasd a migrációt (`prisma migrate deploy`) egy külön
   jobban vagy helyben a produkciós `DATABASE_URL`-lel.
4. A `DATABASE_URL`-hez használj connection poolert (Neon/Supabase pooler),
   mert a serverless sok rövid kapcsolatot nyit.

## 4. Adatbázis-migrációk

```bash
npx prisma migrate deploy
```

- Élesben **soha** ne `migrate dev`-et használj.
- A migrációk a `prisma/migrations` mappában vannak; a duty egyediséget
  kikényszerítő részleges index kézzel került az init migrációba.
- Új migráció helyi készítése: `npx prisma migrate dev --name ...`. Ha a Prisma
  Dev shadow adatbázisa „type already exists” hibát ad, a migrációt írd kézzel
  a `prisma/migrations/<timestamp>_<nev>/migration.sql` fájlba, majd futtasd
  `npx prisma migrate deploy`-t.
- Migráció után ellenőrizd: `npm run db:check`.

## 5. Mentés és visszaállítás

### Napi mentés

```bash
sudo install -d -o cid -g cid /var/backups/cid
sudo -u cid crontab -e
```

Példa cron bejegyzés (minden nap 03:00, 14 napos megőrzés):

```cron
0 3 * * * cd /opt/cid && DATABASE_URL="$(grep '^DATABASE_URL=' .env | cut -d= -f2-)" BACKUP_DIR=/var/backups/cid RETENTION_DAYS=14 ./scripts/backup.sh >> /var/log/cid-backup.log 2>&1
```

A `scripts/backup.sh` `pg_dump --format=custom` mentést készít, gzip tömörítéssel,
és törli a megőrzési időnél régebbieket. A mentést **másik gépre vagy
objekttárba is** másold (pl. `rclone`, S3, Backblaze). Egy gépen lévő mentés nem
véd lemezhiba vagy zsarolóvírus ellen.

### Visszaállítás

Először staging adatbázison:

```bash
DATABASE_URL="postgres://.../cid_staging" ./scripts/restore.sh backups/cid-20261201T030000Z.dump.gz
npm run db:check
```

Élesben csak jóváhagyott karbantartási ablakban, mert a `pg_restore --clean`
eldobja a meglévő objektumokat.

### Visszaállítási teszt

Legalább negyedévente:

1. Hozz létre egy üres staging adatbázist.
2. Állítsd vissza a legutóbbi mentést.
3. Futtasd a `npm run db:check`-et.
4. Indíts egy staging példányt, és próbáld ki a belépést és egy akta
   megnyitását.
5. Rögzítsd az eredményt (dátum, mentés neve, ki végezte).

## 6. Health check és monitorozás

- `GET /api/health`: `200 {"status":"ok"}` ha az adatbázis elérhető, `503`
  egyébként. Ezt kösd a monitorozáshoz (UptimeRobot, Better Stack, saját
  cron).
- Naplók: `journalctl -u cid -f` (VPS), illetve a platform lognézete.
- Figyeld a `P2002` (egyediségi ütközés), `P1001` (adatbázis elérhetetlen) és
  `P2025` (nem található rekord) hibákat.
- Az audit napló (`/audit`) mutatja a rang-, akta-, duty- és karakteres
  műveleteket.

## 7. Biztonsági üzemeltetés

- **HTTPS kötelező.** HSTS fejléc csak produkciós módban kerül ki.
- **CSP:** a `src/proxy.ts` nonce-alapú `Content-Security-Policy`-t állít be
  minden oldalra. Ha új külső erőforrást (kép, script, API) vezetsz be, a
  megfelelő direktívát ott kell bővíteni, különben a böngésző blokkolja.
- **Rate limit:** a `/api/auth/*` végpontokon 30 kérés/perc/IP. A limiter
  folyamaton belüli, ezért több instance esetén instance-onként érvényes.
  Nagy forgalomhoz Redis-alapú limitert érdemes bevezetni.
- **Session:** adatbázis-session, a Discord access token nem tárolódik. A
  session cookie `httpOnly`, `SameSite=Lax`, élesben `Secure`.
- **Jogosultság:** minden server action újra ellenőrzi a jogot; a UI csak
  követi. Ne bízz a kliensben.
- **Titkok:** a `.env` jogosultsága `600`, tulajdonosa a szolgáltatás
  felhasználója. A Discord client secretet ne tedd a repóba.
- **Adatvédelem:** a rendszer valós Discord-azonosítót és IC nevet tárol.
  Élesítés előtt kell adatkezelési tájékoztató, törlési eljárás (a profil
  „Fiók törlése” funkció ezt segíti), valamint a mentések titkosítása és
  hozzáférés-korlátozása.

## 8. Frissítés és visszagörgetés

```bash
cd /opt/cid
git pull
npm ci
npx prisma generate
npx prisma migrate deploy
npm run build
sudo systemctl restart cid
curl -f https://cid.example.com/api/health
```

Visszagörgetés:

1. Állítsd vissza az előző commitot (`git checkout <elozo-tag>`).
2. Csak akkor futtass adatbázis-visszaállítást, ha a migráció visszafelé nem
   kompatibilis. A legtöbb séma-módosítás additív, ezért elég a régi kód.
3. `npm ci && npx prisma generate && npm run build && sudo systemctl restart cid`.

Készíts minden éles migráció előtt mentést.

## 9. Ismert üzemeltetési megkötések

- Az Auth.js v5 még beta; élesítés előtt nézd meg a legfrissebb kiadást.
- A Prisma Dev (PGlite) csak fejlesztésre való, élesben nem használható.
- A rate limiter memóriában él; Vercel serverless esetén nem globális.
- A CSP nonce-alapú; ha egy komponens inline `<script>`-et injektál, a nonce-t
  át kell adni neki, különben blokkolódik. A projekt jelenleg nem használ
  ilyet.
- A `CaseCounter` évenkénti számláló; évfordulónál a számozás
  `CID-<új év>-0001`-gyel folytatódik, ami szándékos.
