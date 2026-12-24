import { expect, test } from "@playwright/test";
import { readSeed } from "./helpers";

const seed = readSeed();
const DOWN_URL = process.env.E2E_DOWN_BASE_URL ?? "http://localhost:3102";
const UNREACHABLE = "Le serveur Sana3ty est momentanément injoignable.";

test.describe("Erreurs API (backend indisponible)", () => {
  test("listes publiques : message d'erreur français sans détails techniques", async ({
    page,
  }) => {
    for (const path of ["/marketplace", "/artisans", "/boutiques", "/services"]) {
      await page.goto(`${DOWN_URL}${path}`);
      await expect(
        page.getByRole("alert").filter({ hasText: UNREACHABLE }),
      ).toBeVisible();
    }
  });

  test("fiche produit : erreur contrôlée et retour marketplace", async ({
    page,
  }) => {
    await page.goto(`${DOWN_URL}/produits/${seed.product.id}`);
    await expect(
      page.getByRole("alert").filter({ hasText: UNREACHABLE }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "← Retour au Marketplace" }),
    ).toBeVisible();
  });

  test("connexion : erreur française quand le backend est indisponible", async ({
    page,
  }) => {
    await page.goto(`${DOWN_URL}/connexion`);
    await page.locator("#login-identifier").fill(seed.client.email);
    await page.locator("#login-password").fill(seed.password);
    await page.getByRole("button", { name: "Se connecter" }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: UNREACHABLE }),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/connexion/);
  });

  test("assistant : erreur 503 française quand IA et recherche classique sont indisponibles", async ({
    page,
  }) => {
    await page.goto(`${DOWN_URL}/assistant`);
    await page.locator("#assistant-query").fill(seed.product.name);
    await page.getByRole("button", { name: "Lancer la recherche" }).click();
    await expect(
      page
        .getByRole("alert")
        .filter({
          hasText:
            "L’assistant et la recherche classique sont momentanément indisponibles. Réessayez plus tard.",
        }),
    ).toBeVisible();
  });
});
