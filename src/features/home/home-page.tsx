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
import type { HomeCollections, HomeContent } from "./types";

export function HomePage({ content, collections }: { content: HomeContent; collections: HomeCollections }) {
  return (
    <>
      <Hero content={content.hero} />
      <Intro content={content.intro} />
      <BeanBelt />
      <TrainingStory content={content.story} />
      <LatteStudio content={content.studio} />
      <Courses courses={collections.courses} />
      <Reasons content={content.reasons} />
      <Certificate content={content.certificate} />
      <Statistics items={collections.statistics} />
      <Testimonials items={collections.testimonials} />
      <Gallery photos={collections.gallery} />
      <Stories items={collections.stories} />
      <Closing content={content.closing} />
    </>
  );
}
