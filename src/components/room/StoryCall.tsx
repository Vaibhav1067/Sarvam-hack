"use client";

/** Ask the voice agent to phone someone and collect one story. */
import { useState } from "react";
import { placeCall, suggestQuestion } from "@/lib/api";
import { PlaceCallRequest, type Call, type CallStatus, type Member } from "@/lib/contract";
import { field, keyButton, quietButton, textLink } from "@/lib/ui/styles";
import { asApiError } from "@/lib/ui/useResource";
import { PhoneIcon } from "../icons";

const said: Record<CallStatus, string> = {
  placing: "Dialling now.",
  ringing: "Their phone is ringing.",
  completed: "They answered. Their story will show up in the voice notes soon.",
  declined: "They said not this time. Try another day.",
  no_answer: "They did not pick up. Try again later.",
  busy: "Their line was busy. Try again in a while.",
  failed: "The call did not go through. Try again.",
};

type Props = { member: Member; latest: Call | undefined; onPlaced: () => void };

export function StoryCall({ member, latest, onPlaced }: Props) {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [thinking, setThinking] = useState(false);
  const [calling, setCalling] = useState(false);
  const [problem, setProblem] = useState("");
  const underway = latest?.status === "placing" || latest?.status === "ringing";

  async function prepare() {
    setOpen(true);
    setThinking(true);
    setProblem("");
    try {
      setQuestion((await suggestQuestion({ memberId: member.id })).question);
    } catch (error) {
      setProblem(`${asApiError(error).message} You can write your own question.`);
    } finally {
      setThinking(false);
    }
  }

  async function call(event: React.FormEvent) {
    event.preventDefault();
    const checked = PlaceCallRequest.safeParse({ memberId: member.id, question });
    if (!checked.success) {
      setProblem(checked.error.issues[0]!.message);
      return;
    }
    setCalling(true);
    setProblem("");
    try {
      await placeCall(checked.data);
      setOpen(false);
      onPlaced();
    } catch (error) {
      setProblem(asApiError(error).message);
    } finally {
      setCalling(false);
    }
  }

  return (
    <div className="mt-2">
      {latest ? (
        <p role="status" className="font-semibold text-ink-soft">
          {said[latest.status]}
        </p>
      ) : null}
      {!open ? (
        <button type="button" disabled={underway} className={`${quietButton} mt-1`} onClick={prepare}>
          <PhoneIcon />
          {member.name.length > 14 ? "Call for a story" : `Call ${member.name} for a story`}
        </button>
      ) : (
        <form onSubmit={call} noValidate className="mt-2 rounded-3xl bg-line/45 p-4">
          <label className="block font-semibold">
            The one question to ask {member.name}
            <textarea
              className={`${field} mt-1 font-normal`}
              rows={3}
              value={question}
              disabled={thinking}
              placeholder={thinking ? "Thinking of a question" : "Write a gentle question"}
              onChange={(event) => setQuestion(event.target.value)}
            />
          </label>
          {problem ? (
            <p role="alert" className="mt-1 font-semibold text-problem">
              {problem}
            </p>
          ) : null}
          <button type="submit" disabled={thinking || calling} className={`${keyButton} mt-3 w-full`}>
            {calling ? "Placing the call" : member.name.length > 14 ? "Phone them now" : `Phone ${member.name} now`}
          </button>
          <button type="button" className={`${textLink} w-full justify-center`} onClick={() => setOpen(false)}>
            Not now
          </button>
        </form>
      )}
    </div>
  );
}
