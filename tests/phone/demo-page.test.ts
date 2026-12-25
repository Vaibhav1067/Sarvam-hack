import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Page from "@/app/demo/call/page";
import { PHONE_ENV, stubPhoneEnv } from "./env";

beforeEach(() => stubPhoneEnv());
const html = () => renderToStaticMarkup(Page());

describe("the demo call page", () => {
  it("is clearly labelled, offers a tap to start and keeps the key on the server", () => {
    const page = html();
    expect(page).toContain("Browser demo of the phone call");
    expect(page).toContain("Start the demo call");
    expect(page).toMatch(/Asha.*Sharma|Sharma.*Asha/);
    expect(page).not.toContain(PHONE_ENV.SARVAM_VOICE_AGENT_API_KEY);
    expect(page).not.toContain(PHONE_ENV.SARVAM_WEBHOOK_SECRET);
  });

  it("works without a phone number or the phone switch", () => {
    vi.stubEnv("PHONE_AGENT_ENABLED", "");
    vi.stubEnv("SARVAM_PHONE_NUMBER", "");
    expect(html()).toContain("Start the demo call");
  });

  it("says kindly that it is not set up, and links to the demo episode", () => {
    vi.stubEnv("SARVAM_AGENT_ID", "");
    const page = html();
    expect(page).toContain("not set up yet");
    expect(page).toContain('href="/demo"');
    expect(page).not.toContain("Start the demo call");
  });

  it("uses no blue", () => {
    expect(html()).not.toMatch(/blue|indigo|sky-/i);
  });
});
