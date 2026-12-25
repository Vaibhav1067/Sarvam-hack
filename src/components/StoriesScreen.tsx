"use client";

/** Ask about an old story. The answer comes only from what the family has said. */
import { useState } from "react";
import { askStory, getFamily } from "@/lib/api";
import { StoryRequest, type StoryResponse } from "@/lib/contract";
import { day, whatsAppLink } from "@/lib/ui/format";
import { memberColours } from "@/lib/ui/circles";
import { field, keyButton } from "@/lib/ui/styles";
import { asApiError, useResource } from "@/lib/ui/useResource";
import { DictateButton } from "./DictateButton";
import { FamilyProblem } from "./FamilyProblem";
import { MessageIcon } from "./icons";
import { Loading } from "./Loading";
import { MemberCircle } from "./MemberCircle";
import { Notice } from "./Notice";
import { SourceNote } from "./SourceNote";

const examples = ["How does Dadi make mango pickle?", "What did anyone say about home?"];

export function StoriesScreen() {
  const family = useResource(getFamily);
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState("");
  const [result, setResult] = useState<StoryResponse | null>(null);
  const [problem, setProblem] = useState("");
  const [asking, setAsking] = useState(false);

  async function ask(event: React.FormEvent) {
    event.preventDefault();
    const checked = StoryRequest.safeParse({ question });
    setProblem("");
    if (!checked.success) {
      setProblem(checked.error.issues[0]!.message);
      return;
    }
    setAsking(true);
    setResult(null);
    try {
      setResult(await askStory(checked.data));
      setAsked(checked.data.question);
    } catch (error) {
      setProblem(asApiError(error).message);
    } finally {
      setAsking(false);
    }
  }

  if (family.error?.code === "not_signed_in") {
    return <FamilyProblem error={family.error} retry={family.reload} />;
  }

  const members = family.data?.family.members ?? [];
  const colours = memberColours(members);
  const who = members.find((member) => member.id === result?.askMemberId);
  const circleOf = (id: string) => {
    const member = members.find((someone) => someone.id === id);
    return member ? <MemberCircle member={member} colour={colours.get(id)!} className="size-14 text-2xl" /> : null;
  };

  return (
    <div className="space-y-8">
      <div className="text-center">
        {/* The people who may have told it. */}
        <div aria-hidden className="isolate mb-4 flex min-h-14 justify-center px-1.5">
          {members.map((member) => (
            <MemberCircle
              key={member.id}
              member={member}
              colour={colours.get(member.id)!}
              className="-mx-1.5 size-14 min-w-0 shrink text-2xl mix-blend-multiply"
            />
          ))}
        </div>
        <h1>Old family stories</h1>
        <p className="mt-2 text-balance text-ink-soft">
          Ask a question. The answer comes only from voice notes your family has recorded.
        </p>
      </div>

      <form onSubmit={ask} noValidate>
        <label htmlFor="question" className="font-display text-xl font-bold">
          Your question
        </label>
        <textarea
          id="question"
          rows={3}
          value={question}
          className={`${field} mt-1`}
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? "question-problem" : undefined}
          onChange={(event) => setQuestion(event.target.value)}
        />
        {problem ? (
          <p id="question-problem" role="alert" className="mt-1 font-semibold text-problem">
            {problem}
          </p>
        ) : null}
        <div className="mt-3">
          <DictateButton
            label="Speak your question"
            onText={(text) => {
              setProblem("");
              setQuestion(text);
            }}
          />
        </div>
        <button type="submit" disabled={asking} className={`${keyButton} mt-3 w-full`}>
          {asking ? "Looking" : "Ask"}
        </button>
      </form>

      {!result && !asking ? (
        <div>
          <p className="mb-2 text-ink-soft">You could ask</p>
          <div className="flex flex-col items-start gap-3">
            {examples.map((example) => (
              <button
                key={example}
                type="button"
                className="min-h-14 cursor-pointer rounded-full bg-line/50 px-6 py-2 text-left font-semibold"
                onClick={() => setQuestion(example)}
              >
                {example}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {asking ? <Loading>Listening back through your family&apos;s notes</Loading> : null}

      <div aria-live="polite" className="space-y-4">
        {result?.found ? (
          <>
            <h2>Here is what was said</h2>
            <p className="font-display text-2xl leading-snug">{result.answer}</p>
            <h3 className="pt-4">From these voice notes</h3>
            <ul className="space-y-6">
              {result.sources.map((source) => (
                <SourceNote
                  key={source.noteId}
                  speaker={source.speakerName}
                  when={day(source.createdAt)}
                  text={source.text}
                  audioUrl={source.audioUrl}
                  lang={members.find((member) => member.id === source.memberId)?.language}
                  circle={circleOf(source.memberId)}
                />
              ))}
            </ul>
          </>
        ) : null}
        {result && !result.found ? (
          <Notice
            title="Nobody has told that one yet"
            action={
              who ? (
                <a href={whatsAppLink(`${who.relation}, ${asked}`)} target="_blank" rel="noreferrer" className={keyButton}>
                  <MessageIcon />
                  Ask {who.name}
                </a>
              ) : null
            }
          >
            {result.answer}
            {who ? ` ${who.relation} may know.` : " Ask someone at home, then have them record it."}
          </Notice>
        ) : null}
      </div>
    </div>
  );
}
