import { ActionButton } from "@/features/admin/components/action-button";
import { Badge } from "@/features/admin/components/page-parts";
import { eraseEntryAction, resendInquiryEmailAction, setArchivedAction } from "@/features/admin/actions/visitors";
import { activityDetail, activityLabel } from "@/features/admin/activity-labels";
import { emailName, emailStatusLabels } from "@/features/admin/labels";
import { formatDateTime } from "@/lib/dates";
import type { getTrail, listNotes, VisitorKind } from "@/server/admin/visitors";
import { NoteForm } from "./entry-forms";

/* Shared by the pages of one enquiry and one appointment. */

export function Notes({ kind, id, notes }: { kind: VisitorKind; id: string; notes: Awaited<ReturnType<typeof listNotes>> }) {
  return (
    <section>
      <h2 className="text-lg">Notes</h2>
      <p className="mt-1 text-[0.9375rem] text-espresso-700">Only staff can read these.</p>
      {notes.length > 0 && (
        <ul className="mt-4 grid gap-4">
          {notes.map((note) => (
            <li key={note.id} className="bg-caramel-100 px-4 py-3">
              <p className="break-words whitespace-pre-line">{note.body}</p>
              <p className="mt-1.5 text-sm text-espresso-700">
                {note.author ?? "Former staff member"}, {formatDateTime(note.createdAt)}
              </p>
            </li>
          ))}
        </ul>
      )}
      <NoteForm kind={kind} id={id} key={notes.length} />
    </section>
  );
}

type Trail = Awaited<ReturnType<typeof getTrail>>;

export function History({ entries, receivedAt }: { entries: Trail["history"]; receivedAt: Date }) {
  return (
    <section>
      <h2 className="text-lg">History</h2>
      <ol className="mt-3 border-t border-espresso-200">
        {entries.map((entry) => (
          <li key={entry.id} className="border-b border-espresso-200 py-2.5">
            <p>
              {activityLabel(entry.action)}
              {activityDetail(entry) && <span className="text-espresso-700">: {activityDetail(entry)}</span>}
            </p>
            <p className="text-sm text-espresso-700">
              {entry.actor ?? "Visitor"}, {formatDateTime(entry.createdAt)}
            </p>
          </li>
        ))}
        {/* Appointments log the request itself. */}
        {!entries.some(({ action }) => action === "appointment.requested") && (
          <li className="border-b border-espresso-200 py-2.5">
            <p>Received</p>
            <p className="text-sm text-espresso-700">{formatDateTime(receivedAt)}</p>
          </li>
        )}
      </ol>
    </section>
  );
}

const resendable = ["inquiry-staff", "inquiry-received"];

export function Emails({ kind, id, emails }: { kind: VisitorKind; id: string; emails: Trail["emails"] }) {
  // Only the newest attempt of each email can be repeated.
  const newest = new Set([...new Map([...emails].reverse().map((email) => [email.template, email.id])).values()]);
  return (
    <section>
      <h2 className="text-lg">Emails</h2>
      {emails.length === 0 && <p className="mt-2 text-espresso-700">None were sent.</p>}
      <ul className="mt-3 border-t border-espresso-200 empty:hidden">
        {emails.map((email) => (
          <li key={email.id} className="border-b border-espresso-200 py-2.5">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {emailName(email.template)}
              <Badge tone={email.status === "failed" ? "bad" : "calm"}>{emailStatusLabels[email.status]}</Badge>
            </p>
            <p className="text-sm break-words text-espresso-700">
              {email.recipient}, {formatDateTime(email.createdAt)}
            </p>
            {kind === "inquiry" && newest.has(email.id) && resendable.includes(email.template) && (
              <div className="-ml-2.5 flex flex-wrap">
                <ActionButton look="quiet" action={resendInquiryEmailAction.bind(null, id, email.template)} done="Sent again.">
                  Send again<span className="sr-only">: {emailName(email.template)}</span>
                </ActionButton>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Archive, restore, and delete for good once archived. */
export function ArchiveTools({ kind, id, archived, noun, list }: { kind: VisitorKind; id: string; archived: boolean; noun: string; list: string }) {
  if (!archived) return <ActionButton action={setArchivedAction.bind(null, kind, id, true)}>Archive</ActionButton>;
  return (
    <>
      <ActionButton action={setArchivedAction.bind(null, kind, id, false)}>Take out of the archive</ActionButton>
      <ActionButton
        look="danger"
        goTo={list}
        action={eraseEntryAction.bind(null, kind, id)}
        confirm={{ title: `Delete this ${noun} for good?`, body: "The visitor’s details, the notes and the email records are removed. This cannot be undone.", label: "Delete for good" }}
      >
        Delete for good
      </ActionButton>
    </>
  );
}

