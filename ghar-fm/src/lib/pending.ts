/** The recording on its way from the recorder to the next screen. It is only ever held in memory. */
import type { Recording } from "./store";
export const pending: { now: Recording | null } = { now: null };
