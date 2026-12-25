import { HomeActions } from "@/components/HomeActions";
import { HomeRadio } from "@/components/HomeRadio";

export default function Home() {
  return (
    <div className="on-teak min-h-dvh">
      <main className="mx-auto grid w-full max-w-5xl content-center gap-x-12 gap-y-5 px-4 pt-5 pb-10 md:min-h-dvh md:grid-cols-[1fr_1.1fr] md:grid-rows-[auto_auto] md:pt-10">
        <div className="md:self-end">
          <p className="font-display text-4xl font-extrabold text-brass [font-stretch:125%] md:text-5xl">Ghar FM</p>
          <h1 className="mt-3 text-[1.75rem] md:text-[2.5rem]">
            Your family&apos;s own radio show, in everyone&apos;s language.
          </h1>
        </div>
        <div className="md:col-start-2 md:row-span-2 md:row-start-1 md:self-center">
          <HomeRadio />
        </div>
        <div className="md:col-start-1 md:self-start">
          <p className="mb-5 text-fg-soft">
            Each of you records a short voice note. Ghar FM plays them together, translates them, and tells you who
            to call.
          </p>
          <HomeActions />
        </div>
      </main>
    </div>
  );
}
