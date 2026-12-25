// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Alerts, alertsFor } from "@/components/room/Alerts";
import type { CallsResponse, Note } from "@/lib/contract";
import { mockFamily, mockNotes } from "@/lib/mocks";

afterEach(cleanup);

const { members } = mockFamily.family;
const [asha, kavin, meera] = members;
const [dadiNote, myNote, buaNote] = mockNotes.notes.map((note) => ({ ...note, needsCall: true })) as [Note, Note, Note];
const fromCall: CallsResponse["alerts"] = [{ callId: "c1", memberId: asha!.id, name: "Asha", phone: "+910000000000" }];
const alerts = (calls: CallsResponse["alerts"], notes: Note[]) => alertsFor(calls, notes, members, kavin!.id);

describe("who to ring now", () => {
  it("includes someone who sounded unwell in a new note, without a number we do not have", () => {
    expect(alerts([], [buaNote])).toEqual([
      { key: meera!.id, name: "Meera", phone: null, heard: "in their voice note" },
    ]);
  });

  it("keeps one alert for each person, and the one with the number", () => {
    expect(alerts(fromCall, [dadiNote, { ...dadiNote, id: "again" }])).toEqual([
      { key: asha!.id, name: "Asha", phone: "+910000000000", heard: "on the phone" },
    ]);
    expect(alerts([], [dadiNote, { ...dadiNote, id: "again" }])).toHaveLength(1);
  });

  it("says where it was heard", () => {
    expect(alerts([], [{ ...buaNote, source: "phone" }])[0]!.heard).toBe("on the phone");
    expect(alerts([], [{ ...buaNote, source: "letter" }])[0]!.heard).toBe("in what they wrote");
  });

  it("ignores old or calm notes, and never tells you to ring yourself", () => {
    expect(alerts([], [{ ...buaNote, isNew: false }, { ...dadiNote, needsCall: false }, myNote])).toEqual([]);
  });

  it("offers the call only when there is a number", () => {
    render(<Alerts calls={fromCall} notes={[buaNote]} members={members} meId={kavin!.id} />);
    expect(screen.getAllByRole("alert")).toHaveLength(2);
    expect(screen.getByText("Please call Meera now")).toBeTruthy();
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Call Asha" }).getAttribute("href")).toBe("tel:+910000000000");
  });
});
