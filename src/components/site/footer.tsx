import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { legalNavigation, mainNavigation } from "@/lib/navigation";
import type { SiteSettings } from "@/server/content/site";

const link = "inline-block py-1 underline-offset-4 hover:underline";

export function Footer({ settings }: { settings: SiteSettings }) {
  return (
    <footer className="gutter bg-espresso pt-20 pb-10 text-white">
      <div className="grid gap-14 md:grid-cols-[1.1fr_1.3fr_1fr]">
        <div>
          <Logo lockup="vertical" reversed custom={settings.logo} className="w-56" />
          {settings.footer.text && <p className="mt-6 max-w-[34ch] text-pretty">{settings.footer.text}</p>}
        </div>
        <nav aria-label="Footer">
          <ul className="columns-2 gap-8 md:columns-1 lg:columns-2">
            {[...mainNavigation, { label: "Book an appointment", href: "/book" }].map((item) => (
              <li key={item.href} className="break-inside-avoid">
                <Link href={item.href} className={link}>
                  {item.label}
                </Link>
              </li>
            ))}
            {settings.footer.links.map((item) => (
              <li key={`${item.href} ${item.label}`} className="break-inside-avoid">
                {item.href.startsWith("https://") ? (
                  <a href={item.href} rel="noopener noreferrer" target="_blank" className={link}>
                    {item.label}
                  </a>
                ) : (
                  <Link href={item.href} className={link}>
                    {item.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <address className="not-italic">
          <p className="py-1">{settings.address}</p>
          <a href={`mailto:${settings.email}`} className={`${link} break-all`}>
            {settings.email}
          </a>
          {settings.phone && (
            <p>
              <a href={`tel:${settings.phone.replace(/[^+\d]/g, "")}`} className={link}>
                {settings.phone}
              </a>
            </p>
          )}
          {settings.social.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-x-6">
              {settings.social.map((item) => (
                <li key={item.href}>
                  <a href={item.href} rel="noopener noreferrer" target="_blank" className={link}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </address>
      </div>
      <div className="mt-16 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t border-espresso-700 pt-6 text-sm text-caramel-200">
        <p>
          © {new Date().getFullYear()} {settings.footer.copyright ?? settings.name}
        </p>
        <ul className="flex flex-wrap gap-x-6">
          {legalNavigation.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className={link}>
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
