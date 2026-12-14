"use client";

import { Copy, ExternalLink as ExtIcon, Phone } from "lucide-react";
import { useState } from "react";
import { COURSE_FOLDER, GR, L, LINKS, RG, bidi } from "@/content/course";
import { Button, ExternalLink, Panel } from "@/components/ui";

export function ResourcesView() {
  const [copied, setCopied] = useState<string | null>(null);
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <section className="lg:col-span-12" aria-label="קישורים לאתר הקורס">
        <p className="mb-3 text-sm text-muted">כל הקישורים פותחים את אתר הקורס באופל בלשונית חדשה, ודורשים התחברות עם המשתמש של האו״פ.</p>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {LINKS.map((l) => (
            <a
              key={l.title}
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col rounded-[14px] border border-line bg-surface p-4 transition-colors hover:border-accent"
            >
              <span className="flex items-center justify-between gap-2 text-[17px] font-semibold group-hover:text-accent">
                {l.title}
                <ExtIcon className="size-4 text-muted" aria-hidden />
              </span>
              <span className="mt-1 text-sm text-muted">{l.desc}</span>
            </a>
          ))}
        </div>
      </section>

      <Panel className="lg:col-span-4" title="נתנאל רגב · 2023א">
        <p className="-mt-2 mb-3 text-sm text-muted">14 מפגשים של 3 שעות. כל מפגש מתחלק לשתי ישיבות של כשעה במהירות 1.5.</p>
        <ol className="space-y-1.5 text-sm">
          {RG.map((r, i) => (
            <li key={i} className="flex gap-3">
              <span className="num w-5 shrink-0 font-bold text-accent">{i + 1}</span>
              <span className="min-w-0 flex-1">{r[1]}</span>
              <span className="shrink-0 text-xs text-muted">יח׳ {r[0]}</span>
            </li>
          ))}
        </ol>
        <ExternalLink href={L.regev} className="mt-3 text-sm">
          לאוסף ההקלטות
        </ExternalLink>
      </Panel>
      <Panel className="lg:col-span-4" title="ודים גרינשטיין · 2021א">
        <p className="-mt-2 mb-3 text-sm text-muted">14 מפגשים של 3 שעות, של מרכז ההוראה של הקורס.</p>
        <ol className="space-y-1.5 text-sm">
          {GR.map((r, i) => (
            <li key={i} className="flex gap-3">
              <span className="num w-5 shrink-0 font-bold text-accent">{i + 1}</span>
              <span className="min-w-0 flex-1">{r[1]}</span>
              <span className="shrink-0 text-xs text-muted">יח׳ {r[0]}</span>
            </li>
          ))}
        </ol>
        <ExternalLink href={L.green} className="mt-3 text-sm">
          לאוסף ההקלטות
        </ExternalLink>
      </Panel>
      <div className="grid content-start gap-5 lg:col-span-4">
        <Panel title="דניאל רבייב · 2027א">
          <p className="text-sm">ההנחיה המוגברת של הסמסטר הנוכחי, מפגש בכל יום שני.</p>
          <ExternalLink href={L.rab} className="mt-2 text-sm">
            לאוסף ההקלטות
          </ExternalLink>
          <p className="mt-3 text-xs text-muted">באותו מסך יש גם את זיו הופרט, 2025ב (הנחיה רגילה).</p>
        </Panel>
        <Panel title="הקבצים במחשב">
          <p className="text-sm">הבחינות, הממ״נים, מידע כללי וקובץ המעקב (Excel) בתיקייה:</p>
          <p className="mt-2 rounded-[10px] bg-surface-2 p-3 text-xs break-all" dir="ltr">
            {COURSE_FOLDER}
          </p>
          <Button
            size="sm"
            className="mt-2"
            icon={<Copy className="size-4" aria-hidden />}
            onClick={() =>
              navigator.clipboard?.writeText(COURSE_FOLDER).then(
                () => setCopied("הנתיב הועתק"),
                () => setCopied("אפשר לסמן ולהעתיק ידנית"),
              )
            }
          >
            {copied ?? "העתקת הנתיב"}
          </Button>
          <p className="mt-3 text-xs text-muted">יומן הטעויות וקובץ המשפטים נשארים ב&quot;20475 מעקב לימוד.xlsx&quot;.</p>
        </Panel>
        <Panel title="מרכז ההוראה">
          <p className="text-sm">{bidi("ד״ר ודים גרינשטיין: הנחיה טלפונית בימי חמישי 16:30–18:00.")}</p>
          <a href="tel:097781424" className="mt-2 inline-flex items-center gap-2 font-medium text-accent hover:underline" dir="ltr">
            <Phone className="size-4" aria-hidden /> 09-7781424
          </a>
        </Panel>
      </div>
    </div>
  );
}
