"use client";

/** The way to bring the rest of the family in. */
import { useState } from "react";
import { inviteLink, whatsAppLink } from "@/lib/ui/format";
import { keyButton, quietButton } from "@/lib/ui/styles";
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
      <h2 id="invite-heading">Invite the family</h2>
      <p className="mt-1">
        Their code is <strong className="font-display text-2xl tracking-wide">{code}</strong>
      </p>
      <p className="text-base break-all text-ink-soft">{link}</p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <a href={whatsAppLink(message)} target="_blank" rel="noreferrer" className={keyButton}>
          <MessageIcon />
          WhatsApp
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
