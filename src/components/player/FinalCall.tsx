"use client";

/** The last screen, and the point of the whole app: pick up the phone. */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { addTalk } from "@/lib/api";
import type { CallTarget } from "@/lib/contract";
import { plural, telLink, whatsAppLink } from "@/lib/ui/format";
import { callButton, quietButton, textLink } from "@/lib/ui/styles";
import { asApiError } from "@/lib/ui/useResource";
import { MessageIcon, PhoneIcon } from "../icons";

type Props = { call: CallTarget | null; episodeId: string; isDemo: boolean; onReplay: () => void };

// The overrides are marked important: the shared button already sets a size and a radius.
const huge = `${callButton} relative min-h-36! w-full flex-col rounded-3xl! py-5 text-3xl!`;

export function FinalCall({ call, episodeId, isDemo, onReplay }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [tried, setTried] = useState(false);

  // The show has stopped. Take the listener, and their screen reader, to what comes next.
  useEffect(() => {
    heading.current?.focus();
    window.scrollTo({ top: 0 });
  }, []);

  const face = (label: string, Icon: typeof PhoneIcon) => (
    <>
      <span aria-hidden className="ringing absolute inset-0 rounded-3xl border-4 border-call" />
      <Icon className="size-12" />
      {label}
    </>
  );

  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <p className="text-fg-soft">That was the show. Now the best part.</p>
      <h1 ref={heading} tabIndex={-1} className="text-5xl leading-tight outline-none">
        {call ? call.name : "Call someone at home"}
      </h1>
      {call ? (
        <>
          <p className="-mt-4 font-display text-2xl text-accent">{call.relation}</p>
          <p className="font-display text-2xl leading-snug font-semibold text-balance">{call.reason}</p>
          <div className="mt-2 w-full">
            {isDemo ? (
              <button type="button" className={huge} onClick={() => setTried(true)}>
                {face(`Call ${call.name} now`, PhoneIcon)}
              </button>
            ) : call.phone ? (
              <a href={telLink(call.phone)} className={huge}>
                {face(`Call ${call.name} now`, PhoneIcon)}
              </a>
            ) : (
              <a
                href={whatsAppLink(`${call.name}, I just heard you on Ghar FM. Can we talk today?`)}
                target="_blank"
                rel="noreferrer"
                className={huge}
              >
                {face(`Message ${call.name}`, MessageIcon)}
              </a>
            )}
          </div>
          {isDemo ? (
            <p role="status" className={tried ? "font-semibold" : "text-fg-soft"}>
              {tried
                ? `In your own family, that tap would phone ${call.name}. This family is invented, so nothing was dialled.`
                : `In your own family, this button phones ${call.name}.`}
            </p>
          ) : !call.phone ? (
            <p className="text-fg-soft">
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
    <div className="w-full border-t-2 border-line pt-4">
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
      <p role="status" className="mt-3 font-semibold text-accent">
        {message}
      </p>
    </div>
  );
}
