import { ExternalLink, Plus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { requireStaffPage } from "@/auth/staff";
import { AdminLink } from "@/components/ui/admin-button";
import { Notice } from "@/components/ui/field";
import { AdminHead, cellLink, Filters, Nothing, Pagination, PublishBadge, Table } from "@/features/admin/components/page-parts";
import { RecordManager } from "@/features/admin/components/record-manager";
import { Tabs } from "@/features/admin/components/tabs";
import { TrashButton, TrashTools } from "@/features/admin/components/trash-tools";
import { ContentForm } from "@/features/admin/form/connected-forms";
import { articleFields, articleSections, categoryFields } from "@/features/admin/form/sets";
import { formatDateTime, toLocalInput } from "@/lib/dates";
import { getArticleForStaff, listArticlesForStaff, listAuthors, listCategories, listTags, loadPhotos } from "@/server/admin/content";
import { pageSize, readPage, readQuery, type SearchParams } from "@/server/admin/query";

/* The blog and news have the same screens. Only the blog has tags. */

const kinds = {
  blog: { path: "/admin/blog", title: "Blog", noun: "blog post", record: "blogPost", category: "blogCategory", permission: "blog.manage", other: "Posts" },
  news: { path: "/admin/news", title: "News", noun: "news post", record: "newsPost", category: "newsCategory", permission: "news.manage", other: "News" },
} as const;
type Kind = keyof typeof kinds;

function ArticleTabs({ kind, current }: { kind: Kind; current: string }) {
  const { path, title, other } = kinds[kind];
  return (
    <Tabs
      label={title}
      current={`${path}${current}`}
      items={[
        { label: other, href: path },
        { label: "Categories", href: `${path}/categories` },
        ...(kind === "blog" ? [{ label: "Tags", href: `${path}/tags` }] : []),
        { label: "Trash", href: `${path}?view=trash` },
      ]}
    />
  );
}

export async function ArticleList({ kind, searchParams }: { kind: Kind; searchParams: SearchParams }) {
  const { path, title, noun, record, permission } = kinds[kind];
  await requireStaffPage(permission);
  const { page: pageValue, ...filters } = await readQuery(searchParams, ["q", "status", "category", "view", "page"]);
  const page = readPage(pageValue);
  const inTrash = filters.view === "trash";
  const [{ rows, total }, categories] = await Promise.all([listArticlesForStaff(kind, filters, page), listCategories(kind)]);
  return (
    <>
      <AdminHead title={title}>
        <AdminLink look="primary" href={`${path}/new`}>
          <Plus aria-hidden="true" />
          Write a {noun}
        </AdminLink>
      </AdminHead>
      <ArticleTabs kind={kind} current={inTrash ? "?view=trash" : ""} />
      <Filters
        action={path}
        search="Search title or introduction"
        values={{ q: filters.q, status: filters.status, category: filters.category }}
        keep={{ view: filters.view }}
        filters={[
          { name: "status", label: "Status", all: "Any status", options: [{ value: "draft", label: "Draft" }, { value: "scheduled", label: "Scheduled" }, { value: "published", label: "Published" }, { value: "archived", label: "Archived" }] },
          ...(categories.length > 0 ? [{ name: "category", label: "Category", all: "Any category", options: categories.map(({ slug, name }) => ({ value: slug, label: name })) }] : []),
        ]}
      />
      {rows.length === 0 ? (
        <Nothing>{filters.q || filters.status || filters.category ? "Nothing matches these filters." : inTrash ? "The trash is empty." : `There is no ${noun} yet.`}</Nothing>
      ) : (
        <Table label={title} head={["Title", "Status", "Publish date", "Category", inTrash ? "Actions" : "Author"]}>
          {rows.map((row) => (
            <tr key={row.id}>
              <td className="max-w-[24rem] break-words">
                {inTrash ? (
                  row.title
                ) : (
                  <Link href={`${path}/${row.id}`} className={cellLink}>
                    {row.title}
                  </Link>
                )}
              </td>
              <td>
                <PublishBadge status={row.status} publishedAt={row.publishedAt} />
              </td>
              <td className="whitespace-nowrap">{row.publishedAt ? formatDateTime(row.publishedAt) : ""}</td>
              <td>{row.category ?? ""}</td>
              <td>{inTrash ? <TrashTools kind={record} id={row.id} title={row.title} /> : (row.author ?? "")}</td>
            </tr>
          ))}
        </Table>
      )}
      <Pagination path={path} page={page} total={total} size={pageSize} values={filters} />
    </>
  );
}

/** Writes a new article when there is no `params`. */
export async function ArticleEditor({ kind, params, searchParams }: { kind: Kind; params?: Promise<{ id: string }>; searchParams?: SearchParams }) {
  const { path, title, noun, record, permission } = kinds[kind];
  const staff = await requireStaffPage(permission);
  let post: Awaited<ReturnType<typeof getArticleForStaff>> = null;
  if (params) {
    const { success, data: id } = z.uuid().safeParse((await params).id);
    post = success ? await getArticleForStaff(kind, id) : null;
    if (!post || post.deletedAt) notFound();
  }
  const [categories, tags, authors, photos] = await Promise.all([listCategories(kind), kind === "blog" ? listTags() : null, listAuthors(), loadPhotos([post?.coverId ?? null])]);
  const options = (list: { id: string; name: string }[]) => list.map(({ id, name }) => ({ value: id, label: name }));
  const created = searchParams && (await searchParams).created === "1";
  const isLive = post?.status === "published" && post.publishedAt !== null && post.publishedAt <= new Date();
  return (
    <>
      <AdminHead title={post?.title ?? `New ${noun}`} crumbs={[{ label: title, href: path }]}>
        {post && isLive && (
          <AdminLink href={`/${kind}/${post.slug}`} target="_blank">
            <ExternalLink aria-hidden="true" />
            See it on the website
          </AdminLink>
        )}
      </AdminHead>
      {created && (
        <div className="mb-8">
          <Notice tone="success">Saved. You can keep working on it here.</Notice>
        </div>
      )}
      <ContentForm
        kind={record}
        id={post?.id ?? null}
        path={path}
        fields={articleFields({ categories: options(categories), tags: tags && options(tags), authors: options(authors) })}
        sections={articleSections(kind === "blog")}
        photos={photos}
        values={
          post
            ? { title: post.title, slug: post.slug, excerpt: post.excerpt, body: post.body, coverId: post.coverId, categoryId: post.categoryId, tagIds: post.tagIds, authorId: post.authorId, status: post.status, publishedAt: toLocalInput(post.publishedAt), isFeatured: post.isFeatured, seoTitle: post.seoTitle, seoDescription: post.seoDescription }
            : { status: "draft", authorId: staff.id }
        }
      >
        {post && <TrashButton kind={record} id={post.id} title={post.title} goTo={path} />}
      </ContentForm>
    </>
  );
}

export async function ArticleCategories({ kind }: { kind: Kind }) {
  const { title, category, permission, path } = kinds[kind];
  await requireStaffPage(permission);
  const categories = await listCategories(kind);
  return (
    <>
      <AdminHead title="Categories" crumbs={[{ label: title, href: path }]} />
      <ArticleTabs kind={kind} current="/categories" />
      <RecordManager kind={category} fields={categoryFields} empty="There are no categories yet. Visitors can filter by them." rows={categories.map(categoryRow)} />
    </>
  );
}

export async function BlogTags() {
  await requireStaffPage("blog.manage");
  const tags = await listTags();
  return (
    <>
      <AdminHead title="Tags" crumbs={[{ label: "Blog", href: "/admin/blog" }]} />
      <ArticleTabs kind="blog" current="/tags" />
      <RecordManager kind="blogTag" fields={categoryFields} empty="There are no tags yet. Tags connect articles about the same topic." rows={tags.map(categoryRow)} />
    </>
  );
}

export const categoryRow = ({ id, name, slug, used }: { id: string; name: string; slug: string; used: number }) => ({
  id,
  title: name,
  detail: used === 1 ? "1 entry" : `${used} entries`,
  values: { name, slug },
  deleteNote: used > 0 ? `${used === 1 ? "1 entry loses" : `${used} entries lose`} this label. Nothing else about ${used === 1 ? "it" : "them"} changes.` : undefined,
});
