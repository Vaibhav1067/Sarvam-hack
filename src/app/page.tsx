import { HomeActions } from "@/components/HomeActions";
import { HomeVoices } from "@/components/HomeVoices";
import { Logo } from "@/components/Logo";

export default function Home() {
  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-6xl content-start overflow-x-clip px-5 pb-8 md:grid-cols-[1fr_1.15fr] md:grid-rows-[auto_1fr] md:content-stretch md:items-center md:gap-x-16 md:px-10">
      <p className="flex min-h-16 items-center md:col-span-2 md:pt-4">
        <Logo />
      </p>
      {/* On a phone the circles run off both edges of the screen. */}
      <div className="-mx-5 -mt-5 md:order-last md:mx-0 md:mt-0">
        <HomeVoices />
      </div>
      <div className="relative mt-1">
        <h1 className="text-[2.125rem] md:text-6xl">Your family&apos;s own radio show, in everyone&apos;s language.</h1>
        <p className="mt-3 mb-6 md:mt-5 md:mb-8 md:text-xl">
          Everyone records a short voice note. You hear them all, then call someone.
        </p>
        <HomeActions />
      </div>
    </main>
  );
}
