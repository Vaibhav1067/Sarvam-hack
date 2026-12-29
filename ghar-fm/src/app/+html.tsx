/** The page around the web app. WhatsApp and others read a link's name, words and picture from here, without running the app. */
import { SITE } from "../lib/site";
import { FACES, FIRST } from "../ui/fonts.web";
import { ScrollViewStyleReset, useServerDocumentContext } from "expo-router/html";
import type { PropsWithChildren } from "react";

const NAME = "Ghar FM", LINE = "Your family's own radio station";
/** A slim pink scrollbar for whoever has a mouse. A phone keeps its own, which takes no room. The last line is for Firefox. */
const BAR = `@media (hover:hover) and (pointer:fine){
::-webkit-scrollbar{width:14px;height:14px}
::-webkit-scrollbar-track,::-webkit-scrollbar-corner{background:transparent}
::-webkit-scrollbar-button{display:none}
::-webkit-scrollbar-thumb{min-height:56px;border:4px solid transparent;border-radius:7px;background:rgba(212,30,96,.34) padding-box}
::-webkit-scrollbar-thumb:hover{background-color:rgba(212,30,96,.62)}
::-webkit-scrollbar-thumb:active{background-color:#D41E60}
@supports not selector(::-webkit-scrollbar){*{scrollbar-width:thin;scrollbar-color:rgba(212,30,96,.45) transparent}}
}`;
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
        {FIRST.map((file) => <link key={file} rel="preload" as="font" type="font/woff2" href={file} crossOrigin="anonymous" />)}
        {/* A tape that slides in from the side must not make the page wider than the phone. */}
        <style dangerouslySetInnerHTML={{ __html: `${FACES} html,body{overflow-x:clip} *{-webkit-tap-highlight-color:transparent;touch-action:manipulation} :focus-visible{outline:3px solid #D41E60!important;outline-offset:3px;border-radius:16px} input:focus-visible,textarea:focus-visible{outline:none!important} div:has(>.reach:focus-visible){outline:3px solid #D41E60;outline-offset:-6px;border-radius:16px} ${BAR}` }} />
        <ScrollViewStyleReset />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {/* Seen at once, while the app itself is still on its way. _layout.tsx takes it away. */}
        <div id="hello" style={{ position: "fixed", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, background: "linear-gradient(#FFD0E0, #FFF8FA)", color: "#1A1626", textAlign: "center" }}>
          <div style={{ fontFamily: "GoogleSans_700Bold, sans-serif", fontSize: 44 }}>{NAME}</div>
          <div style={{ fontFamily: "GoogleSans_400Regular, sans-serif", fontSize: 18, color: "#5F5A6E" }}>{LINE}</div>
        </div>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
