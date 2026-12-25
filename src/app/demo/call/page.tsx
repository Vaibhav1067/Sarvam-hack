import type { Metadata } from "next";
import Link from "next/link";
import { agentSettings } from "@/lib/phone/config";
import { DemoCall } from "./DemoCall";

export const metadata: Metadata = { title: "Browser demo of the phone call" };
/** The settings are read on each visit, not when the site is built. */
export const dynamic = "force-dynamic";

const LINK = "underline underline-offset-4 text-[var(--color-ink,#2b1a12)] focus-visible:outline-2 focus-visible:outline-[var(--color-ink,#2b1a12)]";

export default function DemoCallPage() {
  const settings = agentSettings();
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 px-5 py-8 text-[var(--color-ink,#2b1a12)]">
      <h1 className="text-2xl font-semibold">Browser demo of the phone call</h1>
      <p>
        Family members without a smartphone get a phone call from Ghar FM. Here you can hear that call without a phone
        number. You play Asha, an older member of the invented Sharma family, and the agent calls you for Kavin.
      </p>
      {settings ? (
        // Only ids go to the browser. The key stays on the server.
        <DemoCall orgId={settings.orgId} workspaceId={settings.workspaceId} appId={settings.appId} />
      ) : (
        <p>
          The demo call is not set up yet, so there is nothing to start here. You can still{" "}
          <Link href="/demo" className={LINK}>hear a demo episode</Link>.
        </p>
      )}
    </main>
  );
}
