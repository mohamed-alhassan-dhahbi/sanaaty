import { expect, test } from "@playwright/test";
import { readSeed } from "./helpers";

const seed = readSeed();

test.describe("Découverte publique", () => {
  test("accueil et navigation principale", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Trouvez un artisan qualifié",
    );
    const nav = page.getByRole("navigation", { name: "Navigation principale" });
    for (const label of ["Services", "Artisans", "Marketplace", "Boutiques"]) {
      await expect(
        nav.getByRole("link", { name: label, exact: true }),
      ).toBeVisible();
    }
    await expect(nav.getByRole("link", { name: /Assistant IA/ })).toBeVisible();
  });

  test("marketplace : filtre, fiche produit et contacts protégés", async ({
    page,
  }) => {
    await page.goto("/marketplace");
    await expect(page.getByRole("heading", { name: /Annonces/ })).toBeVisible();
    await page.locator("#keyword").fill(seed.product.name);
    await page.getByRole("button", { name: "Filtrer" }).click();
    await expect(page).toHaveURL(/keyword=/);
    const cardLink = page.getByRole("link", {
      name: seed.product.name,
      exact: true,
    });
    await expect(cardLink).toBeVisible();
    await cardLink.click();

    await expect(
      page.getByRole("heading", { level: 1, name: seed.product.name }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Contacter le vendeur" }),
    ).toBeVisible();
    await expect(page.getByText("Ouvrir WhatsApp")).toHaveCount(0);
    await expect(
      page.locator('section[aria-label="Coordonnées privées"]'),
    ).toHaveCount(0);
    const body = page.locator("body");
    await expect(body).not.toContainText(seed.artisan.phone);
    await expect(body).not.toContainText(seed.client.phone);
    await expect(body).not.toContainText(seed.shop.tradeName + " : 12 rue privée");
  });

  test("artisans : filtre, fiche et contact privé masqué aux visiteurs", async ({
    page,
  }) => {
    await page.goto("/artisans");
    await page.locator("#keyword").fill(seed.artisan.fullName);
    await page.getByRole("button", { name: "Filtrer" }).click();
    const link = page.getByRole("link", {
      name: seed.artisan.fullName,
      exact: true,
    });
    await expect(link).toBeVisible();
    await link.click();

    await expect(
      page.getByRole("heading", { level: 1, name: seed.artisan.fullName }),
    ).toBeVisible();
    await expect(page.getByText("Vérifié", { exact: true }).first()).toBeVisible();
    await expect(page.getByText(seed.artisan.tradeName).first()).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Contacter cet artisan" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Connectez-vous pour envoyer une demande" }),
    ).toBeVisible();
    await expect(
      page.locator('section[aria-label="Coordonnées privées"]'),
    ).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(seed.artisan.phone);
  });

  test("boutiques : filtre et fiche avec annonces", async ({ page }) => {
    await page.goto("/boutiques");
    await page.locator("#keyword").fill(seed.shop.tradeName);
    await page.getByRole("button", { name: "Filtrer" }).click();
    const link = page.getByRole("link", {
      name: seed.shop.tradeName,
      exact: true,
    });
    await expect(link).toBeVisible();
    await link.click();

    await expect(
      page.getByRole("heading", { level: 1, name: seed.shop.tradeName }),
    ).toBeVisible();
    await expect(page.getByText("Vérifié", { exact: true }).first()).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Annonces de la boutique/ }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: seed.product.name, exact: true }),
    ).toBeVisible();
    await expect(
      page.locator('section[aria-label="Coordonnées privées"]'),
    ).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(seed.artisan.phone);
  });

  test("services : métiers, spécialités et filtre vers les artisans", async ({
    page,
  }) => {
    await page.goto("/services");
    await expect(
      page.getByRole("heading", { level: 1, name: "Services" }),
    ).toBeVisible();
    await expect(page.getByText(seed.artisan.tradeName)).toBeVisible();
    const specialtyLink = page.getByRole("link", {
      name: seed.artisan.specialtyName,
      exact: true,
    });
    await expect(specialtyLink).toBeVisible();
    await specialtyLink.click();
    await expect(page).toHaveURL(/tradeId=/);
    await expect(page).toHaveURL(/specialtyId=/);
    await expect(
      page.getByRole("link", { name: seed.artisan.fullName, exact: true }),
    ).toBeVisible();
  });

  test("assistant : repli automatique sur la recherche classique", async ({
    page,
  }) => {
    await page.goto("/assistant");
    await expect(
      page.getByRole("heading", { level: 1, name: "Assistant IA" }),
    ).toBeVisible();
    await page.locator("#assistant-query").fill(seed.product.name);
    await page.locator("#assistant-city").fill("Tunis");
    await page.getByRole("button", { name: "Lancer la recherche" }).click();

    await expect(
      page.getByText(
        "L’assistant IA est temporairement indisponible. Voici les résultats de la recherche classique.",
      ),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: seed.product.name, exact: true }),
    ).toBeVisible();
  });
});
