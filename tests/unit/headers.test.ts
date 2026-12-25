import { expect, it } from "vitest";
import config from "../../next.config";

it("lets our own pages use the microphone and the camera, and nobody else", async () => {
  const headers = (await config.headers!()).flatMap((rule) => rule.headers);
  const policy = headers.find((header) => header.key === "Permissions-Policy")?.value;
  expect(policy).toContain("microphone=(self)");
  expect(policy).toContain("camera=(self)");
  expect(policy).toContain("geolocation=()");
});
