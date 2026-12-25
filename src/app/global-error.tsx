"use client";

/** Replaces the whole document, so it brings its own styles. */
import "./globals.css";
import { keyButton } from "@/lib/ui/styles";

export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="en-IN">
      <body>
        <title>Ghar FM stopped working</title>
        <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center">
          <div aria-hidden className="flex justify-center gap-6">
            <span className="size-24 rounded-full bg-pink" />
            <span className="size-24 rounded-full bg-yours" />
          </div>
          <h1>Ghar FM stopped working</h1>
          <p className="text-ink-soft">Check the network, then try again.</p>
          <button type="button" className={keyButton} onClick={retry}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
