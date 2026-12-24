import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, type Page } from "@playwright/test";

export interface SeedData {
  password: string;
  client: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    fullName: string;
  };
  artisan: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    fullName: string;
    tradeName: string;
    specialtyName: string;
  };
  emptyClient: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    fullName: string;
  };
  admin: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    fullName: string;
  };
  shop: { id: string; tradeName: string };
  product: { id: string; name: string; price: number };
  serviceRequest: { id: string; title: string };
  tradeId: string;
  categoryId: string;
}

const HERE = path.dirname(fileURLToPath(import.meta.url));

export function readSeed(): SeedData {
  const seedPath = path.join(HERE, "..", ".seed.json");
  return JSON.parse(fs.readFileSync(seedPath, "utf8")) as SeedData;
}

export async function loginAs(
  page: Page,
  email: string,
  password: string,
  nextPath?: string,
): Promise<void> {
  const target = nextPath
    ? `/connexion?next=${encodeURIComponent(nextPath)}`
    : "/connexion";
  await page.goto(target);
  await page.locator("#login-identifier").fill(email);
  await page.locator("#login-password").fill(password);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.waitForURL((url) => url.pathname !== "/connexion", {
    timeout: 15_000,
  });
}

export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const metrics = await page.evaluate(() => ({
    documentWidth: document.documentElement.scrollWidth,
    bodyWidth: document.body.scrollWidth,
    viewportWidth: window.innerWidth,
  }));
  expect(
    metrics.documentWidth,
    `débordement horizontal: document=${metrics.documentWidth}px, body=${metrics.bodyWidth}px, viewport=${metrics.viewportWidth}px`,
  ).toBeLessThanOrEqual(metrics.viewportWidth + 1);
}
