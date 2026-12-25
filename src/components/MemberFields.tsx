"use client";

import { LANGUAGES, type Language, type VoiceGender } from "@/lib/contract";
import { LANGUAGE_INFO } from "@/lib/ui/languages";
import type { MemberValues } from "@/lib/ui/memberForm";
import { ChoiceGroup } from "./ChoiceGroup";
import { TextField } from "./TextField";

type Props = {
  values: MemberValues;
  onChange: (values: MemberValues) => void;
  errors: Record<string, string>;
  /** "me" when filling it in about yourself, "them" when adding someone else. */
  about: "me" | "them";
};

const languages = LANGUAGES.map((value: Language) => ({
  value,
  lang: value,
  title: LANGUAGE_INFO[value].own,
  detail: value === "en-IN" ? undefined : LANGUAGE_INFO[value].english,
}));

const voices: { value: VoiceGender; title: string }[] = [
  { value: "female", title: "A woman's voice" },
  { value: "male", title: "A man's voice" },
];

export function MemberFields({ values, onChange, errors, about }: Props) {
  const me = about === "me";
  const set = (part: Partial<MemberValues>) => onChange({ ...values, ...part });
  return (
    <>
      <TextField
        label={me ? "Your name" : "Their name"}
        value={values.name}
        error={errors.name}
        autoComplete={me ? "given-name" : "off"}
        onChange={(name) => set({ name })}
      />
      <TextField
        label={me ? "What does the family call you?" : "What does the family call them?"}
        hint="Such as Dadi, Appa or Chithi."
        value={values.relation}
        error={errors.relation}
        autoComplete="off"
        onChange={(relation) => set({ relation })}
      />
      <ChoiceGroup
        legend={me ? "Which language do you want to hear?" : "Which language do they speak?"}
        choices={languages}
        tone={me ? "yours" : "ink"}
        value={values.language}
        error={errors.language}
        onChange={(language) => set({ language })}
      />
      <ChoiceGroup
        legend={me ? "Which voice should read your words?" : "Which voice should read their words?"}
        hint={`People who speak other languages hear ${me ? "your" : "their"} real voice first, then this one.`}
        columns="grid-cols-1 sm:grid-cols-2"
        choices={voices}
        value={values.voiceGender}
        error={errors.voiceGender}
        onChange={(voiceGender) => set({ voiceGender })}
      />
      <TextField
        label={me ? "Your phone number" : "Their phone number"}
        hint={
          me
            ? "Optional. It lets your family call you straight from the show."
            : "A 10 digit mobile number, for the calls."
        }
        type="tel"
        inputMode="tel"
        value={values.phone}
        error={errors.phone}
        autoComplete={me ? "tel-national" : "off"}
        onChange={(phone) => set({ phone })}
      />
    </>
  );
}
