# CID auth motion design

## Cél

A login és regisztrációs felület kapjon visszafogott, egységes Motion animációkat, a CID sötétkék/cyan/arany arculatának megtartásával. A mozgás ne lassítsa az űrlap használatát, és kövesse a rendszer csökkentett mozgás beállítását.

## Megközelítés

A projekt jelenlegi CSS-es auth animációit a `motion` csomag React API-jával (`motion/react`) egészítjük ki. Motion kezeli a panel megjelenését, az információs elemek stagger animációját, az embléma és a gomb interakcióit, valamint az ambient háttér finom mozgását. Az inputok fókuszszíne és glow-ja rövid CSS átmenet marad.

## Viselkedés

- Az auth panel 500–700 ms alatt, halványulva és enyhén felfelé mozdulva jelenik meg.
- A három regisztrációs információs elem egymás után, rövid késleltetéssel csúszik be; a login oldali lista hasonló sorrendben jelenik meg.
- A CID jelvény és az elsődleges gomb hover/tap visszajelzést kap; nincs állandó peremfény-animáció.
- A mezők cyan fókuszkeretet és enyhe glow-t kapnak; hibánál csak az űrlap rázkódik finoman.
- A háttér két visszafogott, elmosott kék/cyan fényfoltja lassan mozog. `prefers-reduced-motion` esetén minden folyamatos és nagyobb elmozdulás kikapcsol.
- Beküldéskor a gomb letilt, és folyamatjelzőt mutat. Regisztrációs siker esetén zöld checkmark jelenik meg, majd rövid idő után a felhasználó a dashboardra kerül. Hiba esetén az űrlap hibajelzést és shake animációt kap.
- A bejelentkezés jelenlegi sikeres átirányítása és dashboard toastja megmarad; a login gomb csak a függő állapotot animálja.

## Érintett területek

- `package.json` és lockfile: a `motion` függőség.
- Login/regisztrációs oldalak, közös auth űrlap, CID jelvény és auth animációs komponensek.
- `src/app/globals.css`: mezőfókusz és csökkentett mozgás stílusai.
- Regisztrációs server action: sikeres belépés után visszatérő állapot, hogy a kliens a checkmark után navigálhasson.

## Korlátok

Nem adunk hozzá részecske- vagy sci-fi effektet, és az alkalmazás többi oldalának mozgását nem módosítjuk. A szerveroldali regisztrációs validáció és jogosultsági viselkedés változatlan marad.
