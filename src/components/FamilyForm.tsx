"use client";

/** Start a family, or join one with a code. */
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { createFamily, joinFamily } from "@/lib/api";
import { CreateFamilyRequest, JoinFamilyRequest } from "@/lib/contract";
import { emptyMember, fieldErrors, toNewMember } from "@/lib/ui/memberForm";
import { keyButton } from "@/lib/ui/styles";
import { asApiError } from "@/lib/ui/useResource";
import { MemberFields } from "./MemberFields";
import { Notice } from "./Notice";
import { TextField } from "./TextField";

type Props = { mode: "start" } | { mode: "join"; initialCode: string };

export function FamilyForm(props: Props) {
  const joining = props.mode === "join";
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [family, setFamily] = useState(props.mode === "join" ? props.initialCode : "");
  const [member, setMember] = useState(emptyMember);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const [sending, setSending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const person = toNewMember(member);
    const asJoin = { inviteCode: family, member: person };
    const asStart = { familyName: family, member: person };
    const checked = joining ? JoinFamilyRequest.safeParse(asJoin) : CreateFamilyRequest.safeParse(asStart);
    setFailure("");
    if (!checked.success) {
      setErrors(fieldErrors(checked.error));
      requestAnimationFrame(() => {
        const wrong = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
        (wrong?.matches("fieldset") ? wrong.querySelector("input") : wrong)?.focus();
      });
      return;
    }
    setErrors({});
    setSending(true);
    try {
      await (joining ? joinFamily(asJoin) : createFamily(asStart));
      router.push("/room");
    } catch (error) {
      setFailure(asApiError(error).message);
      setSending(false);
    }
  }

  return (
    <form ref={form} noValidate onSubmit={submit} className="space-y-8">
      {joining ? (
        <TextField
          label="Invite code"
          hint="It is in the message your family sent you."
          value={family}
          error={errors.inviteCode}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          onChange={(code) => setFamily(code.toUpperCase())}
        />
      ) : (
        <TextField
          label="Family name"
          hint="Such as The Sharma family."
          value={family}
          error={errors.familyName}
          autoComplete="off"
          onChange={setFamily}
        />
      )}
      <MemberFields about="me" values={member} onChange={setMember} errors={errors} />
      {failure ? <Notice tone="problem">{failure}</Notice> : null}
      {Object.keys(errors).length > 0 ? (
        <Notice tone="problem">Please check the answers marked in red above.</Notice>
      ) : null}
      <button type="submit" disabled={sending} className={`${keyButton} min-h-18! w-full`}>
        {sending ? (joining ? "Joining" : "Starting") : joining ? "Join the family" : "Start the family"}
      </button>
    </form>
  );
}
