import Link from "next/link";
import { TrackedLink } from "./TrackedLink";
import { MobileNav } from "./MobileNav";
import { HeaderScroll } from "./HeaderScroll";
import { BrandLogo } from "./BrandLogo";
import { ServiceIcon } from "./ServiceIcon";
import { formatPhone } from "@/lib/phone";
import type { SiteSettings } from "@prisma/client";

export type NavService = { slug: string; title: string; formKey: string };

const telHref = (p: string) => "tel:+" + p.replace(/\D/g, "").replace(/^8/, "7");

export function Header({ s, services = [] }: { s: SiteSettings; services?: NavService[] }) {
  return (
    <header id="site-header" className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
      <HeaderScroll />
      <div className="container-x flex min-h-16 items-center justify-between gap-3">
        <Link href="/" className="flex items-center" aria-label={`${s.companyName}: на главную`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {s.logoUrl ? <img src={s.logoUrl} alt={s.companyName} className="h-10 w-auto" /> : <BrandLogo variant="light" className="h-[3.4rem] w-auto" alt={s.companyName} />}
        </Link>
        <nav aria-label="Основная" className="hidden items-center gap-7 whitespace-nowrap text-sm font-medium md:flex">
          <div className="menu-group relative">
            <Link href="/uslugi" className="nav-link inline-flex items-center gap-1">
              Услуги
              <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
            </Link>
            {services.length > 0 && (
              <div className="menu-panel absolute left-1/2 top-full z-40 w-[23rem] -translate-x-1/2 pt-3">
                <ul className="rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                  {services.map((sv) => (
                    <li key={sv.slug}>
                      <Link href={`/uslugi/${sv.slug}`} className="flex items-center gap-3 whitespace-normal rounded-lg px-3 py-2 text-sm hover:bg-ice-50">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-ice-50 text-navy"><ServiceIcon name={sv.formKey} className="h-5 w-5" /></span>
                        {sv.title}
                      </Link>
                    </li>
                  ))}
                  <li className="mt-1 border-t border-slate-100 pt-1"><Link href="/uslugi" className="block rounded-lg px-3 py-2 text-sm font-semibold text-ice hover:bg-ice-50">Все услуги →</Link></li>
                </ul>
              </div>
            )}
          </div>
          <Link href="/#how" className="nav-link">Как мы работаем</Link>
          <Link href="/otzyvy" className="nav-link">Отзывы</Link>
          <Link href="/kontakty" className="nav-link">Контакты</Link>
        </nav>
        <div className="flex items-center gap-3">
          <TrackedLink goal="phone_click" href={telHref(s.phone)} className="hidden whitespace-nowrap text-sm font-semibold text-navy lg:block">{s.phone}</TrackedLink>
          <div className="hidden md:block"><Link href="/zayavka" className="btn btn-primary whitespace-nowrap !min-h-10 !px-4 !py-2 text-sm">Оставить заявку</Link></div>
          <MobileNav services={services} />
        </div>
      </div>
    </header>
  );
}

export function Footer({ s, services = [] }: { s: SiteSettings; services?: NavService[] }) {
  return (
    <footer className="mt-20 bg-graphite pb-20 text-slate-200 md:pb-0">
      <div className="container-x grid gap-8 py-10 md:grid-cols-2 lg:grid-cols-4">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {s.logoUrl ? <img src={s.logoUrl} alt={s.companyName} className="h-12 w-auto" /> : <BrandLogo variant="dark" className="h-24 w-auto" alt={s.companyName} />}
          <p className="mt-2 text-sm">{s.region}</p>
        </div>
        {services.length > 0 && (
          <div className="text-sm">
            <p className="mb-2 font-semibold text-white">Услуги</p>
            {services.map((sv) => <Link key={sv.slug} href={`/uslugi/${sv.slug}`} className="block py-1 hover:text-white">{sv.title}</Link>)}
          </div>
        )}
        <div className="text-sm">
          <p className="mb-2 font-semibold text-white">Контакты</p>
          <TrackedLink goal="phone_click" href={telHref(s.phone)} className="block py-1">{s.phone}</TrackedLink>
          {s.extraPhones.map((p) => <TrackedLink key={p} goal="phone_click" href={telHref(p)} className="block py-1">{p}</TrackedLink>)}
          {s.email && <a href={`mailto:${s.email}`} className="block py-1">{s.email}</a>}
          {s.telegramUrl && <TrackedLink goal="messenger_click" href={s.telegramUrl} target="_blank" rel="noopener" className="block py-1">Telegram</TrackedLink>}
          {s.whatsappUrl && <TrackedLink goal="messenger_click" href={s.whatsappUrl} target="_blank" rel="noopener" className="block py-1">WhatsApp</TrackedLink>}
        </div>
        <div className="text-sm">
          <p className="mb-2 font-semibold text-white">Разделы</p>
          <Link href="/uslugi" className="block py-1">Услуги</Link>
          <Link href="/otzyvy" className="block py-1">Отзывы</Link>
          <Link href="/zayavka" className="block py-1">Оставить заявку</Link>
          <Link href="/politika-konfidencialnosti" className="block py-1">Политика конфиденциальности</Link>
          <Link href="/soglasie" className="block py-1">Согласие на обработку данных</Link>
          <Link href="/soglasie-na-publikaciyu" className="block py-1">Согласие на публикацию отзыва</Link>
        </div>
      </div>
    </footer>
  );
}

export { telHref };
export const phoneLabel = formatPhone;
