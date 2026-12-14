"use client";

import { PlayCircle } from "lucide-react";
import { useState } from "react";
import { GR, L, SIT, sits, span } from "@/content/course";
import { nextSitting, sittingSeen, sittingStartPage, sittingTopic, unitByN } from "@/lib/hub/selectors";
import { useHub } from "@/lib/hub/store";
import { Button, CheckRow, ExternalLink, inputClass } from "../ui";

/** The next Regev sitting for a unit, with "watched" and "page reached". */
export function NextSittingCard({ unit }: { unit: number }) {
  const { state, dispatch } = useHub();
  const nx = nextSitting(state, unit);
  const [page, setPage] = useState("");
  const all = sits(unit);
  const seen = all.filter((x) => sittingSeen(state, x)).length;
  if (!nx) {
    return (
      <div className="rounded-[12px] bg-ok-soft p-4 text-ok">
        כל {SIT[unit].length} הישיבות של יחידה {unit} נצפו.
      </div>
    );
  }
  const start = sittingStartPage(state, nx);
  return (
    <div className="rounded-[12px] border border-line bg-surface-2/60 p-4">
      <p className="text-sm text-muted">
        הישיבה הבאה · נצפו {seen} מתוך {all.length}
      </p>
      <p className="mt-1 text-lg font-semibold">רגב {nx.lab}</p>
      <p className="text-sm text-muted">{sittingTopic(nx)}</p>
      <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-[10px] bg-surface p-2.5">
          <dt className="text-muted">בהקלטה</dt>
          <dd className="font-semibold num">{nx.rg}</dd>
        </div>
        <div className="rounded-[10px] bg-surface p-2.5">
          <dt className="text-muted">בקובץ המפגש</dt>
          <dd className="font-semibold">{start ? `מעמוד ${start}` : "מאיפה שעצרת"}</dd>
        </div>
      </dl>
      <form
        className="mt-3 flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          dispatch({ type: "markSitting", key: nx.k, page: Number(page) || undefined });
          setPage("");
        }}
      >
        <label className="grid gap-1 text-sm">
          <span className="text-muted">הגעתי עד עמוד</span>
          <input className={`${inputClass} w-28`} type="number" min={1} max={300} inputMode="numeric" value={page} onChange={(e) => setPage(e.target.value)} />
        </label>
        <Button type="submit" variant="primary">
          צפיתי בישיבה
        </Button>
        <a
          href={L.regev}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 items-center gap-2 rounded-[10px] px-3 font-medium text-accent hover:bg-surface"
        >
          <PlayCircle className="size-5" aria-hidden /> לפתיחת ההקלטה
        </a>
      </form>
    </div>
  );
}

/** All sittings of a unit, plus the Greenstein alternative. */
export function SittingsList({ unit }: { unit: number }) {
  const { state, dispatch } = useHub();
  const u = unitByN(unit);
  return (
    <div>
      <ul className="divide-y divide-line">
        {sits(unit).map((x) => (
          <li key={x.k}>
            <CheckRow
              checked={sittingSeen(state, x)}
              onToggle={() => dispatch({ type: "setLecture", key: x.k, seen: !sittingSeen(state, x) })}
              hint={
                <>
                  {sittingTopic(x)}
                  {state.pg[x.k] ? ` · עד עמ׳ ${state.pg[x.k]}` : ""}
                  {(x.n === 2 && unit === 1) || (x.n === 12 && unit === 6) ? " · החלק של היחידה הזו" : ""}
                  {(x.n === 2 && unit === 2) || (x.n === 12 && unit === 7) ? " · ממשיך מהיחידה הקודמת" : ""}
                </>
              }
            >
              <span className="font-medium">{x.lab}</span> <span className="text-sm text-muted num">{x.rg}</span>
            </CheckRow>
          </li>
        ))}
      </ul>
      <details className="mt-3">
        <summary className="cursor-pointer text-sm font-medium text-accent select-none">
          חלופה: גרינשטיין, מפגשים {span(u.g[0], u.g[1])}
        </summary>
        <ul className="mt-1 divide-y divide-line">
          {Array.from({ length: u.g[1] - u.g[0] + 1 }, (_, k) => u.g[0] + k).map((n) => (
            <li key={n}>
              <CheckRow checked={!!state.lec["g" + n]} onToggle={() => dispatch({ type: "setLecture", key: "g" + n, seen: !state.lec["g" + n] })} hint="2 ישיבות של כשעה">
                מפגש {n} · {GR[n - 1][1]}
              </CheckRow>
            </li>
          ))}
        </ul>
        <ExternalLink href={L.green} className="mt-2 text-sm">
          ההקלטות של גרינשטיין
        </ExternalLink>
      </details>
    </div>
  );
}
