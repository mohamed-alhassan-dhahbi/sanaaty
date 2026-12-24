import { NextResponse } from "next/server";
import { apiGet, ApiError } from "@/lib/api";
import { readSession, SESSION_COOKIE, SESSION_COOKIE_OPTIONS } from "@/lib/session";

function noStore(response: NextResponse): NextResponse {
  response.headers.set("Cache-Control", "no-store");
  return response;
}

function clearSessionCookie(response: NextResponse): NextResponse {
  response.cookies.set(SESSION_COOKIE, "", {
    ...SESSION_COOKIE_OPTIONS,
    maxAge: 0,
  });
  return response;
}

export async function GET(): Promise<NextResponse> {
  const session = await readSession();
  if (!session) {
    return noStore(
      NextResponse.json({ message: "Non authentifié." }, { status: 401 }),
    );
  }

  try {
    await apiGet<unknown>("/api/users/me", {}, session.token);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
      return noStore(
        clearSessionCookie(
          NextResponse.json({ message: "Session expirée." }, { status: 401 }),
        ),
      );
    }
    return noStore(
      NextResponse.json(
        { message: "Impossible de vérifier la session pour le moment." },
        { status: 503 },
      ),
    );
  }

  return noStore(NextResponse.json({ user: session.user }, { status: 200 }));
}

export async function DELETE(): Promise<NextResponse> {
  return noStore(clearSessionCookie(new NextResponse(null, { status: 204 })));
}
