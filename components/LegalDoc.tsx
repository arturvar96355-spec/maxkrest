import type { SiteSettings } from "@prisma/client";
import { PageHero } from "./PageHero";

export type TocItem = { id: string; title: string };

/** Оболочка юридического документа: заголовок, оглавление, текст. */
export function LegalPage({ title, lead, toc, children, heroId }: { title: string; lead?: string; toc: TocItem[]; children: React.ReactNode; heroId: string }) {
  return (
    <>
      <PageHero id={heroId} kind="complex" compact title={title} lead={lead} />
      <div className="container-x max-w-3xl py-10">
        <nav aria-label="Содержание" className="rounded-xl border border-slate-200 bg-slate-50 p-5">
          <p className="text-sm font-semibold text-navy">Содержание</p>
          <ol className="mt-2 columns-1 gap-8 text-sm sm:columns-2">
            {toc.map((t, i) => (
              <li key={t.id} className="py-0.5"><a href={`#${t.id}`} className="hover:text-ice">{i + 1}. {t.title}</a></li>
            ))}
          </ol>
        </nav>
        <article className="legal">{children}</article>
      </div>
    </>
  );
}

export function Sec({ id, n, title, children }: { id: string; n: number; title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 id={id}>{n}. {title}</h2>
      {children}
    </section>
  );
}

/** Сведения об операторе: название, реквизиты из настроек сайта и контакты для обращений. */
export function OperatorBlock({ s }: { s: SiteSettings }) {
  const lines = s.operatorDetails.split("\n").map((x) => x.trim()).filter(Boolean);
  const phones = [s.phone, ...s.extraPhones];
  return (
    <div className="mt-3 rounded-xl border border-slate-200 bg-white p-5 text-[0.95rem] leading-relaxed shadow-sm">
      <p className="!mt-0 font-semibold text-navy">{s.companyName}</p>
      {lines.map((l) => <p key={l} className="!mt-1">{l}</p>)}
      {s.address && <p className="!mt-1">Адрес: {s.address}</p>}
      <p className="!mt-1">Телефон: {phones.join(", ")}</p>
      {s.email && <p className="!mt-1">E-mail: {s.email}</p>}
    </div>
  );
}
