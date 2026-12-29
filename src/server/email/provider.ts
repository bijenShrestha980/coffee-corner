import "server-only";

export type OutgoingEmail = {
  /** Repeated deliveries with the same id are sent once. */
  id: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
};

/** To change email service, write another implementation of this and return it from ./index.ts. */
export interface EmailProvider {
  readonly name: string;
  /** Resolves with the service's own message id, or throws. */
  send(email: OutgoingEmail): Promise<{ messageId: string }>;
}
