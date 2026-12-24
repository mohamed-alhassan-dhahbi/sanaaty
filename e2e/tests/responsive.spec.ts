import { expect, test } from "@playwright/test";
import {
  expectNoHorizontalOverflow,
  loginAs,
  readSeed,
} from "./helpers";

const seed = readSeed();

test.describe("Responsive mobile", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("navigation mobile et absence de débordement sur les pages publiques", async ({
    page,
  }) => {
    const publicPages = [
      "/",
      "/marketplace",
      "/artisans",
      "/boutiques",
      "/services",
      "/assistant",
      "/connexion",
      `/produits/${seed.product.id}`,
      `/artisans/${seed.artisan.id}`,
      `/boutiques/${seed.shop.id}`,
    ];
    for (const path of publicPages) {
      await page.goto(path);
      await expectNoHorizontalOverflow(page);
    }

    await page.goto("/");
    await expect(
      page.getByRole("navigation", { name: "Navigation principale" }),
    ).toBeHidden();
    const menuButton = page.getByRole("button", { name: "Ouvrir le menu" });
    await expect(menuButton).toBeVisible();
    await menuButton.click();

    await expect(
      page.getByRole("button", { name: "Fermer le menu" }),
    ).toBeVisible();
    const mobileNav = page.getByRole("navigation", { name: "Navigation mobile" });
    await expect(mobileNav).toBeVisible();
    for (const label of [
      "Services",
      "Artisans",
      "Marketplace",
      "Boutiques",
      "Assistant IA",
    ]) {
      await expect(
        mobileNav.getByRole("link", { name: new RegExp(label) }),
      ).toBeVisible();
    }
    await mobileNav.getByRole("link", { name: "Marketplace", exact: true }).click();
    await expect(page).toHaveURL(/\/marketplace$/);
    await expect(page.getByRole("button", { name: "Ouvrir le menu" })).toBeVisible();
  });

  test("espace personnel client sans débordement", async ({ page }) => {
    await loginAs(page, seed.client.email, seed.password);
    for (const path of [
      "/espace",
      "/espace/profil",
      "/espace/favoris",
      "/espace/demandes",
    ]) {
      await page.goto(path);
      await expectNoHorizontalOverflow(page);
    }
  });
});
