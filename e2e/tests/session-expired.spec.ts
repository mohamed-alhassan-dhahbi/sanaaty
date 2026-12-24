import { expect, test } from "@playwright/test";
import { readSeed } from "./helpers";

const seed = readSeed();
const BASE_URL = process.env.E2E_BASE_URL ?? "http://localhost:3100";

function expiredSessionValue(): string {
  return Buffer.from(
    JSON.stringify({
      token: "session-expiree.jwt.invalide",
      user: {
        id: seed.client.id,
        firstName: seed.client.firstName,
        lastName: seed.client.lastName,
        role: "CUSTOMER",
      },
    }),
    "utf8",
  ).toString("base64url");
}

test.describe("Session expirée", () => {
  test("contact privé masqué et message de reconnexion", async ({
    page,
    context,
  }) => {
    await context.addCookies([
      {
        name: "sanaaty_session",
        value: expiredSessionValue(),
        url: BASE_URL,
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);
    await page.goto(`/produits/${seed.product.id}`);

    const alert = page.getByRole("alert").filter({
      hasText: "Votre session a expiré",
    });
    await expect(alert).toBeVisible();
    await expect(alert).toContainText(
      "Reconnectez-vous pour afficher les coordonnées privées.",
    );
    await expect(alert.getByRole("link", { name: "Se reconnecter" })).toBeVisible();
    await expect(
      page.locator('section[aria-label="Coordonnées privées"]'),
    ).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(seed.artisan.phone);
  });

  test("espace protégé redirigé et cookie nettoyé par /api/session", async ({
    page,
    context,
  }) => {
    const cookie = {
      name: "sanaaty_session",
      value: expiredSessionValue(),
      url: BASE_URL,
      httpOnly: true,
      sameSite: "Lax" as const,
    };

    await context.addCookies([cookie]);
    const response = await context.request.get(`${BASE_URL}/api/session`);
    expect(response.status()).toBe(401);
    const payload = (await response.json()) as { message?: string };
    expect(payload.message).toBe("Session expirée.");
    const setCookie = response.headers()["set-cookie"] ?? "";
    expect(setCookie).toContain("sanaaty_session=");
    expect(setCookie).toMatch(/Max-Age=0|Expires=Thu, 01 Jan 1970/i);
    const remaining = (await context.cookies()).find(
      (entry) => entry.name === "sanaaty_session",
    );
    expect(remaining?.value ?? "").toBe("");

    await context.addCookies([cookie]);
    await page.goto("/espace");
    await expect(page).toHaveURL(/\/connexion\?next=(%2F|\/)espace/);

    await page.goto("/espace/admin/utilisateurs");
    await expect(page).toHaveURL(
      /\/connexion\?next=(%2F|\/)espace(%2F|\/)admin(%2F|\/)utilisateurs/,
    );
  });

  test("session valide conservée après /api/session", async ({
    page,
    context,
  }) => {
    await page.goto("/connexion");
    await page.locator("#login-identifier").fill(seed.client.email);
    await page.locator("#login-password").fill(seed.password);
    await page.getByRole("button", { name: "Se connecter" }).click();
    await expect(page).toHaveURL(/\/espace$/);

    const response = await context.request.get(`${BASE_URL}/api/session`);
    expect(response.status()).toBe(200);
    const payload = (await response.json()) as {
      user?: { email?: string; id?: string };
    };
    expect(payload.user?.id).toBe(seed.client.id);
  });
});
