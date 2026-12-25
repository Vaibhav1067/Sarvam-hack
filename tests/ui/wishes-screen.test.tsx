// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MakeWish } from "@/components/wishes/MakeWish";
import { WishCard } from "@/components/wishes/WishCard";
import { sendWish } from "@/lib/api";

vi.mock("@/lib/api", async (original) => ({ ...(await original<object>()), sendWish: vi.fn() }));

const stopTrack = vi.fn();
let now = 0;
let videoBytes = 1_000;

class FakeRecorder {
  static isTypeSupported = (type: string) => type.startsWith("video/webm");
  state = "inactive";
  ondataavailable = (event: { data: Blob }) => void event;
  onstop = () => {};
  mimeType: string;
  constructor(_: unknown, options: { mimeType?: string }) {
    this.mimeType = options.mimeType ?? "";
  }
  start() {
    this.state = "recording";
  }
  stop() {
    this.state = "inactive";
    this.ondataavailable({ data: new Blob([new Uint8Array(videoBytes)]) });
    this.onstop();
  }
}

const camera = (getUserMedia: () => Promise<unknown>) =>
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia } });

beforeEach(() => {
  now = 0;
  videoBytes = 1_000;
  stopTrack.mockClear();
  vi.mocked(sendWish).mockReset();
  vi.stubGlobal("MediaRecorder", FakeRecorder);
  vi.spyOn(performance, "now").mockImplementation(() => now);
  URL.createObjectURL = () => "blob:wish";
  URL.revokeObjectURL = () => {};
  camera(async () => ({ getTracks: () => [{ stop: stopTrack, addEventListener() {} }] }));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const button = (name: RegExp) => screen.findByRole("button", { name });
const press = async (name: RegExp) => fireEvent.click(await button(name));

async function record() {
  render(<MakeWish colour="bg-pink" isDubbed onSent={() => {}} />);
  await press(/make a video wish/i);
  await press(/start/i);
  now = 6_000;
  await press(/stop/i);
}

it("records, turns the camera off, says where the video goes and sends it", async () => {
  vi.mocked(sendWish).mockResolvedValue({ wish: {} as never });
  await record();
  expect(stopTrack).toHaveBeenCalled();
  expect(screen.getByText(/goes to Sarvam/i).textContent).toMatch(/made by AI/i);
  expect(sendWish).not.toHaveBeenCalled();

  await press(/send/i);
  await waitFor(() => expect(sendWish).toHaveBeenCalledTimes(1));
  const [video, durationMs] = vi.mocked(sendWish).mock.calls[0]!;
  expect(video.size).toBe(1_000);
  expect(video.type).toBe("video/webm;codecs=vp8,opus");
  expect(durationMs).toBe(6_000);
  expect(await screen.findByText(/sent to the family/i)).toBeTruthy();
});

it("turns the camera off when the person leaves the page", async () => {
  const page = render(<MakeWish colour="bg-pink" isDubbed onSent={() => {}} />);
  await press(/make a video wish/i);
  await button(/start/i);
  page.unmount();
  expect(stopTrack).toHaveBeenCalled();
});

it("explains a refused camera", async () => {
  camera(async () => { throw new DOMException("no", "NotAllowedError"); });
  render(<MakeWish colour="bg-pink" isDubbed onSent={() => {}} />);
  await press(/make a video wish/i);
  expect((await screen.findByRole("alert")).textContent).toMatch(/allow/i);
});

it("explains a browser that cannot record", async () => {
  vi.stubGlobal("MediaRecorder", undefined);
  render(<MakeWish colour="bg-pink" isDubbed onSent={() => {}} />);
  await press(/make a video wish/i);
  expect((await screen.findByRole("alert")).textContent).toMatch(/cannot record video/i);
});

it("does not send a video that is too large", async () => {
  videoBytes = 4_100_000;
  await record();
  expect((await screen.findByRole("alert")).textContent).toMatch(/too large/i);
  expect((await button(/send/i)).hasAttribute("disabled")).toBe(true);
});

it("keeps the video while the phone is offline", async () => {
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  await record();
  expect((await button(/send/i)).hasAttribute("disabled")).toBe(true);
  expect(screen.getByText(/you are offline/i)).toBeTruthy();
});

it("switches between the dub in my language and the real voice", () => {
  const { container } = render(
    <WishCard
      wish={{
        id: "w", memberId: "m", status: "ready", error: null, originalUrl: "https://x.test/real",
        dubbedUrl: "https://x.test/dub", createdAt: "2026-12-25T10:00:00.000Z",
      }}
      maker={{ name: "Asha", language: "hi-IN" }}
      listener="ta-IN"
      colour="bg-pink"
      isMine={false}
      onDelete={async () => {}}
      onBroken={() => {}}
    />,
  );
  const playing = () => container.querySelector("video")!.getAttribute("src");
  expect(playing()).toContain("/dub");
  expect(screen.getByText(/made by AI/i)).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: /real voice/i }));
  expect(playing()).toContain("/real");
  fireEvent.click(screen.getByRole("button", { name: /in my language/i }));
  expect(playing()).toContain("/dub");
  expect(screen.queryByRole("button", { name: /delete/i })).toBeNull();
});
