import { levelLabels } from "@/features/courses/labels";
import type { Field, Fields, Option } from "./fields";
import type { FormSection } from "./record-form";

/* The fields of every form in the admin. The matching rules are in src/server/admin/records.ts and the page schemas. */

const options = (labels: Record<string, string>): Option[] => Object.entries(labels).map(([value, label]) => ({ value, label }));

const slug: Field = { kind: "text", label: "Web address", hint: "The last part of the page’s address. Leave it empty to make one from the title. Changing it later breaks old links.", optional: true, max: 80 };
const status: Field = { kind: "select", label: "Status", options: options({ draft: "Draft, only staff see it", published: "Published", archived: "Archived, off the website" }) };
const seoTitle: Field = { kind: "text", label: "Title in search results", hint: "The normal title is used when this is empty.", optional: true, max: 120 };
const seoDescription: Field = { kind: "area", label: "Description in search results", hint: "One or two sentences. The short text is used when this is empty.", optional: true, max: 300, rows: 3 };
const visible: Field = { kind: "switch", label: "Show on the website" };

export const categoryFields: Fields = {
  name: { kind: "text", label: "Name", max: 60 },
  slug: { ...slug, hint: "Used in links to this list. Leave it empty to make one from the name." } as Field,
};

export const courseFields = (choices: { categories: Option[]; instructors: Option[] }): Fields => ({
  title: { kind: "text", label: "Title", max: 120 },
  summary: { kind: "area", label: "Short text", hint: "Shown in lists and at the top of the course page.", max: 300, rows: 3 },
  description: { kind: "rich", label: "Full description", optional: true },
  curriculum: {
    kind: "list",
    label: "What the course covers",
    item: "part",
    optional: true,
    fields: { title: { kind: "text", label: "Title", max: 120 }, topics: { kind: "lines", label: "Topics", hint: "One per line.", optional: true, rows: 3 } },
  },
  outcomes: { kind: "lines", label: "After the course, students can", hint: "One per line.", optional: true },
  requirements: { kind: "lines", label: "Before you start", hint: "What students need to know or bring. One per line.", optional: true },
  imageIds: { kind: "images", label: "Photos on the course page", optional: true },
  status,
  isFeatured: { kind: "switch", label: "Feature on the homepage", hint: "Featured courses come first there." },
  coverId: { kind: "image", label: "Main image", optional: true },
  categoryId: { kind: "select", label: "Category", options: choices.categories, empty: "No category", optional: true },
  level: { kind: "select", label: "Level", options: options(levelLabels), empty: "Not stated", optional: true },
  duration: { kind: "text", label: "Length", hint: "For example: 4 weeks, 2 hours a day.", optional: true, max: 80 },
  schedule: { kind: "text", label: "Schedule", hint: "For example: Sunday to Friday, 7 to 9 am.", optional: true, max: 200 },
  instructorIds: { kind: "choices", label: "Taught by", options: choices.instructors, none: "Add instructors first.", optional: true },
  slug,
  seoTitle,
  seoDescription,
});
export const courseSections: FormSection[] = [
  { title: "Course", names: ["title", "summary", "description"] },
  { title: "Content", names: ["curriculum", "outcomes", "requirements", "imageIds"] },
  { title: "Publishing", names: ["status", "isFeatured", "coverId"], aside: true },
  { title: "Details", hint: "Empty details are left out of the page.", names: ["categoryId", "level", "duration", "schedule", "instructorIds"], aside: true },
  { title: "Address and search", names: ["slug", "seoTitle", "seoDescription"], aside: true },
];

export const articleFields = (choices: { categories: Option[]; tags: Option[] | null; authors: Option[] }): Fields => ({
  title: { kind: "text", label: "Title", max: 160 },
  excerpt: { kind: "area", label: "Introduction", hint: "One or two sentences, shown in lists and above the text.", optional: true, max: 400, rows: 3 },
  body: { kind: "rich", label: "Text", optional: true },
  status,
  publishedAt: { kind: "text", type: "datetime-local", label: "Publish on", hint: "Nepal time. Leave it empty to publish now. A later time keeps it hidden until then.", optional: true },
  isFeatured: { kind: "switch", label: "Show large at the top of the list" },
  coverId: { kind: "image", label: "Main image", optional: true },
  categoryId: { kind: "select", label: "Category", options: choices.categories, empty: "No category", optional: true },
  ...(choices.tags && { tagIds: { kind: "choices", label: "Tags", options: choices.tags, none: "There are no tags yet.", optional: true } satisfies Field }),
  authorId: { kind: "select", label: "Author", options: choices.authors, empty: "Do not name anyone", optional: true },
  slug,
  seoTitle,
  seoDescription,
});
export const articleSections = (hasTags: boolean): FormSection[] => [
  { title: "Article", names: ["title", "excerpt", "body"] },
  { title: "Publishing", names: ["status", "publishedAt", "isFeatured", "coverId"], aside: true },
  { title: "Details", names: ["categoryId", ...(hasTags ? ["tagIds"] : []), "authorId"], aside: true },
  { title: "Address and search", names: ["slug", "seoTitle", "seoDescription"], aside: true },
];

export const instructorFields: Fields = {
  name: { kind: "text", label: "Name", max: 100 },
  jobTitle: { kind: "text", label: "Job title", max: 100 },
  bio: { kind: "area", label: "About this person", optional: true, max: 1200, rows: 5 },
  photoId: { kind: "image", label: "Photo", optional: true },
  isVisible: visible,
};

export const testimonialFields = (courses: Option[]): Fields => ({
  name: { kind: "text", label: "Name of the student", max: 100 },
  quote: { kind: "area", label: "What they said", hint: "Use their own words, and ask them before you publish it.", max: 800, rows: 5 },
  courseId: { kind: "select", label: "Course", options: courses, empty: "Not stated", optional: true },
  photoId: { kind: "image", label: "Photo", optional: true },
  isVisible: visible,
});

export const statisticFields: Fields = {
  label: { kind: "text", label: "What it counts", hint: "For example: students trained.", max: 60 },
  value: { kind: "number", label: "Number", hint: "Only use figures you can prove.", min: 0 },
  suffix: { kind: "text", label: "After the number", hint: "For example % or +.", optional: true, max: 8, width: "short" },
  isVisible: visible,
};

export const galleryFields = (categories: Option[]): Fields => ({
  mediaId: { kind: "image", label: "Image" },
  caption: { kind: "text", label: "Caption", optional: true, max: 200 },
  categoryId: { kind: "select", label: "Category", options: categories, empty: "No category", optional: true },
  isFeatured: { kind: "switch", label: "Show on the homepage first" },
});

export const appointmentTypeFields: Fields = {
  name: { kind: "text", label: "Name", max: 80 },
  description: { kind: "area", label: "Description", optional: true, max: 300, rows: 3 },
  durationMinutes: { kind: "number", label: "Length in minutes", min: 5, max: 480 },
  isActive: { kind: "switch", label: "Visitors can choose this" },
};

/* Pages */

const heading: Field = { kind: "text", label: "Heading", max: 160 };
const words: Field = { kind: "area", label: "Text", max: 600 };
const long: Field = { kind: "area", label: "Text", hint: "Leave an empty line between paragraphs.", max: 4000, rows: 9 };
const link = (label: string): Field => ({
  kind: "group",
  label,
  fields: { label: { kind: "text", label: "Words", max: 40 }, href: { kind: "text", label: "Goes to", hint: "A page such as /courses, or an address that starts with https://" } },
});
const onePhoto = (optional = false): Field => ({ kind: "photo", label: "Image", optional });
const pointFields: Fields = { title: { kind: "text", label: "Title", max: 160 }, body: { kind: "area", label: "Text", max: 600, rows: 3 } };
const closing: Fields = { title: heading, body: words, primary: link("Main button"), secondary: link("Second link") };
const textSection: Fields = { title: heading, body: long, photo: onePhoto(true) };
const legal: Record<string, PageSectionInfo> = {
  document: {
    title: "Document",
    fields: { title: heading, updatedOn: { kind: "text", type: "date", label: "Last updated", width: "short" }, body: { kind: "rich", label: "Text" } },
  },
};

export type PageSectionInfo = { title: string; hint?: string; fields: Fields };

/** The same pages and sections as src/features/pages.ts, with a name and a form for each. */
export const pageForms: Record<"home" | "about" | "privacy" | "terms", { title: string; path: string; sections: Record<string, PageSectionInfo> }> = {
  home: {
    title: "Homepage",
    path: "/",
    sections: {
      hero: { title: "Opening", hint: "The large heading beside the coffee bean.", fields: { title: heading, intro: words, primary: link("Main button"), secondary: link("Second link") } },
      intro: {
        title: "Introduction",
        fields: { title: heading, body: words, link: link("Link"), photos: { kind: "photos", label: "Images", hint: "Up to two. The first one is shown large.", count: 2, optional: true } },
      },
      story: { title: "Training story", hint: "Three steps that go with the espresso, milk and latte art drawings.", fields: { title: heading, steps: { kind: "list", label: "Steps", item: "step", fixed: true, fields: pointFields } } },
      studio: { title: "Latte art cup", fields: { title: heading, body: words } },
      reasons: { title: "Reasons to train", fields: { title: heading, items: { kind: "list", label: "Reasons", item: "reason", count: 6, fields: pointFields }, photo: onePhoto(true) } },
      certificate: { title: "Certificate", fields: { title: heading, body: words, link: link("Link"), photo: onePhoto() } },
      closing: { title: "Closing", hint: "The last band before the footer.", fields: closing },
    },
  },
  about: {
    title: "About",
    path: "/about",
    sections: {
      intro: { title: "Opening", fields: { title: heading, intro: words } },
      story: { title: "Our story", fields: textSection },
      philosophy: { title: "How we teach", fields: { title: heading, body: words, points: { kind: "list", label: "Ideas", item: "idea", count: 6, optional: true, fields: pointFields } } },
      mission: { title: "Mission and vision", fields: { mission: { kind: "area", label: "Mission", max: 600 }, vision: { kind: "area", label: "Vision", max: 600 } } },
      history: { title: "History", fields: textSection },
      facilities: { title: "Facilities", fields: textSection },
      instructors: { title: "Instructors", hint: "The people themselves are under Instructors in the menu.", fields: { title: heading, body: { ...words, optional: true, nullable: true } as Field } },
      closing: { title: "Closing", fields: closing },
    },
  },
  privacy: { title: "Privacy policy", path: "/privacy", sections: legal },
  terms: { title: "Terms and conditions", path: "/terms", sections: legal },
};

/* Settings */

const address: Field = { kind: "text", label: "Address", hint: "Starts with https://", type: "url" };
const picture = (label: string, hint: string): Field => ({ kind: "photo", sized: true, label, hint, optional: true });

export const settingsForms = {
  general: {
    title: "General",
    fields: {
      name: { kind: "text", label: "Website name", max: 80 },
      description: { kind: "area", label: "Short description", hint: "Used by search engines.", max: 300, rows: 3 },
      logo: picture("Logo", "Use a light version with a transparent background: it always stands on dark brown. The Coffee Corner logo is used while this is empty, and always in emails."),
    },
  },
  contact: {
    title: "Contact",
    fields: {
      address: { kind: "text", label: "Address", max: 200 },
      email: { kind: "text", type: "email", label: "Public email address" },
      phone: { kind: "text", type: "tel", label: "Phone number", hint: "Hidden while this is empty.", optional: true, nullable: true, max: 40 },
      mapQuery: { kind: "text", label: "Place on Google Maps", hint: "What to search for. The name and address are used when this is empty.", optional: true, nullable: true, max: 200 },
      social: { kind: "list", label: "Social media", item: "link", count: 12, optional: true, fields: { label: { kind: "text", label: "Name", hint: "For example: Instagram.", max: 40 }, href: address } },
    },
  },
  hours: {
    title: "Opening hours",
    fields: {
      rows: {
        kind: "list",
        label: "Opening hours",
        hint: "Shown on the contact page. The times visitors can book are under Appointments, Availability.",
        item: "line",
        count: 10,
        optional: true,
        fields: { days: { kind: "text", label: "Days", hint: "For example: Sunday to Friday.", max: 60 }, time: { kind: "text", label: "Time", hint: "For example: 8 am to 6 pm.", max: 60 } },
      },
    },
  },
  footer: {
    title: "Footer",
    fields: {
      text: { kind: "area", label: "Text under the logo", optional: true, nullable: true, max: 300, rows: 3 },
      links: { kind: "list", label: "Extra links", hint: "Shown after the links to the main pages.", item: "link", count: 12, optional: true, fields: { label: { kind: "text", label: "Words", max: 40 }, href: { kind: "text", label: "Goes to", hint: "A page such as /courses, or an address that starts with https://" } } },
      copyright: { kind: "text", label: "Text after the © sign and year", hint: "The website name is used when this is empty.", optional: true, nullable: true, max: 120 },
    },
  },
  appointments: {
    title: "Appointments",
    fields: {
      autoConfirm: { kind: "switch", label: "Confirm appointments automatically", hint: "When this is off, each request waits until someone approves it." },
      minNoticeHours: { kind: "number", label: "Shortest notice, in hours", hint: "How long before the appointment visitors can still book.", min: 0, max: 720 },
      maxDaysAhead: { kind: "number", label: "How many days ahead visitors can book", min: 1, max: 180 },
      timeZone: { kind: "text", label: "Time zone", hint: "Asia/Kathmandu is Nepal time.", max: 60 },
    },
  },
  seo: {
    title: "Search and sharing",
    fields: {
      homeTitle: { kind: "text", label: "Title of the homepage in search results", optional: true, nullable: true, max: 120 },
      description: { kind: "area", label: "Default description", hint: "For pages without a description of their own.", optional: true, nullable: true, max: 300, rows: 3 },
      shareImage: picture("Image for shared links", "Shown when someone shares a page. 1200 by 630 pixels works best."),
      pages: { kind: "group", label: "Single pages", hint: "Courses, blog posts and news have these fields in their own forms.", fields: {} },
    },
  },
  email: {
    title: "Email",
    fields: { notifyAddress: { kind: "text", type: "email", label: "Send enquiries and appointment requests to" } },
  },
  notifications: {
    title: "Notifications",
    fields: {
      emailOnInquiry: { kind: "switch", label: "Email the school about new enquiries" },
      emailOnAppointment: { kind: "switch", label: "Email the school about new appointment requests" },
      pushOnInquiry: { kind: "switch", label: "Push notification for new enquiries" },
      pushOnAppointment: { kind: "switch", label: "Push notification for new appointment requests" },
      pushOnPublish: { kind: "switch", label: "Push notification when a colleague publishes something" },
    },
  },
} satisfies Record<string, { title: string; fields: Fields }>;

const seoPageNames = { about: "About", courses: "Courses", gallery: "Gallery", news: "News", blog: "Blog", contact: "Contact", book: "Book an appointment" };
settingsForms.seo.fields.pages.fields = Object.fromEntries(
  Object.entries(seoPageNames).map(([key, label]) => [
    key,
    { kind: "group", label, fields: { title: { kind: "text", label: "Title", optional: true, nullable: true, max: 120 }, description: { kind: "area", label: "Description", optional: true, nullable: true, max: 300, rows: 2 } } } satisfies Field,
  ]),
);
