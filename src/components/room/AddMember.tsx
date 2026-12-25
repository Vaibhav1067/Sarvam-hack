"use client";

/** Add someone who has no smartphone. They take part by answering a phone call. */
import { useState } from "react";
import { addMember } from "@/lib/api";
import { AddMemberRequest, type FamilyResponse } from "@/lib/contract";
import { emptyMember, fieldErrors, toNewMember } from "@/lib/ui/memberForm";
import { keyButton, quietButton, textLink } from "@/lib/ui/styles";
import { asApiError } from "@/lib/ui/useResource";
import { MemberFields } from "../MemberFields";
import { Notice } from "../Notice";

export function AddMember({ onAdded }: { onAdded: (family: FamilyResponse) => void }) {
  const [open, setOpen] = useState(false);
  const [member, setMember] = useState(emptyMember);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const [added, setAdded] = useState("");
  const [sending, setSending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const input = { ...toNewMember(member), phoneConsent: consent };
    const checked = AddMemberRequest.safeParse(input);
    const found = checked.success ? {} : fieldErrors(checked.error);
    if (!member.phone.trim()) found.phone = "Please type their phone number.";
    setErrors(found);
    setFailure("");
    if (Object.keys(found).length > 0) return;
    setSending(true);
    try {
      onAdded(await addMember(input));
      setAdded(member.name.trim());
      setMember(emptyMember);
      setConsent(false);
      setOpen(false);
    } catch (error) {
      setFailure(asApiError(error).message);
    } finally {
      setSending(false);
    }
  }

  if (!open) {
    return (
      <div className="mt-2">
        {added ? (
          <p role="status" className="mb-2 font-semibold text-ink-soft">
            {added} is in the family now.
          </p>
        ) : null}
        <button type="button" className={`${quietButton} w-full`} onClick={() => setOpen(true)}>
          Add someone without a smartphone
        </button>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={submit} className="mt-4 space-y-6 rounded-2xl border-2 border-line p-4">
      <h3>Add someone without a smartphone</h3>
      <MemberFields about="them" values={member} onChange={setMember} errors={errors} />
      <label className="flex min-h-14 cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={consent}
          onChange={(event) => setConsent(event.target.checked)}
          className="mt-1 size-7 shrink-0 accent-ink"
        />
        <span>
          I asked them, and they agreed to get a phone call from Ghar FM.
          <span className="block text-base text-ink-soft">Without this tick they are never phoned.</span>
        </span>
      </label>
      {failure ? <Notice tone="problem">{failure}</Notice> : null}
      {Object.keys(errors).length > 0 ? (
        <Notice tone="problem">Please check the answers marked in red above.</Notice>
      ) : null}
      <button type="submit" disabled={sending} className={`${keyButton} w-full`}>
        {sending ? "Adding" : "Add to the family"}
      </button>
      <button type="button" className={`${textLink} w-full justify-center`} onClick={() => setOpen(false)}>
        Cancel
      </button>
    </form>
  );
}
