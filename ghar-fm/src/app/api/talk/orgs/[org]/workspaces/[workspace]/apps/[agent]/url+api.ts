/**
 * Where Sarvam's Voice Agents SDK asks for the address of a talk. The SDK builds this path itself. What it puts in it is
 * ignored: only our own agent can be reached. A minute costs 3.5 credits, so there is a limit for each person and for all.
 */
import { DAY, pace, route } from "../../../../../../../../../server/door";
import { openTalk } from "../../../../../../../../../server/talk";

const FOR_ONE = 6, FOR_ALL = 40;

const open = route(async ({ family }) => {
  pace(`talk/${family}`, FOR_ONE, DAY, "That was enough talking for today. You can still record a note.");
  pace("talks", FOR_ALL, DAY, "The host has talked a lot today. You can still record a note.");
  return openTalk();
}, { guests: true });

/** The SDK can only send headers, and the door reads a body. */
export async function GET(request: Request) {
  // Opening a talk costs credits, and anybody can open a link. Only the app sends this header, and a page of another site cannot.
  if (request.headers.get("x-ghar-fm") !== "1") return Response.json({ message: "The host can only be reached from Ghar FM." }, { status: 403 });
  const family = request.headers.get("x-family"), token = request.headers.get("x-token");
  return open(new Request(request.url, {
    method: "POST", headers: { "x-forwarded-for": request.headers.get("x-forwarded-for") ?? "" },
    body: JSON.stringify(family ? { family, token } : { guest: true }),
  }));
}
