import type { Metadata } from "next";
import Link from "next/link";
import { Screen } from "@/components/Screen";
import { agentSettings } from "@/lib/phone/config";
import { textLink } from "@/lib/ui/styles";
import { DemoCall } from "./DemoCall";

export const metadata: Metadata = { title: "Browser demo of the phone call" };
/** The settings are read on each visit, not when the site is built. */
export const dynamic = "force-dynamic";

export default function DemoCallPage() {
  const settings = agentSettings();
  return (
    <Screen back={{ href: "/demo", label: "Demo" }}>
      <h1>Browser demo of the phone call</h1>
      <p className="mt-2 mb-6">
        Family members without a smartphone get a phone call from Ghar FM. Here you can hear that call without a phone
        number. You play Asha, an older member of the invented Sharma family, and the agent calls you for Kavin.
      </p>
      {settings ? (
        // Only ids go to the browser. The key stays on the server.
        <DemoCall orgId={settings.orgId} workspaceId={settings.workspaceId} appId={settings.appId} />
      ) : (
        <>
          <p>The demo call is not set up yet, so there is nothing to start here.</p>
          <Link href="/demo" className={textLink}>
            Hear a demo episode instead
          </Link>
        </>
      )}
    </Screen>
  );
}
