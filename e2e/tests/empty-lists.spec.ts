import { expect, test } from "@playwright/test";
import { loginAs, readSeed } from "./helpers";

const seed = readSeed();

test.describe("Listes vides", () => {
  test("recherches publiques sans résultat", async ({ page }) => {
    const impossible = "introuvable-e2e-xyz";

    await page.goto(`/marketplace?keyword=${impossible}`);
    await expect(page.getByText("Aucune annonce ne correspond à votre recherche.")).toBeVisible();

    await page.goto(`/artisans?keyword=${impossible}`);
    await expect(page.getByText("Aucun artisan ne correspond à votre recherche.")).toBeVisible();

    await page.goto(`/boutiques?keyword=${impossible}`);
    await expect(page.getByText("Aucune boutique ne correspond à votre recherche.")).toBeVisible();
  });

  test("compte client sans activité : favoris et demandes vides", async ({
    page,
  }) => {
    await loginAs(page, seed.emptyClient.email, seed.password);
    await expect(
      page.getByRole("heading", { name: `Bonjour, ${seed.emptyClient.firstName}` }),
    ).toBeVisible();

    await page.goto("/espace/favoris");
    await expect(
      page.getByRole("heading", { level: 1, name: "Mes favoris" }),
    ).toBeVisible();
    await expect(page.getByText("Aucun favori pour le moment")).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Explorer le marketplace" }),
    ).toBeVisible();

    await page.goto("/espace/demandes");
    await expect(
      page.getByRole("heading", { level: 1, name: "Mes demandes" }),
    ).toBeVisible();
    await expect(
      page.getByText("Aucune demande envoyée pour le moment"),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Trouver un artisan" }),
    ).toBeVisible();
  });

  test("administration : signalements, campagnes et recherche utilisateurs vides", async ({
    page,
  }) => {
    await loginAs(page, seed.admin.email, seed.password);

    await page.goto("/espace/admin/signalements");
    await expect(
      page.getByRole("heading", { level: 1, name: "Signalements" }),
    ).toBeVisible();
    await expect(page.getByText("Aucun signalement trouvé")).toBeVisible();

    await page.goto("/espace/admin/campagnes");
    await expect(
      page.getByRole("heading", { level: 1, name: "Campagnes sponsorisées" }),
    ).toBeVisible();
    await expect(page.getByText("Aucune campagne trouvée")).toBeVisible();

    await page.goto("/espace/admin/utilisateurs?q=introuvable-e2e-xyz");
    await expect(
      page.getByRole("heading", { level: 1, name: "Utilisateurs" }),
    ).toBeVisible();
    await expect(page.getByText("Aucun compte trouvé")).toBeVisible();
  });
});
