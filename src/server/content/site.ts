import "server-only";

export type SiteSettings = {
  name: string;
  description: string;
  address: string;
  email: string;
  /** Null until the school confirms it. The site hides empty details instead of showing dummies. */
  phone: string | null;
  social: { label: string; href: string }[];
};

/** Taken from the brand sheet. Phase 3 reads this from the website_settings table and keeps these as the seed. */
const defaults: SiteSettings = {
  name: "Coffee Corner",
  description: "Café and barista school in Chabahil, Kathmandu. Practical training in espresso, milk and latte art.",
  address: "Chabahil, Kathmandu, Nepal",
  email: "33coffeecorner@gmail.com",
  phone: null,
  social: [],
};

export async function getSiteSettings(): Promise<SiteSettings> {
  return defaults;
}
