import { PageHead } from "@/components/site/page-head";
import { TextLink } from "@/components/ui/button-link";
import { env } from "@/env";
import { InquiryForm } from "@/features/contact/inquiry-form";
import { LocationMap } from "@/features/contact/map";
import { listCourseOptions } from "@/server/content/courses";
import { pageMetadata } from "@/server/content/metadata";
import { getSiteSettings } from "@/server/content/site";

export const revalidate = 300;
export const generateMetadata = () => pageMetadata("contact", { title: "Contact", description: "Ask Coffee Corner about courses, dates and visits. Chabahil, Kathmandu." });

const link = "inline-block py-1 underline underline-offset-4 hover:decoration-2";

export default async function ContactPage() {
  const [settings, courses] = await Promise.all([getSiteSettings(), listCourseOptions()]);
  return (
    <>
      <PageHead title="Ask us anything" lead="Questions about courses, dates or visiting the school? Write to us and we will reply by email." tone="caramel" />
      <section className="gutter section grid gap-x-[8vw] gap-y-16 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <h2 className="mb-9 text-[clamp(1.8rem,3vw,2.6rem)] leading-tight tracking-[-0.03em]">Send an enquiry</h2>
          <InquiryForm courses={courses} turnstileKey={env.TURNSTILE_SITE_KEY ?? null} />
        </div>
        <address className="space-y-9 text-lead not-italic lg:pt-2">
          <Detail title="Email">
            <a href={`mailto:${settings.email}`} className={`${link} break-all`}>
              {settings.email}
            </a>
          </Detail>
          {settings.phone && (
            <Detail title="Phone">
              <a href={`tel:${settings.phone.replace(/[^+\d]/g, "")}`} className={link}>
                {settings.phone}
              </a>
            </Detail>
          )}
          <Detail title="Address">{settings.address}</Detail>
          {settings.hours.length > 0 && (
            <Detail title="Opening hours">
              <dl>
                {settings.hours.map((row) => (
                  <div key={row.days} className="flex flex-wrap justify-between gap-x-6">
                    <dt>{row.days}</dt>
                    <dd>{row.time}</dd>
                  </div>
                ))}
              </dl>
            </Detail>
          )}
          {settings.social.length > 0 && (
            <Detail title="Follow us">
              <ul className="flex flex-wrap gap-x-6">
                {settings.social.map((item) => (
                  <li key={item.href}>
                    <a href={item.href} rel="noopener noreferrer" target="_blank" className={link}>
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </Detail>
          )}
          <Detail title="Rather talk in person?">
            <TextLink href="/book">Book an appointment</TextLink>
          </Detail>
        </address>
      </section>
      <LocationMap query={settings.mapQuery ?? `${settings.name}, ${settings.address}`} address={settings.address} />
    </>
  );
}

function Detail({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="text-base font-semibold text-caramel">{title}</h2>
      <div className="mt-1">{children}</div>
    </div>
  );
}
