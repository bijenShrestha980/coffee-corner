import "server-only";

import type { HomeCollections, HomeContent } from "@/features/home/types";

/**
 * Draft copy, limited to facts in the project brief and the brand sheet.
 * Phase 3 stores this in the database; these values become the seed.
 */
const defaults: HomeContent = {
  hero: {
    title: "Learn the craft of coffee.",
    intro: "Coffee Corner is a café and barista school in Chabahil, Kathmandu. Train by doing, from your first espresso to latte art.",
    primary: { label: "Explore courses", href: "/courses" },
    secondary: { label: "Book an appointment", href: "/book" },
  },
  intro: {
    title: "A café and a barista school in one place",
    body: "Skill with coffee comes from the hands. Our training is built around practice: espresso preparation, milk steaming and latte art, repeated until they feel natural.",
    link: { label: "About the school", href: "/about" },
    photos: [
      { src: "/images/mug.webp", alt: "White Coffee Corner mug on a woven cloth, with dried flowers behind it" },
      { src: "/images/lanyard.webp", alt: "Dark brown Coffee Corner lanyard with a metal ring" },
    ],
  },
  story: {
    title: "What you will practise",
    steps: [
      { title: "Espresso preparation", body: "Dose, tamp and extract. Learn to read the flow and adjust the grind until the shot tastes right." },
      { title: "Milk steaming", body: "Stretch and texture milk until the bubbles disappear and the surface turns glossy." },
      { title: "Latte art", body: "Bring the two together. Control the height, the flow and the movement of the pour." },
    ],
  },
  studio: {
    title: "Your turn. Pour something.",
    body: "Hold and move across the cup to pour. Every new line of milk pushes the others outward, which is how latte art gets its layers. Finish by drawing one stroke through the middle.",
  },
  reasons: {
    title: "Why train at Coffee Corner",
    items: [
      { title: "Hands-on from the start", body: "You learn at the machine, with a portafilter in your hand." },
      { title: "Professional instructors", body: "Get guidance while you work, so small mistakes are fixed early." },
      { title: "Relevant to the job", body: "The curriculum follows what cafés ask a barista to do." },
      { title: "Room to grow", body: "Build the skills and confidence to move forward in the coffee industry." },
    ],
    photo: { src: "/images/apron.webp", alt: "Brown leather Coffee Corner apron" },
  },
  certificate: {
    title: "Finish with a certificate",
    body: "Complete the Barista Training Program and receive a Coffee Corner certificate for your practical skills in espresso preparation, milk steaming and latte art.",
    link: { label: "See the courses", href: "/courses" },
    photo: { src: "/images/certificate.webp", alt: "Coffee Corner Certificate of Achievement in a dark leather folder, with a gold Professional Barista Training seal" },
  },
  closing: {
    title: "Come and see the bar before you decide",
    body: "Book a time to visit, meet us and ask about training. Or send a question and we will reply by email.",
    primary: { label: "Book an appointment", href: "/book" },
    secondary: { label: "Send an enquiry", href: "/contact" },
  },
};

export async function getHomeContent(): Promise<HomeContent> {
  return defaults;
}

/** Empty until the admin exists: we do not show invented courses, numbers or testimonials. */
export async function getHomeCollections(): Promise<HomeCollections> {
  return { courses: [], statistics: [], testimonials: [], gallery: [], stories: [] };
}
