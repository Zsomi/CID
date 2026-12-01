import { AlertTriangle, CheckCircle2, ShieldCheck } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { DEFAULT_RANKS, RANK_NAMES } from "@/lib/ranks";

export const metadata = { title: "Szabályzat & rangok" };

const TASKS = [
  {
    title: "Bűncselekmények kivizsgálása",
    text: "Például gyilkosság, rablás, betörés, csalás, kábítószeres ügyek.",
  },
  {
    title: "Helyszíni nyomozás",
    text: "Bizonyítékok felkutatása és dokumentálása, a helyszínelők munkájának koordinálása.",
  },
  {
    title: "Tanúk meghallgatása",
    text: "Információk összegyűjtése a történtekről.",
  },
  {
    title: "Gyanúsítottak kihallgatása",
    text: "A rendelkezésre álló bizonyítékok alapján.",
  },
  {
    title: "Bizonyítékok összegyűjtése és elemzése",
    text: "Kamerafelvételek, telefonos adatok, dokumentumok, tárgyi bizonyítékok.",
  },
  {
    title: "Háttérkutatás",
    text: "Személyek, járművek, címek, korábbi ügyek és kapcsolatok ellenőrzése.",
  },
  {
    title: "Más szervekkel való együttműködés",
    text: "Ügyészség, más sheriff’s office-ok, rendőrség vagy szövetségi szervek.",
  },
  {
    title: "Elfogatóparancsok előkészítése",
    text: "A szükséges bizonyítékok és dokumentáció összeállítása.",
  },
  {
    title: "Letartóztatások végrehajtása",
    text: "Amikor erre jogszerűen szükség van.",
  },
  {
    title: "Ügyiratok készítése",
    text: "Részletes jelentések írása az egész nyomozásról.",
  },
];

const RANK_DUTIES: Record<string, string[]> = {
  [RANK_NAMES.CHIEF]: [
    "Felelős a nyomozati osztály minden lépéséért (IC és OOC).",
    "Döntést hoz és felülbírál bármilyen nyomozati lépésben.",
    "Koordinálja a CID állományt.",
  ],
  [RANK_NAMES.CAPTAIN]: [
    "A Chief Of CID jobb és bal keze (max. 2 fő).",
    "Első számú helyettes, ha a Chief nem elérhető.",
    "Döntést hoz és felülbírál nyomozati lépésekben, elsődleges a Chief.",
    "Javaslatokat tehet a CID állományon belül a felső vezetőknek.",
    "Plusz: ellátja a Detective Sergeant és Detective feladatait is.",
  ],
  [RANK_NAMES.SERGEANT]: [
    "Oktatási anyagokat készít és oktat a Probationary Detective beosztásnak.",
    "Vizsgáztatja az alosztály Probationary Detective tagjait.",
    "Plusz: ellátja a Detective feladatait is.",
  ],
  [RANK_NAMES.DETECTIVE]: [
    "Nyomozati tevékenységek végzése.",
    "Illegális, legális és korrupciós tevékenységek felderítése és naplózása.",
    "Bizonyítékok összegyűjtése és elemzése.",
  ],
  [RANK_NAMES.PROBATIONARY]: [
    "Kizárólag Detective kíséretében mehet terepre, egyedül nem nyomozhat.",
    "Ha értékes információt szerez, az előléptetési lehetőség.",
  ],
};

export default function IntelPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="CID Szabályzat & rangok"
        description="A nyomozati osztály feladatai és a rangokhoz tartozó elvárások."
      />

      <section className="panel p-5">
        <div className="panel-title flex items-center gap-2">
          <ShieldCheck className="size-4 text-cyan" />A mi feladatunk
        </div>

        <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {TASKS.map((task) => (
            <li
              key={task.title}
              className="flex gap-2.5 rounded-md border-l-2 border-cyan/70 bg-secondary/30 px-3 py-2.5"
            >
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-cyan" />
              <div>
                <div className="text-sm font-semibold text-foreground">
                  {task.title}
                </div>
                <div className="text-xs leading-relaxed text-muted-foreground">
                  {task.text}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel p-5">
        <div className="panel-title">Rangok és feladataik</div>

        <div className="mt-4 space-y-3">
          {DEFAULT_RANKS.map((rank) => {
            const duties = RANK_DUTIES[rank.name] ?? [];
            const isProbationary = rank.name === RANK_NAMES.PROBATIONARY;

            return (
              <article
                key={rank.name}
                className={
                  isProbationary
                    ? "rounded-md border border-warning/40 bg-warning/5 p-4"
                    : "rounded-md border border-border bg-secondary/25 p-4"
                }
              >
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    className={
                      isProbationary
                        ? "text-sm font-extrabold text-amber-300"
                        : "text-sm font-extrabold text-cyan-soft"
                    }
                  >
                    @{rank.name}
                  </h2>
                  <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                    szint {rank.level}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    {rank.permissions.length} jogosultság
                  </span>
                </div>

                <ul className="mt-2 space-y-1 pl-4 text-xs leading-relaxed text-secondary-foreground/90">
                  {duties.map((duty) => (
                    <li key={duty} className="list-disc">
                      {duty}
                    </li>
                  ))}
                </ul>

                {isProbationary ? (
                  <div className="mt-3 flex gap-2 rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-[11px] leading-relaxed text-amber-200">
                    <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                    <p>
                      Próbaidős nyomozóként az első és legfontosabb szabály:
                      csak Detective kíséretében mehetsz terepre. Egyedül nem
                      nyomozhatsz.
                    </p>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
