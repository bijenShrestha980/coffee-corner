export const levelLabels = { beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced", all_levels: "All levels" } as const;

/** "4 weeks, Beginner". Leaves out what is not known. */
export const courseFacts = (course: { duration: string | null; level: keyof typeof levelLabels | null }) => [course.duration, course.level && levelLabels[course.level]].filter(Boolean).join(", ");
