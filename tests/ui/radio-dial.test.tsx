// @vitest-environment jsdom
import { render, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { RadioDial } from "@/components/RadioDial";

it("moves the needle with one transform and nothing else, so that it rests on the station", async () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  const { container } = render(<RadioDial label="Languages" stations={["hi-IN", "en-IN", "ta-IN"]} selected="en-IN" />);
  const hand = container.querySelector<HTMLElement>("[aria-hidden] > .bg-problem")!.parentElement!;
  // Tailwind's translate classes set another property, which would be added to the transform.
  expect(hand.className).not.toMatch(/translate/);
  expect(hand.style.transform).toBe("translateX(4%)");
  await waitFor(() => expect(hand.style.transform).toBe("translateX(50%)"), { timeout: 3_000 });
});
