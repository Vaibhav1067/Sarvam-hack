"use client";

/** The last screen, and the point of the whole app: pick up the phone. */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { addTalk } from "@/lib/api";
import type { CallTarget } from "@/lib/contract";
import type { VoiceColour } from "@/lib/ui/circles";
import { plural, telLink, whatsAppLink } from "@/lib/ui/format";
import { quietButton, textLink } from "@/lib/ui/styles";
import { asApiError } from "@/lib/ui/useResource";
import { MessageIcon, PhoneIcon } from "../icons";

type Props = {
  call: CallTarget | null;
  colours: Map<string, VoiceColour>;
  episodeId: string;
  isDemo: boolean;
  onReplay: () => void;
};

const round =
  "relative flex size-60 cursor-pointer flex-col items-center justify-center gap-1 rounded-full bg-call px-6 text-center " +
  "font-display text-[1.75rem] leading-tight font-extrabold text-white";

export function FinalCall({ call, colours, episodeId, isDemo, onReplay }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [tried, setTried] = useState(false);

  // The show has stopped. Take the listener, and their screen reader, to what comes next.
  useEffect(() => {
    heading.current?.focus();
    window.scrollTo({ top: 0 });
  }, []);

  // A very long name would not fit in the circle. It is written in full above.
  const short = call && call.name.length <= 12 ? call.name : null;
  const theirs = (call && colours.get(call.memberId)) ?? "bg-pink";
  const face = (label: string, Icon: typeof PhoneIcon) => (
    <>
      <span aria-hidden className="ringing absolute inset-0 rounded-full border-6 border-call" />
      <Icon className="size-14" />
      {label}
    </>
  );

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <div>
        <h1 ref={heading} tabIndex={-1} className="text-6xl outline-none">
          {call ? call.name : "Call someone at home"}
        </h1>
        {call ? <p className="mt-1 text-xl text-ink-soft">{call.relation}</p> : null}
      </div>
      {call ? (
        <>
          <p className="font-display text-2xl leading-snug font-semibold text-balance">{call.reason}</p>
          <div className="relative isolate my-3 flex w-full justify-center">
            {/* Their circle and yours. The call is where they meet. */}
            <span aria-hidden className={`absolute top-0 left-1/2 -z-10 size-60 -translate-x-[78%] rounded-full mix-blend-multiply ${theirs}`} />
            <span aria-hidden className="absolute top-0 left-1/2 -z-10 size-60 -translate-x-[22%] rounded-full bg-yours mix-blend-multiply" />
            {isDemo ? (
              <button type="button" className={round} onClick={() => setTried(true)}>
                {face(short ? `Call ${short} now` : "Call now", PhoneIcon)}
              </button>
            ) : call.phone ? (
              <a href={telLink(call.phone)} className={round}>
                {face(short ? `Call ${short} now` : "Call now", PhoneIcon)}
              </a>
            ) : (
              <a
                href={whatsAppLink(`${call.name}, I just heard you on Ghar FM. Can we talk today?`)}
                target="_blank"
                rel="noreferrer"
                className={round}
              >
                {face(short ? `Message ${short}` : "Send a message", MessageIcon)}
              </a>
            )}
          </div>
          {isDemo ? (
            <p role="status" className={tried ? "font-semibold" : "text-ink-soft"}>
              {tried
                ? `In your own family, that tap would phone ${call.name}. This family is invented, so nothing was dialled.`
                : `In your own family, this button phones ${call.name}.`}
            </p>
          ) : !call.phone ? (
            <p className="text-ink-soft">
              There is no phone number for {call.name} yet, so this opens WhatsApp with a message written.
            </p>
          ) : null}
          <DidYouTalk memberId={call.memberId} episodeId={episodeId} isDemo={isDemo} />
        </>
      ) : (
        <p className="text-xl">A voice they know is the best thing you can give today.</p>
      )}

      <button type="button" className={`${quietButton} w-full`} onClick={onReplay}>
        Listen again
      </button>
      <Link href={isDemo ? "/start" : "/room"} className={textLink}>
        {isDemo ? "Start your own family" : "Back to your family"}
      </Link>
    </div>
  );
}

function DidYouTalk({ memberId, episodeId, isDemo }: { memberId: string; episodeId: string; isDemo: boolean }) {
  const [answer, setAnswer] = useState<"" | "yes" | "later">("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  async function yes() {
    if (isDemo) {
      setAnswer("yes");
      setMessage("In your own family this is counted, so everyone sees the calls add up.");
      return;
    }
    setSending(true);
    try {
      const { thisWeek } = await addTalk({ memberId, episodeId });
      setAnswer("yes");
      setMessage(`Lovely. Your family has made ${plural(thisWeek, "call")} this week.`);
    } catch (error) {
      setMessage(`${asApiError(error).message} Tap Yes to try again.`);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="w-full pt-2">
      <h2>Did you talk?</h2>
      {answer === "yes" ? null : (
        <div className="mt-3 grid grid-cols-2 gap-3">
          <button type="button" disabled={sending} className={quietButton} onClick={yes}>
            Yes
          </button>
          <button
            type="button"
            aria-pressed={answer === "later"}
            className={quietButton}
            onClick={() => {
              setAnswer("later");
              setMessage("No hurry. The button stays here for when you are ready.");
            }}
          >
            Not yet
          </button>
        </div>
      )}
      <p role="status" className="mt-3 font-semibold ">
        {message}
      </p>
    </div>
  );
}
