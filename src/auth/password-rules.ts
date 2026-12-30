/** Shared by the server and the password form. */
export const minPasswordLength = 12;
export const maxPasswordLength = 128;

/** Words and keyboard runs that guessing programs try first, and words anyone would connect with the school. */
const guessable = /password|passwort|qwerty(uiop)?|asdf(ghjkl)?|zxcv(bnm)?|abc(d(ef?)?)?|letmein|welcome|admin(istrator)?|iloveyou|coffee|corner|barista|kathmandu|chabahil|nepal/g;

/** True when little is left once the predictable parts are taken away, such as "Password12345". */
export function isTooCommon(password: string) {
  const rest = password.toLowerCase().replace(guessable, "").replace(/[^\p{L}]/gu, "");
  return new Set(rest).size < 4;
}
