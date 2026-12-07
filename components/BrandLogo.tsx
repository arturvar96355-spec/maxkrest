/* eslint-disable @next/next/no-img-element */
/** Логотип Royal Snow. light — для светлого фона, dark — для тёмного (белый + синий). */
export function BrandLogo({ variant = "light", className = "h-14 w-auto", alt = "Royal Snow" }: { variant?: "light" | "dark"; className?: string; alt?: string }) {
  return <img src={`/brand/logo-${variant}.png`} width={805} height={608} alt={alt} className={className} decoding="async" />;
}
