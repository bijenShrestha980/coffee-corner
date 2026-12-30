import { destroyRecordAction, removeRecordAction, restoreRecordAction } from "@/features/admin/actions/records";
import type { RecordKind } from "@/features/admin/kinds";
import { ActionButton } from "./action-button";

type Props = { kind: RecordKind; id: string; title: string };

export function TrashButton({ kind, id, title, goTo }: Props & { goTo: string }) {
  return (
    <ActionButton look="danger" goTo={goTo} action={removeRecordAction.bind(null, kind, id)} confirm={{ title: `Move “${title}” to the trash?`, body: "It leaves the website at once. You can restore it from the trash.", label: "Move to trash" }}>
      Move to trash
    </ActionButton>
  );
}

export function TrashTools({ kind, id, title }: Props) {
  return (
    <div className="-mt-2.5 -ml-2.5 flex flex-wrap">
      <ActionButton look="quiet" action={restoreRecordAction.bind(null, kind, id)}>
        Restore<span className="sr-only"> {title}</span>
      </ActionButton>
      <ActionButton look="quiet" action={destroyRecordAction.bind(null, kind, id)} confirm={{ title: `Delete “${title}” for good?`, body: "This cannot be undone.", label: "Delete for good" }}>
        Delete for good<span className="sr-only">: {title}</span>
      </ActionButton>
    </div>
  );
}
