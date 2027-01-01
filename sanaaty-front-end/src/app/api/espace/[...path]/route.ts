import { NextResponse, type NextRequest } from "next/server";
import { API_SERVER_URL } from "@/lib/api";
import {
  encodeSession,
  readSession,
  SESSION_COOKIE,
  SESSION_COOKIE_OPTIONS,
} from "@/lib/session";

const UUID_SEGMENT =
  "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}";

const ALLOWED_ROUTES: { method: string; pattern: RegExp }[] = [
  { method: "GET", pattern: /^users\/me$/ },
  { method: "PATCH", pattern: /^users\/me$/ },
  { method: "PATCH", pattern: /^users\/me\/deactivate$/ },
  { method: "GET", pattern: /^trades$/ },
  { method: "GET", pattern: new RegExp(`^trades\\/${UUID_SEGMENT}\\/specialties$`) },
  { method: "GET", pattern: /^artisans\/me\/profile$/ },
  { method: "PUT", pattern: /^artisans\/me\/profile$/ },
  { method: "GET", pattern: /^favorites$/ },
  { method: "POST", pattern: /^favorites$/ },
  { method: "DELETE", pattern: new RegExp(`^favorites\\/${UUID_SEGMENT}$`) },
  { method: "POST", pattern: /^service-requests$/ },
  { method: "GET", pattern: /^service-requests\/me$/ },
  {
    method: "PATCH",
    pattern: new RegExp(`^service-requests\\/${UUID_SEGMENT}\\/cancel$`),
  },
  { method: "GET", pattern: /^artisans\/me\/service-requests$/ },
  {
    method: "GET",
    pattern: new RegExp(`^artisans\\/me\\/service-requests\\/${UUID_SEGMENT}$`),
  },
  {
    method: "PATCH",
    pattern: new RegExp(
      `^artisans\\/me\\/service-requests\\/${UUID_SEGMENT}\\/(accept|refuse|close|cancel)$`,
    ),
  },
  { method: "GET", pattern: /^shops\/me$/ },
  { method: "PUT", pattern: /^shops\/me$/ },
  { method: "GET", pattern: /^products\/me$/ },
  { method: "POST", pattern: /^products$/ },
  { method: "PUT", pattern: new RegExp(`^products\\/${UUID_SEGMENT}$`) },
  {
    method: "PATCH",
    pattern: new RegExp(
      `^products\\/${UUID_SEGMENT}\\/(pause|reactivate|mark-sold)$`,
    ),
  },
  {
    method: "POST",
    pattern: new RegExp(`^products\\/${UUID_SEGMENT}\\/photos$`),
  },
  {
    method: "DELETE",
    pattern: new RegExp(`^products\\/${UUID_SEGMENT}\\/photos\\/${UUID_SEGMENT}$`),
  },
  { method: "GET", pattern: /^campaigns\/me$/ },
  { method: "POST", pattern: /^campaigns$/ },
  {
    method: "PATCH",
    pattern: new RegExp(`^campaigns\\/${UUID_SEGMENT}\\/submit$`),
  },
  { method: "GET", pattern: /^notifications$/ },
  { method: "GET", pattern: /^notifications\/unread-count$/ },
  {
    method: "PATCH",
    pattern: new RegExp(`^notifications\\/${UUID_SEGMENT}\\/read$`),
  },
  { method: "POST", pattern: /^notifications\/read-all$/ },
  { method: "GET", pattern: /^admin\/dashboard$/ },
  { method: "GET", pattern: /^admin\/customers$/ },
  {
    method: "PATCH",
    pattern: new RegExp(`^admin\\/customers\\/${UUID_SEGMENT}\\/status$`),
  },
  { method: "GET", pattern: /^admin\/artisans$/ },
  {
    method: "PATCH",
    pattern: new RegExp(`^admin\\/artisans\\/${UUID_SEGMENT}\\/status$`),
  },
  {
    method: "PATCH",
    pattern: new RegExp(
      `^admin\\/artisans\\/${UUID_SEGMENT}\\/verification-status$`,
    ),
  },
  {
    method: "PATCH",
    pattern: new RegExp(`^admin\\/artisans\\/${UUID_SEGMENT}\\/(hide|restore)$`),
  },
  { method: "GET", pattern: /^admin\/shops$/ },
  {
    method: "PATCH",
    pattern: new RegExp(
      `^admin\\/shops\\/${UUID_SEGMENT}\\/verification-status$`,
    ),
  },
  {
    method: "PATCH",
    pattern: new RegExp(`^admin\\/shops\\/${UUID_SEGMENT}\\/(hide|restore)$`),
  },
  { method: "GET", pattern: /^admin\/products$/ },
  {
    method: "PATCH",
    pattern: new RegExp(`^admin\\/products\\/${UUID_SEGMENT}\\/(hide|restore)$`),
  },
  { method: "GET", pattern: /^admin\/reports$/ },
  {
    method: "PATCH",
    pattern: new RegExp(`^admin\\/reports\\/${UUID_SEGMENT}\\/status$`),
  },
  { method: "GET", pattern: /^admin\/audit-logs$/ },
  { method: "GET", pattern: /^admin\/campaigns$/ },
  {
    method: "PATCH",
    pattern: new RegExp(
      `^admin\\/campaigns\\/${UUID_SEGMENT}\\/(approve|suspend|end)$`,
    ),
  },
  { method: "POST", pattern: /^admin\/campaigns\/expire$/ },
];

const KNOWN_BACKEND_MESSAGES: Record<string, string> = {
  "Artisan profile fields are only editable by artisans.":
    "Seuls les artisans peuvent renseigner une description et une expérience.",
  "No profile changes were provided.":
    "Aucune modification n’a été saisie.",
  "Email is already in use.":
    "Cette adresse e-mail est déjà utilisée par un autre compte.",
  "Phone number is already in use.":
    "Ce numéro de téléphone est déjà utilisé par un autre compte.",
  "Email must not be blank.": "L’adresse e-mail ne peut pas être vide.",
  "Wait before requesting another email verification code.":
    "Patientez avant de demander un nouveau code de vérification.",
  "This account already has a shop profile.":
    "Ce compte possède déjà un profil boutique.",
  "Create a shop profile before publishing products.":
    "Créez votre profil boutique avant de publier une annonce.",
  "Suspended shop profiles cannot publish products.":
    "Une boutique suspendue ne peut pas publier d’annonce.",
  "Create a shop profile before creating campaigns.":
    "Créez votre profil boutique avant de créer une campagne.",
  "Product must be ACTIVE before this action.":
    "L’annonce doit être en ligne pour cette action.",
  "Product must be PAUSED before this action.":
    "L’annonce doit être en pause pour cette action.",
  "Only active or paused products can be marked as sold.":
    "Seules les annonces en ligne ou en pause peuvent être marquées comme vendues.",
  "A product under review or rejected cannot be reactivated.":
    "Une annonce en cours de vérification ou rejetée ne peut pas être réactivée.",
  "A product from a suspended shop cannot be reactivated.":
    "Une annonce d’une boutique suspendue ne peut pas être réactivée.",
  "A product may have at most 10 photos.":
    "Une annonce peut contenir au maximum 10 photos.",
  "At most 10 photos are allowed.":
    "Une annonce peut contenir au maximum 10 photos.",
  "Each photo must not exceed 5 MB.":
    "Chaque photo ne doit pas dépasser 5 Mo.",
  "Only JPEG, PNG and WebP photos are allowed.":
    "Seules les photos JPEG, PNG et WebP sont acceptées.",
  "A photo cannot be empty.": "Une photo ne peut pas être vide.",
  "At least one photo is required.": "Sélectionnez au moins une photo.",
  "Product category not found or inactive.":
    "La catégorie sélectionnée n’est pas disponible.",
  "The product category or one of its parents is inactive.":
    "La catégorie sélectionnée ou l’une de ses catégories parentes est inactive.",
  "endsAt must be after startsAt.":
    "La date de fin doit être postérieure à la date de début.",
  "productId is required when targetType is PRODUCT.":
    "Sélectionnez un produit pour une campagne produit.",
  "productId must be omitted when targetType is SHOP.":
    "Retirez le produit sélectionné pour une campagne boutique.",
  "Product not found in your shop.":
    "Le produit sélectionné n’appartient pas à votre boutique.",
  "Only draft campaigns can be submitted for approval.":
    "Seules les campagnes en brouillon peuvent être soumises.",
  "Campaign not found.": "Campagne introuvable.",
  "Service request must be CONSULTED before this action.":
    "Cette demande a déjà été traitée.",
  "Service request must be ACCEPTED before this action.":
    "Cette demande doit d’abord être acceptée.",
  "Only active service requests can be cancelled.":
    "Seules les demandes en cours peuvent être annulées.",
  "Service request not found.": "Demande introuvable.",
  "Active artisan not found.": "Cet artisan n’est plus disponible.",
  "Preferred end date must not be before preferred start date.":
    "La date de fin souhaitée ne peut pas précéder la date de début.",
  "Product not found.": "Annonce introuvable.",
  "Product photo not found.": "Photo introuvable.",
  "Shop profile not found.": "Profil boutique introuvable.",
  "Artisan profile not found.": "Profil artisan introuvable.",
  "latitude and longitude must both be provided.":
    "Renseignez la latitude et la longitude ensemble.",
  "latitude must be between -90 and 90.":
    "La latitude doit être comprise entre -90 et 90.",
  "longitude must be between -180 and 180.":
    "La longitude doit être comprise entre -180 et 180.",
  "A service name may only appear once.":
    "Un même service ne peut apparaître qu’une seule fois.",
  "A service area may only appear once.":
    "Une même zone d’intervention ne peut apparaître qu’une seule fois.",
  "Only one opening interval may be provided per day.":
    "Un seul créneau horaire est autorisé par jour.",
  "Opening time must be earlier than closing time.":
    "L’heure d’ouverture doit précéder l’heure de fermeture.",
  "A specialty may only be selected once.":
    "Une spécialité ne peut être sélectionnée qu’une seule fois.",
  "Every specialty must be active and belong to the selected trade.":
    "Chaque spécialité doit appartenir au métier sélectionné.",
  "Active trade not found.": "Le métier sélectionné n’est pas disponible.",
  "Customer account not found.": "Compte client introuvable.",
  "Artisan account not found.": "Compte artisan introuvable.",
  "Report not found.": "Signalement introuvable.",
  "Only ACTIVE and SUSPENDED account statuses are supported.":
    "Seuls les statuts actif et suspendu sont autorisés.",
  "Deleted products cannot be hidden.":
    "Une annonce supprimée ne peut pas être masquée.",
  "Only hidden products can be restored.":
    "Seule une annonce masquée peut être restaurée.",
  "Only suspended shops can be restored.":
    "Seule une boutique suspendue peut être restaurée.",
  "Only suspended artisans can be restored.":
    "Seul un artisan suspendu peut être restauré.",
  "Reports cannot be moved back to OPEN.":
    "Un signalement ne peut pas revenir au statut ouvert.",
  "Terminal report statuses cannot be changed.":
    "Un signalement traité ou rejeté ne peut plus être modifié.",
  "Report is already in review.":
    "Ce signalement est déjà en cours de traitement.",
  "Only pending or suspended campaigns can be approved.":
    "Seules les campagnes en attente ou suspendues peuvent être approuvées.",
  "Expired campaigns cannot be activated.":
    "Une campagne échue ne peut pas être activée.",
  "Only active or pending campaigns can be suspended.":
    "Seules les campagnes actives ou en attente peuvent être suspendues.",
  "Campaign is already ended.": "Cette campagne est déjà terminée.",
};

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

function jsonError(message: string, status: number): NextResponse {
  const response = NextResponse.json({ message }, { status });
  if (status === 401) {
    clearSessionCookie(response);
  }
  return noStore(response);
}

function isAllowed(method: string, joined: string): boolean {
  return ALLOWED_ROUTES.some(
    (route) => route.method === method && route.pattern.test(joined),
  );
}

function extractBackendDetail(data: unknown): string | null {
  if (!data || typeof data !== "object") {
    return null;
  }
  const record = data as Record<string, unknown>;
  for (const key of ["detail", "message"]) {
    if (typeof record[key] === "string" && record[key].length > 0) {
      return record[key] as string;
    }
  }
  return null;
}

function frenchErrorMessage(status: number, detail: string | null): string {
  if (detail && KNOWN_BACKEND_MESSAGES[detail]) {
    return KNOWN_BACKEND_MESSAGES[detail];
  }
  if (status === 400) {
    return "Les informations saisies sont invalides. Vérifiez les champs du formulaire.";
  }
  if (status === 401) {
    return "Votre session a expiré. Reconnectez-vous.";
  }
  if (status === 403) {
    return "Cette action n’est pas autorisée pour votre compte.";
  }
  if (status === 404) {
    return "Élément introuvable.";
  }
  if (status === 409) {
    return "L’action est impossible dans l’état actuel.";
  }
  if (status === 429) {
    return "Trop de tentatives. Réessayez dans quelques instants.";
  }
  if (status >= 500) {
    return "Le service Sana3ty est momentanément indisponible. Réessayez plus tard.";
  }
  return "La demande n’a pas pu aboutir.";
}

interface RouteContext {
  params: Promise<{ path: string[] }>;
}

async function forward(
  request: NextRequest,
  { params }: RouteContext,
): Promise<NextResponse> {
  const { path } = await params;
  const joined = path.join("/");
  const method = request.method;
  if (!isAllowed(method, joined)) {
    return jsonError("Action inconnue.", 404);
  }

  const session = await readSession();
  if (!session) {
    return jsonError("Votre session a expiré. Reconnectez-vous.", 401);
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
    Authorization: `Bearer ${session.token}`,
  };
  let payload: BodyInit | undefined;
  try {
    if (method !== "GET" && method !== "DELETE") {
      const contentType = request.headers.get("content-type") ?? "";
      if (contentType.includes("multipart/form-data")) {
        payload = await request.formData();
      } else {
        const text = await request.text();
        if (text.trim().length > 0) {
          try {
            JSON.parse(text);
          } catch {
            return jsonError("Requête invalide.", 400);
          }
          headers["Content-Type"] = "application/json";
          payload = text;
        }
      }
    }
  } catch {
    return jsonError("Requête invalide.", 400);
  }

  let backendResponse: Response;
  try {
    backendResponse = await fetch(`${API_SERVER_URL}/api/${joined}`, {
      method,
      headers,
      body: payload,
      cache: "no-store",
    });
  } catch {
    return jsonError(
      "Le serveur Sana3ty est momentanément injoignable. Réessayez plus tard.",
      503,
    );
  }

  if (backendResponse.status === 204) {
    return noStore(new NextResponse(null, { status: 204 }));
  }

  let text = "";
  try {
    text = await backendResponse.text();
  } catch {
    text = "";
  }
  let data: unknown = null;
  if (text.length > 0) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!backendResponse.ok) {
    const status = backendResponse.status >= 500 ? 503 : backendResponse.status;
    return jsonError(
      frenchErrorMessage(backendResponse.status, extractBackendDetail(data)),
      status,
    );
  }

  const response = noStore(
    NextResponse.json(data ?? {}, { status: backendResponse.status }),
  );
  if (method === "PATCH" && joined === "users/me" && data && typeof data === "object") {
    const updated = data as { firstName?: unknown; lastName?: unknown };
    if (
      typeof updated.firstName === "string" &&
      typeof updated.lastName === "string"
    ) {
      response.cookies.set(
        SESSION_COOKIE,
        encodeSession({
          token: session.token,
          user: {
            ...session.user,
            firstName: updated.firstName,
            lastName: updated.lastName,
          },
        }),
        SESSION_COOKIE_OPTIONS,
      );
    }
  }
  return response;
}

export function GET(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  return forward(request, context);
}

export function POST(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  return forward(request, context);
}

export function PUT(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  return forward(request, context);
}

export function PATCH(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  return forward(request, context);
}

export function DELETE(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  return forward(request, context);
}
