/**
 * Visitors type their own name and someone else's address could be used, so a "name" might be an advert.
 * Anything that does not look like a name is left out of the greeting.
 */
export const greeting = (name: string) => (/^[\p{L}\p{M}' -]{1,60}$/u.test(name) ? `Hello ${name},` : "Hello,");
