// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import NotFound from "@/app/not-found";
import { Loading } from "@/components/Loading";

afterEach(cleanup);

describe("the words around the app", () => {
  it("speaks plainly about a missing page", () => {
    const { container } = render(<NotFound />);
    expect(screen.getByRole("heading", { name: "We could not find that page" })).toBeTruthy();
    expect(container.textContent).not.toMatch(/station|tune/i);
  });

  it("asks for one moment while loading", () => {
    render(<Loading />);
    expect(screen.getByRole("status").textContent).toContain("One moment");
  });
});
