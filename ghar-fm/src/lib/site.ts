/** Where this copy of the app lives. The browser's part gets it from the build, the server's part asks Vercel while it runs. */
const HOST = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const SITE = process.env.EXPO_PUBLIC_SITE || (HOST ? `https://${HOST}` : "https://ghar-fm.vercel.app");
