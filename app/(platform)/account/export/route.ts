import { NextResponse } from "next/server";
import { getMyData } from "@/lib/account/server";
import { loginPath } from "@/lib/auth/redirect";
import { getCurrentUser } from "@/lib/auth/session";

/**
 * GET /account/export: the signed-in person's data as a JSON file (GDPR right
 * of access and data portability). Exactly the data shown on /account, read
 * with their own session, so RLS guarantees nobody else's rows are included.
 */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(new URL(loginPath("/account"), request.url), { status: 303 });

  const data = await getMyData(user);
  const day = data.exportedAt.slice(0, 10);
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="markthalle-my-data-${day}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
