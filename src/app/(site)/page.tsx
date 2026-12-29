import { HomePage } from "@/features/home/home-page";
import { getHomeCollections, getHomeContent } from "@/server/content/home";

export default async function Page() {
  const [content, collections] = await Promise.all([getHomeContent(), getHomeCollections()]);
  return <HomePage content={content} collections={collections} />;
}
