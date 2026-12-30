"use client";

import { UserPlus } from "lucide-react";
import { type FormEvent, useState, useTransition } from "react";

import { AdminButton } from "@/components/ui/admin-button";
import { Dialog } from "@/components/ui/dialog";
import { Checkbox, Notice, SelectField, TextField } from "@/components/ui/field";
import { changeOwnNameAction, changeRoleAction, inviteStaffAction, resendInvitationAction, setRolePermissionsAction } from "@/features/admin/actions/staff";
import type { Option } from "@/features/admin/form/fields";
import { ReadyFields, useReady } from "@/features/admin/form/ready";
import type { ActionResult } from "@/features/admin/result";

const offline: ActionResult<never> = { ok: false, message: "The site could not be reached. Nothing was saved.", errors: {} };

/** Shown when an invitation could not be emailed, so that it can be passed on another way. */
function InviteLink({ link }: { link: string }) {
  return (
    <div className="grid gap-3">
      <Notice tone="danger">The account is ready, but the email could not be sent. Give this link to the person yourself. It works once, for three days.</Notice>
      <p className="bg-caramel-100 p-3 font-mono text-sm break-all">{link}</p>
    </div>
  );
}

export function InviteStaff({ roles }: { roles: Option[] }) {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState({ name: "", email: "", role: roles.at(-1)?.value ?? "" });
  const [result, setResult] = useState<ActionResult<{ link: string | null }> | null>(null);
  const [busy, start] = useTransition();
  const errors = result && !result.ok ? result.errors : {};
  const set = (name: keyof typeof values) => (event: { target: { value: string } }) => setValues({ ...values, [name]: event.target.value });
  const close = () => {
    setOpen(false);
    setResult(null);
    setValues({ ...values, name: "", email: "" });
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    start(async () => setResult(await inviteStaffAction(values).catch(() => offline)));
  };
  return (
    <>
      <AdminButton look="primary" onClick={() => setOpen(true)}>
        <UserPlus aria-hidden="true" />
        Invite someone
      </AdminButton>
      {open && (
        <Dialog title="Invite someone" onClose={close}>
          {result?.ok ? (
            <div className="grid justify-items-start gap-6">
              {result.data.link ? <InviteLink link={result.data.link} /> : <Notice tone="success">The invitation is on its way to {values.email}. It works for three days.</Notice>}
              <AdminButton onClick={close}>Done</AdminButton>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="grid gap-6">
              {result && <Notice tone="danger">{result.message}</Notice>}
              <TextField label="Name" name="name" required value={values.name} onChange={set("name")} error={errors.name} autoComplete="off" />
              <TextField label="Email" name="email" type="email" required value={values.email} onChange={set("email")} error={errors.email} autoComplete="off" />
              <SelectField label="Role" name="role" required value={values.role} onChange={set("role")} error={errors.role}>
                {roles.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </SelectField>
              <div>
                <AdminButton type="submit" look="primary" disabled={busy}>
                  {busy ? "Sending…" : "Send invitation"}
                </AdminButton>
              </div>
            </form>
          )}
        </Dialog>
      )}
    </>
  );
}

export function ResendInvitation({ id, name }: { id: string; name: string }) {
  const [result, setResult] = useState<ActionResult<{ link: string | null }> | null>(null);
  const [busy, start] = useTransition();
  return (
    <>
      <AdminButton look="quiet" disabled={busy} onClick={() => start(async () => setResult(await resendInvitationAction(id).catch(() => offline)))}>
        {busy ? "Sending…" : "Send invitation again"}
        <span className="sr-only"> to {name}</span>
      </AdminButton>
      {result && (
        <Dialog title="Invitation" onClose={() => setResult(null)}>
          {!result.ok ? <Notice tone="danger">{result.message}</Notice> : result.data.link ? <InviteLink link={result.data.link} /> : <Notice tone="success">A new invitation is on its way to {name}.</Notice>}
        </Dialog>
      )}
    </>
  );
}

export function RoleSelect({ id, name, role, roles }: { id: string; name: string; role: string; roles: Option[] }) {
  const [wanted, setWanted] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const ready = useReady();
  const label = (value: string | null) => roles.find((option) => option.value === value)?.label;
  const close = () => {
    setWanted(null);
    setError(null);
  };
  return (
    <>
      <select aria-label={`Role of ${name}`} value={role} disabled={busy || !ready} onChange={(event) => setWanted(event.target.value)} className="min-h-11 border border-espresso-500 bg-white px-2">
        {roles.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {wanted && (
        <Dialog title={`Make ${name} ${label(wanted)}?`} onClose={close}>
          <p>
            Their role changes from {label(role)} to {label(wanted)} at once, also where they are signed in.
          </p>
          {error && (
            <div className="mt-5">
              <Notice tone="danger">{error}</Notice>
            </div>
          )}
          <div className="mt-7 flex flex-wrap gap-3">
            <AdminButton
              look="primary"
              disabled={busy}
              onClick={() =>
                start(async () => {
                  const result = await changeRoleAction(id, wanted).catch(() => offline);
                  if (result.ok) close();
                  else setError(result.message);
                })
              }
            >
              {busy ? "Saving…" : "Change role"}
            </AdminButton>
            <AdminButton onClick={close}>Keep it as it is</AdminButton>
          </div>
        </Dialog>
      )}
    </>
  );
}

export function RolePermissions({ role, permissions, granted, locked }: { role: string; permissions: { key: string; description: string; allowed: boolean }[]; granted: string[]; /** Why nothing can be changed. */ locked: string | null }) {
  const [chosen, setChosen] = useState(granted);
  const [result, setResult] = useState<ActionResult<unknown> | null>(null);
  const [busy, start] = useTransition();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        start(async () => setResult(await setRolePermissionsAction(role, chosen).catch(() => offline)));
      }}
    >
      <ReadyFields>
        {locked && <p className="mb-4 text-espresso-700">{locked}</p>}
        <div className="grid gap-x-8 gap-y-2.5 md:grid-cols-2">
          {permissions.map(({ key, description, allowed }) => (
            <Checkbox
              key={key}
              checked={chosen.includes(key)}
              disabled={locked !== null || !allowed}
              onChange={(event) => {
                setChosen(event.target.checked ? [...chosen, key] : chosen.filter((other) => other !== key));
                setResult(null);
              }}
            >
              {description}
            </Checkbox>
          ))}
        </div>
        {!locked && (
          <div className="mt-6 grid justify-items-start gap-4">
            {result && <Notice tone={result.ok ? "success" : "danger"}>{result.ok ? "Saved. It applies at once." : result.message}</Notice>}
            <AdminButton type="submit" look="primary" disabled={busy}>
              {busy ? "Saving…" : "Save access"}
            </AdminButton>
          </div>
        )}
      </ReadyFields>
    </form>
  );
}

export function OwnName({ name }: { name: string }) {
  const [value, setValue] = useState(name);
  const [result, setResult] = useState<ActionResult<unknown> | null>(null);
  const [busy, start] = useTransition();
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        start(async () => setResult(await changeOwnNameAction({ name: value }).catch(() => offline)));
      }}
      className="grid max-w-md gap-4"
    >
      <ReadyFields>
        <TextField label="Name" hint="Also shown on articles you write." name="name" required maxLength={100} autoComplete="name" value={value} onChange={(event) => setValue(event.target.value)} error={result && !result.ok ? (result.errors.name ?? result.message) : undefined} />
        {result?.ok && <Notice tone="success">Saved.</Notice>}
        <div>
          <AdminButton type="submit" disabled={busy}>
            {busy ? "Saving…" : "Save name"}
          </AdminButton>
        </div>
      </ReadyFields>
    </form>
  );
}
