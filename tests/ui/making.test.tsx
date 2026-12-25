// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Making } from "@/components/episode/Making";
import type { EpisodeProgress } from "@/lib/contract";
import { mockFamily } from "@/lib/mocks";

/** Three people with three languages, so the listener's share is a third of all parts. */
const { members } = mockFamily.family;

const progress = (done: number, total: number): EpisodeProgress => ({
  id: "00000000-0000-4000-8000-000000000900",
  status: total ? "voicing" : "scripting",
  done, total, failed: 0, readyLanguages: [], message: "Translated Dadi for Tamil listeners",
});

const joined = (container: HTMLElement) => container.querySelectorAll('[data-together="true"]').length;

afterEach(cleanup);

describe("waiting for the show", () => {
  it("keeps every circle apart while the script is being written", () => {
    const { container } = render(<Making progress={progress(0, 0)} members={members} listener="ta-IN" />);
    expect(container.querySelectorAll("[data-together]")).toHaveLength(3);
    expect(joined(container)).toBe(0);
  });

  it("brings the circles together one by one as the listener's parts are made", () => {
    // The recordings need no making, so they are ready as soon as the script is. Nobody joins for them.
    const view = render(<Making progress={progress(6, 18)} members={members} listener="ta-IN" />);
    expect(joined(view.container)).toBe(0);
    const at = (done: number) => {
      view.rerender(<Making progress={progress(done, 18)} members={members} listener="ta-IN" />);
      return joined(view.container);
    };
    // Twelve parts are left to make, four of them in the listener's language.
    expect(at(8)).toBe(1);
    expect(at(9)).toBe(2);
    expect(at(10)).toBe(3);
  });

  it("has everyone together once all is made, even when it was made before the page opened", () => {
    const { container } = render(<Making progress={progress(18, 18)} members={members} listener="ta-IN" />);
    expect(joined(container)).toBe(3);
  });

  it("says what is happening and how far it has got, in words", () => {
    render(<Making progress={progress(4, 18)} members={members} listener="ta-IN" />);
    expect(screen.getByRole("status").textContent).toBe("Translated Dadi for Tamil listeners");
    expect(screen.getByText("4 of 18 parts ready")).toBeTruthy();
  });

  it("starts in plain words", () => {
    render(<Making progress={null} />);
    expect(screen.getByRole("status").textContent).toBe("Getting started");
  });
});
