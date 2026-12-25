"use client";

/** One video wish: in my language or in their real voice. */
import { useState } from "react";
import type { Language, Wish } from "@/lib/contract";
import type { VoiceColour } from "@/lib/ui/circles";
import { day } from "@/lib/ui/format";
import { englishName } from "@/lib/ui/languages";
import { textLink } from "@/lib/ui/styles";
import { asApiError } from "@/lib/ui/useResource";
import { ConfirmDialog } from "../ConfirmDialog";
import { MemberCircle } from "../MemberCircle";
import { Notice } from "../Notice";
import { RoundVideo } from "./RoundVideo";

type Props = {
  wish: Wish;
  maker: { name: string; language: Language };
  listener: Language;
  colour: VoiceColour;
  isMine: boolean;
  onDelete: () => Promise<void>;
  /** A link would not play. They expire, so a new one may help. */
  onBroken: () => void;
};

const pill = "min-h-14 cursor-pointer rounded-full border-2 border-ink px-5 font-display text-lg font-bold";

export function WishCard({ wish, maker, listener, colour, isMine, onDelete, onBroken }: Props) {
  const [wantsReal, setWantsReal] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [problem, setProblem] = useState("");

  const isDub = !wantsReal && wish.dubbedUrl !== null;
  const src = isDub ? wish.dubbedUrl : wish.originalUrl;
  const isWorking = wish.status === "uploaded" || wish.status === "dubbing";
  const hasNoDub = wish.status === "ready" && !wish.dubbedUrl && !isMine && maker.language !== listener;

  async function remove() {
    setDeleting(true);
    setProblem("");
    try {
      await onDelete();
    } catch (error) {
      setProblem(asApiError(error).message);
    } finally {
      setDeleting(false);
      setConfirming(false);
    }
  }

  return (
    <li className="space-y-3">
      <p className="flex items-center justify-center gap-3">
        <MemberCircle member={maker} colour={colour} />
        <span>
          <span className="font-display text-xl font-bold">{maker.name}</span>
          <span className="block text-ink-soft">{day(wish.createdAt)}</span>
        </span>
      </p>

      {src ? (
        <RoundVideo key={src} src={src} colour={colour} label={`${maker.name}'s wish`} onError={onBroken} />
      ) : (
        <p className="text-center">This video cannot be shown right now.</p>
      )}

      {wish.dubbedUrl ? (
        <div role="group" aria-label="Which voice" className="flex flex-wrap justify-center gap-2">
          {/* Yellow is always the listener's own language. */}
          <button type="button" aria-pressed={isDub} className={`${pill} ${isDub ? "bg-yours" : "bg-white"}`} onClick={() => setWantsReal(false)}>
            In my language
          </button>
          <button type="button" aria-pressed={!isDub} className={`${pill} ${isDub ? "bg-white" : colour}`} onClick={() => setWantsReal(true)}>
            Real voice
          </button>
        </div>
      ) : null}

      <div aria-live="polite" className="text-center">
        {isDub ? <p className="text-ink-soft">The dubbed voice is made by AI.</p> : null}
        {isWorking ? (
          <p className="text-ink-soft">Dubbing into your family&apos;s languages. This can take a few minutes.</p>
        ) : null}
        {hasNoDub ? <p className="text-ink-soft">There is no dub in {englishName(listener)} for this one.</p> : null}
      </div>
      {wish.error ? <Notice>{wish.error}</Notice> : null}
      {problem ? <Notice tone="problem">{problem}</Notice> : null}

      {isMine ? (
        <>
          <button type="button" className={`${textLink} w-full justify-center`} onClick={() => setConfirming(true)}>
            Delete my wish
          </button>
          <ConfirmDialog
            open={confirming}
            title="Delete this wish?"
            confirmLabel="Delete it"
            cancelLabel="Keep it"
            busy={deleting}
            onConfirm={remove}
            onCancel={() => setConfirming(false)}
          >
            It will be removed for everyone in the family, with every dubbed copy.
          </ConfirmDialog>
        </>
      ) : null}
    </li>
  );
}
