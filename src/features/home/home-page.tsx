import { LatteStudio } from "./latte/latte-studio";
import { BeanBelt } from "./sections/bean-belt";
import { Certificate } from "./sections/certificate";
import { Closing } from "./sections/closing";
import { Courses } from "./sections/courses";
import { Gallery } from "./sections/gallery";
import { Hero } from "./sections/hero";
import { Intro } from "./sections/intro";
import { Reasons } from "./sections/reasons";
import { Statistics } from "./sections/statistics";
import { Stories } from "./sections/stories";
import { Testimonials } from "./sections/testimonials";
import { TrainingStory } from "./story/training-story";
import type { VisibleHomeContent } from "./schema";
import type { HomeCollections } from "./types";

export function HomePage({ content, collections }: { content: VisibleHomeContent; collections: HomeCollections }) {
  return (
    <>
      {content.hero && <Hero content={content.hero} />}
      {content.intro && <Intro content={content.intro} />}
      <BeanBelt />
      {content.story && <TrainingStory content={content.story} />}
      {content.studio && <LatteStudio content={content.studio} />}
      <Courses courses={collections.courses} />
      {content.reasons && <Reasons content={content.reasons} />}
      {content.certificate && <Certificate content={content.certificate} />}
      <Statistics items={collections.statistics} />
      <Testimonials items={collections.testimonials} />
      <Gallery photos={collections.gallery} />
      <Stories items={collections.stories} />
      {content.closing && <Closing content={content.closing} />}
    </>
  );
}
