// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { FamilyCircles, quietLine } from "@/components/room/FamilyCircles";
import type { Member } from "@/lib/contract";
import { mockFamily } from "@/lib/mocks";

afterEach(cleanup);

const [asha, kavin, meera] = mockFamily.family.members as [Member, Member, Member];
const all = [asha, kavin, meera];
const heard = (...members: Member[]) => new Set(members.map((member) => member.id));
const person = (n: number, relation: string): Member => ({ ...asha, id: `m${n}`, name: `Person ${n}`, relation });

describe("who has not spoken, in plain words", () => {
  it("names them, with the listener first as you", () => {
    expect(quietLine(all, kavin.id, heard(meera))).toBe("You and Dadi have not spoken yet this week.");
    expect(quietLine(all, kavin.id, heard(kavin, asha))).toBe("Bua has not spoken yet this week.");
    expect(quietLine(all, kavin.id, heard(meera, asha))).toBe("You have not spoken yet this week.");
  });

  it("says when everyone or nobody has", () => {
    expect(quietLine(all, kavin.id, heard(...all))).toBe("Everyone has spoken this week.");
    expect(quietLine(all, kavin.id, heard())).toBe("Nobody has spoken yet this week.");
  });

  it("does not list a whole crowd", () => {
    const crowd = [kavin, ...["Nani", "Chachi", "Mama", "Papa", "Didi"].map((relation, i) => person(i, relation))];
    expect(quietLine(crowd, kavin.id, heard(person(4, "Didi")))).toBe(
      "You, Nani and 3 others have not spoken yet this week.",
    );
  });

  it("uses names when two people are called the same thing", () => {
    const two = [kavin, person(1, "Beti"), person(2, "Beti")];
    expect(quietLine(two, kavin.id, heard(kavin))).toBe("Person 1 and Person 2 have not spoken yet this week.");
  });

  it("asks a person on their own to bring someone in", () => {
    expect(quietLine([kavin], kavin.id, heard())).toBe("Only you so far. Invite someone at home.");
  });
});

describe("the family as circles", () => {
  it("shows everyone, and says for a screen reader whether they have spoken", () => {
    render(<FamilyCircles members={all} meId={kavin.id} recorded={heard(meera)} />);
    const people = within(screen.getByRole("list", { name: "Your family this week" })).getAllByRole("listitem");
    expect(people.map((item) => item.textContent)).toEqual([
      expect.stringContaining("Dadi"), expect.stringContaining("Grandson"), expect.stringContaining("Bua"),
    ]);
    expect(people[1]!.textContent).toContain("Kavin (you)");
    expect(people[0]!.textContent).toContain("has not spoken yet");
    expect(people[2]!.textContent).toContain("has spoken this week");
  });

  it("claims nothing while the notes are still on their way", () => {
    render(<FamilyCircles members={all} meId={kavin.id} recorded={null} />);
    expect(screen.queryByText(/spoken/)).toBeNull();
  });

  it("offers an empty place beside a person on their own", () => {
    render(<FamilyCircles members={[kavin]} meId={kavin.id} recorded={heard()} />);
    expect(screen.getByRole("link", { name: "Invite family" }).getAttribute("href")).toBe("#invite-heading");
  });
});
