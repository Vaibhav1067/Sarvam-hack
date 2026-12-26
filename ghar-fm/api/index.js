/** Vercel sends every page and every /api call here. Files such as pictures and sounds are served without it. */
const path = require("node:path");
const { createRequestHandler } = require("expo-server/adapter/vercel");

module.exports = createRequestHandler({ build: path.join(__dirname, "../dist/server") });
