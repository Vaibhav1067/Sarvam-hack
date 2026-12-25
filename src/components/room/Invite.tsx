"use client";

/** The way to bring the rest of the family in. */
import { useState } from "react";
import { inviteLink, whatsAppLink } from "@/lib/ui/format";
import { quietButton } from "@/lib/ui/styles";
import { MessageIcon } from "../icons";

export function Invite({ familyName, code }: { familyName: string; code: string }) {
  const [copied, setCopied] = useState<"" | "yes" | "no">("");
  // The family only loads in the browser, so the window is there by the time this is drawn.
  const link = inviteLink(window.location.origin, code);
  const message = `Join ${familyName} on Ghar FM and record a voice note: ${link}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied("yes");
    } catch {
      setCopied("no");
    }
  }

  return (
    <section aria-labelledby="invite-heading">
      {/* The empty circle of a person on their own jumps here. */}
      <h2 id="invite-heading" className="scroll-mt-4">
        Invite the family
      </h2>
      <p className="mt-2">Their code is</p>
      <p className="font-display text-3xl leading-tight font-extrabold tracking-wide">{code}</p>
      <p className="mt-1 text-[1.0625rem] break-all text-ink-soft">{link}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <a href={whatsAppLink(message)} target="_blank" rel="noreferrer" className={quietButton}>
          <MessageIcon />
          Send on WhatsApp
        </a>
        <button type="button" className={quietButton} onClick={copy}>
          Copy link
        </button>
      </div>
      <p role="status" className="mt-2 font-semibold text-ink-soft">
        {copied === "yes" ? "Link copied. Paste it into a message." : null}
        {copied === "no" ? "Could not copy. Press and hold the link above to copy it." : null}
      </p>
    </section>
  );
}
