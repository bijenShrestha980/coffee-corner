import { EmptyState } from "@/components/site/empty-state";
import { PageHead } from "@/components/site/page-head";
import { ButtonLink } from "@/components/ui/button-link";
import { ArticleIndex } from "@/features/articles/article-index";
import { listArticles } from "@/server/content/articles";
import { pageMetadata } from "@/server/content/metadata";

export const revalidate = 300;
export const generateMetadata = () => pageMetadata("news", { title: "News", description: "Announcements, new courses and events from the school." });

export default async function NewsIndex() {
  const articles = await listArticles("news");
  return (
    <>
      <PageHead title="News" lead="Announcements, new courses and events from the school." />
      {articles.length > 0 ? (
        <ArticleIndex kind="news" articles={articles} />
      ) : (
        <EmptyState title="Nothing to announce yet">
          <p>In the meantime, see what you can learn with us.</p>
          <ButtonLink tone="dark" href="/courses" className="mt-7">
            Explore courses
          </ButtonLink>
        </EmptyState>
      )}
    </>
  );
}
