import { familyResponse } from "@/lib/db/families";
import { requireMember, route } from "@/lib/server/http";

export const GET = route(async (request) => Response.json(await familyResponse(await requireMember(request))));
