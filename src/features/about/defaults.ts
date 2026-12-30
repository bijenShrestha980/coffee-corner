import type { AboutContent } from "./schema";

/**
 * Limited to facts in the project brief and the brand sheet. Mission, history and facilities have no text yet:
 * only the school can write them, and those sections stay hidden until it does.
 */
export const aboutDefaults: Partial<AboutContent> = {
  intro: {
    title: "A school with its own café",
    intro: "Coffee Corner is a café and barista school in Chabahil, Kathmandu. We teach people to make good coffee by letting them make it.",
  },
  story: {
    title: "Coffee is a craft you learn with your hands",
    body: "You can read about extraction for a week and still pull a sour shot. What changes that is standing at the machine, tasting, adjusting and trying again.\n\nThat is how we train. You work on espresso preparation, milk steaming and latte art until the movements feel natural, with someone beside you who notices what to fix.",
    photo: { src: "/images/apron.webp", alt: "Brown leather Coffee Corner apron" },
  },
  philosophy: {
    title: "How we teach",
    body: "Three ideas shape every session.",
    points: [
      { title: "Practice comes first", body: "Theory is short and tied to what is in your cup. Most of your time goes into making coffee." },
      { title: "Feedback while you work", body: "Small mistakes are easiest to fix the moment they happen, before they become habits." },
      { title: "Skills a café can use", body: "We work on what a barista does every day: consistent espresso, well-textured milk and a clean pour." },
    ],
  },
  instructors: { title: "Who you will learn from", body: null },
  closing: {
    title: "Come and meet us",
    body: "Book a time to visit the school in Chabahil, or send a question first.",
    primary: { label: "Book an appointment", href: "/book" },
    secondary: { label: "Send an enquiry", href: "/contact" },
  },
};
