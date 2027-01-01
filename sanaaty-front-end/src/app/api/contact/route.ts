import { NextResponse, type NextRequest } from "next/server";
import { apiFetch, ApiError } from "@/lib/api";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Requête JSON invalide." },
      { status: 400 },
    );
  }

  try {
    const response = await apiFetch("/api/contact", {
      method: "POST",
      body,
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      return NextResponse.json(
        {
          message:
            (data && typeof data === "object" && "message" in data && typeof data.message === "string"
              ? data.message
              : null) ?? "Impossible d'envoyer votre message.",
        },
        { status: response.status },
      );
    }
    return NextResponse.json(
      data ?? { message: "Votre message a bien été envoyé." },
      { status: 200 },
    );
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json(
        { message: error.message },
        { status: error.status },
      );
    }
    return NextResponse.json(
      { message: "Le serveur est momentanément indisponible." },
      { status: 503 },
    );
  }
}
