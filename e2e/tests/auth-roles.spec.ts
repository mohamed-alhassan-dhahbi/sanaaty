import { expect, test } from "@playwright/test";
import { loginAs, readSeed } from "./helpers";

const seed = readSeed();

test.describe("Authentification, rôles et actions métier", () => {
  test("visiteur anonyme redirigé vers la connexion", async ({ page }) => {
    await page.goto("/espace");
    await expect(page).toHaveURL(/\/connexion\?next=(%2F|\/)espace/);

    await page.goto("/espace/admin/utilisateurs");
    await expect(page).toHaveURL(
      /\/connexion\?next=(%2F|\/)espace(%2F|\/)admin(%2F|\/)utilisateurs/,
    );
  });

  test("identifiants invalides : message français sans fuite technique", async ({
    page,
  }) => {
    await page.goto("/connexion");
    await page.locator("#login-identifier").fill(seed.client.email);
    await page.locator("#login-password").fill("MauvaisMotDePasse!");
    await page.getByRole("button", { name: "Se connecter" }).click();

    await expect(
      page
        .getByRole("alert")
        .filter({
          hasText: "Identifiants invalides ou compte non vérifié ou suspendu.",
        }),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/connexion/);
  });

  test("client : retour next, coordonnées privées et cookie httpOnly", async ({
    page,
    context,
  }) => {
    const nextPath = `/artisans/${seed.artisan.id}`;
    await loginAs(page, seed.client.email, seed.password, nextPath);
    await expect(page).toHaveURL(new RegExp(`${nextPath}$`));
    await expect(
      page.getByRole("heading", { level: 1, name: seed.artisan.fullName }),
    ).toBeVisible();

    const contact = page.locator('section[aria-label="Coordonnées privées"]');
    await expect(contact).toBeVisible();
    await expect(contact).toContainText(seed.artisan.phone);

    const cookies = await context.cookies();
    const session = cookies.find((cookie) => cookie.name === "sanaaty_session");
    expect(session).toBeTruthy();
    expect(session?.httpOnly).toBe(true);
    expect(session?.sameSite).toBe("Lax");
    const decoded = Buffer.from(session!.value, "base64url").toString("utf8");
    expect(decoded).toContain(seed.client.id);
    expect(decoded).not.toContain(seed.password);

    const jsCookies = await page.evaluate(() => document.cookie);
    expect(jsCookies).not.toContain("sanaaty_session");
  });

  test("client : espace personnel, favoris et accès admin refusé", async ({
    page,
  }) => {
    await loginAs(page, seed.client.email, seed.password);
    await expect(
      page.getByRole("heading", { name: `Bonjour, ${seed.client.firstName}` }),
    ).toBeVisible();

    await page.goto("/espace/favoris");
    await expect(
      page.getByRole("heading", { level: 1, name: "Mes favoris" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: seed.product.name, exact: true }),
    ).toBeVisible();

    await page.goto(`/produits/${seed.product.id}`);
    await expect(
      page.getByRole("button", { name: "★ Retirer des favoris" }),
    ).toBeVisible();

    await page.goto("/espace/admin/utilisateurs");
    await expect(page).toHaveURL(/\/espace$/);
    await expect(
      page.getByRole("heading", { name: `Bonjour, ${seed.client.firstName}` }),
    ).toBeVisible();
  });

  test("client : soumet une demande de service puis se déconnecte", async ({
    page,
  }) => {
    await loginAs(page, seed.client.email, seed.password);
    await page.goto(`/artisans/${seed.artisan.id}`);
    const requestForm = page.locator("form").filter({
      has: page.locator("#request-description"),
    });
    await page.locator("#request-title").fill("Réparation E2E");
    await page.locator("#request-city").fill("Tunis");
    await page.locator("#request-area").fill("Centre E2E");
    await page.locator("#request-description").fill("Prise défectueuse à réparer");
    await expect(requestForm).toBeVisible();
    await page.getByRole("button", { name: "Envoyer la demande" }).click();
    await expect(
      page.getByText(
        `Votre demande a bien été envoyée à ${seed.artisan.fullName}.`,
      ),
    ).toBeVisible();

    await page.goto("/espace/demandes");
    await expect(
      page.getByRole("heading", { level: 1, name: "Mes demandes" }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "Réparation E2E" })).toBeVisible();
    await expect(page.getByRole("heading", { name: seed.serviceRequest.title })).toBeVisible();

    await page.goto("/");
    await page.getByRole("button", { name: "Déconnexion" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole("link", { name: "Connexion", exact: true }).first(),
    ).toBeVisible();
    await page.goto("/espace");
    await expect(page).toHaveURL(/\/connexion\?next=/);
  });

  test("artisan : demandes reçues, acceptation et fiche personnelle", async ({
    page,
  }) => {
    await loginAs(page, seed.artisan.email, seed.password);
    await expect(
      page.getByRole("heading", { name: `Bonjour, ${seed.artisan.firstName}` }),
    ).toBeVisible();

    await page.goto("/espace/demandes");
    await expect(
      page.getByRole("heading", { level: 1, name: "Demandes reçues" }),
    ).toBeVisible();
    const seededItem = page
      .getByRole("listitem")
      .filter({ has: page.getByRole("heading", { name: seed.serviceRequest.title }) });
    await expect(seededItem).toBeVisible();
    await expect(seededItem.getByText("Consultée", { exact: true })).toBeVisible();
    await seededItem.getByRole("button", { name: "Accepter" }).click();
    await expect(seededItem.getByText("Acceptée", { exact: true })).toBeVisible();

    await page.goto(`/artisans/${seed.artisan.id}`);
    await expect(
      page.getByText("Vous consultez votre propre fiche publique."),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Voir mes demandes reçues →" }),
    ).toBeVisible();

    await page.goto("/espace/admin/utilisateurs");
    await expect(page).toHaveURL(/\/espace$/);
  });

  test("admin : tableau de bord, pages d'administration et confidentialité", async ({
    page,
  }) => {
    await loginAs(page, seed.admin.email, seed.password);
    await expect(
      page.getByRole("heading", { name: `Bonjour, ${seed.admin.firstName}` }),
    ).toBeVisible();
    await expect(
      page.getByText("Tableau de bord administrateur"),
    ).toBeVisible();
    for (const card of [
      "Comptes clients",
      "Artisans",
      "Boutiques",
      "Annonces",
      "Signalements",
    ]) {
      await expect(page.getByRole("heading", { name: card, level: 2 })).toBeVisible();
    }

    const espaceNav = page.getByRole("navigation", {
      name: "Navigation de l’espace personnel",
    });
    for (const tab of [
      "Utilisateurs",
      "Contenus",
      "Signalements",
      "Campagnes",
      "Journal",
    ]) {
      await expect(espaceNav.getByRole("link", { name: tab, exact: true })).toBeVisible();
    }

    await page.goto("/espace/admin/utilisateurs");
    await expect(
      page.getByRole("heading", { level: 1, name: "Utilisateurs" }),
    ).toBeVisible();
    await expect(page.getByText(seed.client.email)).toBeVisible();
    await expect(page.getByText(seed.emptyClient.email)).toBeVisible();

    await page.goto("/espace/admin/utilisateurs?type=artisans");
    await expect(
      page.getByRole("heading", { level: 1, name: "Utilisateurs" }),
    ).toBeVisible();
    await expect(page.getByText(seed.artisan.email)).toBeVisible();

    await page.goto("/espace/admin/contenus");
    await expect(
      page.getByRole("heading", { level: 1, name: "Contenus" }),
    ).toBeVisible();
    await expect(page.getByText(seed.product.name)).toBeVisible();

    await page.goto("/espace/admin/journal");
    await expect(
      page.getByRole("heading", { level: 1, name: "Journal d’activité" }),
    ).toBeVisible();

    await page.goto("/espace/favoris");
    await expect(page).toHaveURL(/\/espace$/);

    await page.goto(`/produits/${seed.product.id}`);
    await expect(
      page.getByText(
        "Les coordonnées privées sont réservées aux comptes client et artisan.",
      ),
    ).toBeVisible();
    await expect(page.locator("body")).not.toContainText(seed.artisan.phone);
  });
});
