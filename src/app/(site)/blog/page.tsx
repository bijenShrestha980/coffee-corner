import { EmptyState } from "@/components/site/empty-state";
import { PageHead } from "@/components/site/page-head";
import { ButtonLink } from "@/components/ui/button-link";
import { ArticleIndex } from "@/features/articles/article-index";
import { listArticles } from "@/server/content/articles";
import { pageMetadata } from "@/server/content/metadata";

export const revalidate = 300;
export const generateMetadata = () => pageMetadata("blog", { title: "Blog", description: "Notes on coffee, technique and learning the craft." });

export default async function BlogIndex() {
  const articles = await listArticles("blog");
  return (
    <>
      <PageHead title="Blog" lead="Notes on coffee, technique and learning the craft." />
      {articles.length > 0 ? (
        <ArticleIndex kind="blog" articles={articles} />
      ) : (
        <EmptyState title="The first article is being written">
          <p>In the meantime, see what you can learn with us.</p>
          <ButtonLink tone="dark" href="/courses" className="mt-7">
            Explore courses
          </ButtonLink>
        </EmptyState>
      )}
    </>
  );
}
