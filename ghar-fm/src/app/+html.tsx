/** The page around the web app. WhatsApp and others read a link's name, words and picture from here, without running the app. */
import { SITE } from "../lib/site";
import { ScrollViewStyleReset, useServerDocumentContext } from "expo-router/html";
import type { PropsWithChildren } from "react";

const NAME = "Ghar FM", LINE = "Your family's own radio station";
const ABOUT = "Everyone sends a short voice note. You all get one show, each in your own language, and a good reason to call home.";

export default function Html({ children }: PropsWithChildren) {
  const { headNodes, bodyNodes, htmlAttributes, bodyAttributes } = useServerDocumentContext();
  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <title>{NAME}</title>
        <meta name="description" content={ABOUT} />
        <meta name="theme-color" content="#FFD0E0" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <meta name="apple-mobile-web-app-title" content={NAME} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content={NAME} />
        <meta property="og:title" content={`${NAME}: ${LINE}`} />
        <meta property="og:description" content={ABOUT} />
        <meta property="og:image" content={`${SITE}/share.jpg`} />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="A pink cassette player with this week's family show in it" />
        <meta name="twitter:card" content="summary_large_image" />
        <ScrollViewStyleReset />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
