import { ChevronLeft, ChevronRight } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import type { ReactNode } from "react";

import { AdminButton, AdminLink } from "@/components/ui/admin-button";
import type { Option } from "@/features/admin/form/fields";
import { type AppointmentStatus, appointmentStatusLabels, type InquiryStatus, inquiryStatusLabels } from "@/features/admin/labels";
import { cn } from "@/lib/cn";

export type Crumb = { label: string; href: string };

/** Breadcrumbs, title and the main actions of an admin page. */
export function AdminHead({ title, crumbs = [], children }: { title: string; crumbs?: Crumb[]; children?: ReactNode }) {
  return (
    <div className="mb-8">
      {crumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="mb-1 text-[0.9375rem] text-espresso-700">
          <ol className="flex flex-wrap items-center gap-x-1.5">
            {crumbs.map((crumb) => (
              <li key={crumb.href} className="flex items-center gap-1.5">
                <Link href={crumb.href} className="py-1 underline-offset-4 hover:underline">
                  {crumb.label}
                </Link>
                <ChevronRight aria-hidden="true" className="size-3.5" />
              </li>
            ))}
            <li aria-current="page" className="max-w-[24ch] truncate sm:max-w-[50ch]">
              {title}
            </li>
          </ol>
        </nav>
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <h1 className="min-w-0 text-[clamp(1.6rem,3vw,2.1rem)] leading-tight tracking-[-0.03em] break-words">{title}</h1>
        {children && <div className="flex flex-wrap gap-2">{children}</div>}
      </div>
    </div>
  );
}

export type Filter = { name: string; label: string; options: Option[]; all: string };

/** Search and filters. A plain form that puts its values in the address, so lists can be bookmarked and shared. */
export function Filters({ action, search, filters = [], values, keep = {} }: { action: string; search?: string; filters?: Filter[]; values: Record<string, string>; /** Values that stay as they are, such as the current view. */ keep?: Record<string, string> }) {
  const used = [search && values.q, ...filters.map(({ name }) => values[name])].some(Boolean);
  const box = "mt-1 block min-h-11 w-full border border-espresso-500 bg-white px-3";
  const kept = Object.entries(keep).filter(([, value]) => value);
  return (
    // A new key empties the boxes when the filters are cleared.
    <Form key={JSON.stringify(values)} action={action} role="search" className="mb-6 flex flex-wrap items-end gap-3">
      {kept.map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {search && (
        <label className="block grow basis-56 text-[0.9375rem] sm:max-w-sm">
          {search}
          <input type="search" name="q" defaultValue={values.q} className={box} />
        </label>
      )}
      {filters.map((filter) => (
        <label key={filter.name} className="block grow basis-40 text-[0.9375rem] sm:max-w-56">
          {filter.label}
          <select name={filter.name} defaultValue={values[filter.name]} className={box}>
            <option value="">{filter.all}</option>
            {filter.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      ))}
      <AdminButton type="submit">Show</AdminButton>
      {used && (
        <AdminLink look="quiet" href={`${action}${kept.length > 0 ? `?${new URLSearchParams(kept)}` : ""}`}>
          Clear
        </AdminLink>
      )}
    </Form>
  );
}

export function Pagination({ path, page, total, size, values }: { path: string; page: number; total: number; size: number; values: Record<string, string> }) {
  const pages = Math.max(1, Math.ceil(total / size));
  if (pages === 1 && page === 1) return null;
  const href = (to: number) => `${path}?${new URLSearchParams([...Object.entries(values).filter(([, value]) => value), ...(to > 1 ? [["page", String(to)]] : [])] as [string, string][])}`;
  return (
    <nav aria-label="Pages" className="mt-6 flex items-center gap-3">
      {page > 1 && (
        <AdminLink href={href(Math.min(page - 1, pages))}>
          <ChevronLeft aria-hidden="true" />
          Previous
        </AdminLink>
      )}
      <p className="text-[0.9375rem]">
        Page {page} of {pages}
      </p>
      {page < pages && (
        <AdminLink href={href(page + 1)}>
          Next
          <ChevronRight aria-hidden="true" />
        </AdminLink>
      )}
    </nav>
  );
}

/** The table scrolls sideways inside its own box when the screen is too narrow. */
export function Table({ label, head, children }: { label: string; head: string[]; children: ReactNode }) {
  return (
    <div className="relative overflow-x-auto border-t border-espresso-300" tabIndex={0} role="region" aria-label={label}>
      <table className="w-full min-w-[42rem] text-left text-[0.9375rem]">
        <thead>
          <tr className="border-b border-espresso-300 text-espresso-700">
            {head.map((title) => (
              <th key={title} scope="col" className="py-2.5 pr-5 font-medium">
                {title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&_td]:py-3 [&_td]:pr-5 [&_td]:align-top [&_tr]:border-b [&_tr]:border-espresso-200">{children}</tbody>
      </table>
    </div>
  );
}

export const cellLink = "font-medium underline decoration-espresso-300 underline-offset-4 hover:decoration-espresso";

export function Nothing({ children }: { children: ReactNode }) {
  return <div className="border-y border-espresso-200 py-10 text-espresso-700">{children}</div>;
}

const badgeTones = {
  /** Someone has to do something. */
  attention: "bg-caramel text-white",
  good: "bg-success text-white",
  bad: "bg-danger text-white",
  calm: "bg-caramel-100 text-espresso",
};
export type BadgeTone = keyof typeof badgeTones;

export function Badge({ tone = "calm", children }: { tone?: BadgeTone; children: ReactNode }) {
  return <span className={cn("inline-block px-2 py-0.5 text-sm font-medium whitespace-nowrap", badgeTones[tone])}>{children}</span>;
}

const inquiryTones: Record<InquiryStatus, BadgeTone> = { new: "attention", in_progress: "calm", answered: "good", closed: "calm", spam: "bad" };
export const InquiryBadge = ({ status }: { status: InquiryStatus }) => <Badge tone={inquiryTones[status]}>{inquiryStatusLabels[status]}</Badge>;

const appointmentTones: Record<AppointmentStatus, BadgeTone> = { pending: "attention", confirmed: "good", rescheduled: "good", completed: "calm", cancelled: "bad", rejected: "bad" };
export const AppointmentBadge = ({ status }: { status: AppointmentStatus }) => <Badge tone={appointmentTones[status]}>{appointmentStatusLabels[status]}</Badge>;

/** What visitors can see of a course or post right now. */
export function PublishBadge({ status, publishedAt }: { status: "draft" | "published" | "archived"; publishedAt: Date | null }) {
  if (status === "draft") return <Badge>Draft</Badge>;
  if (status === "archived") return <Badge>Archived</Badge>;
  return publishedAt && publishedAt > new Date() ? <Badge tone="attention">Scheduled</Badge> : <Badge tone="good">Published</Badge>;
}

export function DetailList({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="border-t border-espresso-200">
      {items
        .filter(({ value }) => value !== null && value !== undefined && value !== "")
        .map(({ label, value }) => (
          <div key={label} className="grid gap-x-6 border-b border-espresso-200 py-3 sm:grid-cols-[10rem_1fr]">
            <dt className="text-espresso-700">{label}</dt>
            <dd className="min-w-0 break-words">{value}</dd>
          </div>
        ))}
    </dl>
  );
}
