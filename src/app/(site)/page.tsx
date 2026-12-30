import { JsonLd } from "@/components/site/json-ld";
import { env } from "@/env";
import { HomePage } from "@/features/home/home-page";
import { getHomeCollections } from "@/server/content/home";
import { getPageContent } from "@/server/content/pages";
import { getSiteSettings } from "@/server/content/site";

// Built ahead of time and refreshed at most every five minutes, so scheduled posts appear by themselves.
export const revalidate = 300;

export default async function Page() {
  const [content, collections, settings] = await Promise.all([getPageContent("home"), getHomeCollections(), getSiteSettings()]);
  return (
    <>
      <JsonLd
        data={{
          "@type": ["EducationalOrganization", "CafeOrCoffeeShop"],
          name: settings.name,
          description: settings.description,
          url: env.BETTER_AUTH_URL,
          logo: `${env.BETTER_AUTH_URL}/brand/logo-email.png`,
          email: settings.email,
          telephone: settings.phone ?? undefined,
          address: { "@type": "PostalAddress", streetAddress: settings.address, addressCountry: "NP" },
          sameAs: settings.social.map(({ href }) => href),
        }}
      />
      <HomePage content={content} collections={collections} />
    </>
  );
}
