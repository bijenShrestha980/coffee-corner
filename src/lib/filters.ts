export type Filter = { slug: string; name: string };

/** Each filter once, in the order it first appears. */
export function uniqueFilters(filters: (Filter | null | undefined)[]): Filter[] {
  return [...new Map(filters.flatMap((filter) => (filter ? [[filter.slug, { slug: filter.slug, name: filter.name }] as const] : []))).values()];
}
