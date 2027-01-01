import { NextResponse, type NextRequest } from "next/server";
import { apiFetch, ApiError } from "@/lib/api";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ tradeId: string }> },
) {
  const { tradeId } = await context.params;
  if (!UUID_REGEX.test(tradeId)) {
    return NextResponse.json(
      { message: "Identifiant de métier invalide." },
      { status: 400 },
    );
  }
  try {
    const response = await apiFetch(`/api/trades/${tradeId}/specialties`, {
      method: "GET",
    });
    const data: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      return NextResponse.json(
        data ?? { message: "Impossible de charger les spécialités." },
        { status: response.status },
      );
    }
    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ message: error.message }, { status: 503 });
    }
    return NextResponse.json(
      { message: "Le serveur Sana3ty est momentanément injoignable." },
      { status: 503 },
    );
  }
}
