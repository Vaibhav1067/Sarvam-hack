// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { FinalCall } from "@/components/player/FinalCall";
import { Transcript } from "@/components/player/Transcript";
import { mockEpisode, mockFamily } from "@/lib/mocks";
import { memberColours } from "@/lib/ui/circles";

const { episode } = mockEpisode("ta-IN");
const colours = memberColours(mockFamily.family.members);

afterEach(cleanup);

it("gives the person to call the same colour as in the room", () => {
  vi.stubGlobal("scrollTo", () => {});
  const call = { ...episode.call!, memberId: mockFamily.family.members[2]!.id };
  const { container } = render(
    <FinalCall call={call} colours={colours} episodeId={episode.id} isDemo={false} onReplay={() => {}} />,
  );
  expect(container.querySelector(".mix-blend-multiply.bg-orchid")).toBeTruthy();
  expect(container.querySelector(".mix-blend-multiply.bg-pink")).toBeNull();
});

it("colours a line by the family, not by who is heard first", () => {
  Element.prototype.scrollTo = () => {};
  // Asha is left out, so by order of speaking Kavin would be pink.
  const segments = episode.segments.filter((segment) => segment.speakerName === "Kavin");
  const { container } = render(<Transcript segments={segments} colours={colours} index={0} onPick={() => {}} />);
  expect(container.querySelector(".bg-orange")).toBeTruthy();
  expect(container.querySelector(".bg-pink")).toBeNull();
});
