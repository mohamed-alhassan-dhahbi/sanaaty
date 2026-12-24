import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const API = (process.env.E2E_API_URL ?? "http://127.0.0.1:18081").replace(/\/$/, "");
const MAILPIT = (process.env.E2E_MAILPIT_URL ?? "http://127.0.0.1:18080").replace(/\/$/, "");
const PG_CONTAINER = process.env.E2E_PG_CONTAINER ?? "sanaaty-e2e-db";
const PG_USER = process.env.E2E_PG_USER ?? "sanaaty";
const PG_DB = process.env.E2E_PG_DB ?? "sanaaty_e2e";
const SEED_FILE = path.join(HERE, "..", ".seed.json");

const PASSWORD = "SanaatyTest123!";

const accounts = {
  client: {
    firstName: "Client",
    lastName: "E2E",
    email: "client.e2e@sanaaty.test",
    phone: "+21620000101",
  },
  artisan: {
    firstName: "Artisan",
    lastName: "E2E",
    email: "artisan.e2e@sanaaty.test",
    phone: "+21620000102",
    description: "Électricien de test E2E",
    experience: 8,
  },
  emptyClient: {
    firstName: "Vide",
    lastName: "E2E",
    email: "empty.e2e@sanaaty.test",
    phone: "+21620000103",
  },
  admin: {
    firstName: "Admin",
    lastName: "E2E",
    email: "admin.e2e@sanaaty.test",
    phone: "+21620000104",
  },
};

async function api(pathname, { method = "GET", token, body, formData } = {}) {
  const headers = { Accept: "application/json" };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  let payload;
  if (formData) {
    payload = formData;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  const response = await fetch(`${API}${pathname}`, {
    method,
    headers,
    body: payload,
  });
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!response.ok) {
    throw new Error(`${method} ${pathname} -> ${response.status}: ${text}`);
  }
  return data;
}

async function waitForOtp(email) {
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${MAILPIT}/api/v1/messages?limit=100`);
      if (response.ok) {
        const payload = await response.json();
        const messages = payload.messages ?? payload.Messages ?? [];
        for (const message of messages) {
          const recipients = JSON.stringify(message.To ?? message.to ?? "");
          if (!recipients.toLowerCase().includes(email.toLowerCase())) {
            continue;
          }
          const id = message.ID ?? message.id;
          const detailResponse = await fetch(`${MAILPIT}/api/v1/message/${id}`);
          if (!detailResponse.ok) {
            continue;
          }
          const detail = await detailResponse.json();
          const rawText = detail.Text ?? detail.text ?? "";
          const rawHtml = detail.HTML ?? detail.html ?? "";
          const haystack = rawText.length > 0 ? rawText : rawHtml.replace(/<[^>]+>/g, " ");
          const match = haystack.match(/(?<!\d)(\d{8})(?!\d)/);
          if (match) {
            return match[1];
          }
        }
      }
    } catch {
      // Mailpit may still be starting; retry until the deadline.
    }
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  throw new Error(`Code OTP introuvable dans Mailpit pour ${email}`);
}

async function registerAndVerify(accountType, payload) {
  const pathName =
    accountType === "CUSTOMER" ? "/api/auth/register/customer" : "/api/auth/register/artisan";
  await api(pathName, { method: "POST", body: payload });
  const code = await waitForOtp(payload.email);
  await api("/api/auth/email/verify", {
    method: "POST",
    body: { accountType, email: payload.email, code },
  });
}

async function login(identifier, password = PASSWORD) {
  return api("/api/auth/login", {
    method: "POST",
    body: { identifier, password },
  });
}

function dockerPsql(sql) {
  const result = spawnSync(
    "docker",
    [
      "exec",
      "-i",
      PG_CONTAINER,
      "psql",
      "-U",
      PG_USER,
      "-d",
      PG_DB,
      "-v",
      "ON_ERROR_STOP=1",
      "-tA",
    ],
    { input: sql, encoding: "utf8" },
  );
  if (result.status !== 0) {
    throw new Error(`psql failed (${result.status}): ${result.stderr || result.stdout}`);
  }
  return (result.stdout || "").trim();
}

async function main() {
  const healthDeadline = Date.now() + 15_000;
  while (Date.now() < healthDeadline) {
    try {
      const response = await fetch(`${API}/api/trades`);
      if (response.ok) {
        break;
      }
    } catch {
      // backend still booting
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }

  await registerAndVerify("CUSTOMER", { ...accounts.client, password: PASSWORD });
  await registerAndVerify("ARTISAN", { ...accounts.artisan, password: PASSWORD });
  await registerAndVerify("CUSTOMER", { ...accounts.emptyClient, password: PASSWORD });

  const clientLogin = await login(accounts.client.email);
  const artisanLogin = await login(accounts.artisan.email);
  const emptyClientLogin = await login(accounts.emptyClient.email);

  const passwordHash = dockerPsql(
    `SELECT password_hash FROM customers WHERE email = '${accounts.client.email}';`,
  )
    .split(/\r?\n/)
    .find((line) => line.startsWith("$2"));
  if (!passwordHash) {
    throw new Error("Hash BCrypt du client introuvable en base");
  }
  const escapedHash = passwordHash.replace(/'/g, "''");
  dockerPsql(
    `INSERT INTO admins (first_name, last_name, email, password_hash, phone, status, email_verified)
     VALUES ('${accounts.admin.firstName}', '${accounts.admin.lastName}', '${accounts.admin.email}', '${escapedHash}', '${accounts.admin.phone}', 'ACTIVE', TRUE)
     ON CONFLICT (email) DO UPDATE
       SET password_hash = EXCLUDED.password_hash,
           email_verified = TRUE,
           status = 'ACTIVE';
     SELECT id FROM admins WHERE email = '${accounts.admin.email}';`,
  );
  const adminId = dockerPsql(
    `SELECT id FROM admins WHERE email = '${accounts.admin.email}';`,
  )
    .split(/\r?\n/)
    .find((line) => /^[0-9a-f-]{36}$/i.test(line));
  if (!adminId) {
    throw new Error("Admin E2E introuvable après insertion SQL");
  }
  const adminLogin = await login(accounts.admin.email);

  const trade = await api("/api/admin/trades", {
    method: "POST",
    token: adminLogin.accessToken,
    body: { name: "Électricité E2E", description: "Métier de test E2E" },
  });
  const specialty = await api(`/api/admin/trades/${trade.id}/specialties`, {
    method: "POST",
    token: adminLogin.accessToken,
    body: { name: "Dépannage électrique E2E" },
  });
  const category = await api("/api/admin/product-categories", {
    method: "POST",
    token: adminLogin.accessToken,
    body: { name: "Outillage E2E", parentId: null },
  });

  await api("/api/artisans/me/profile", {
    method: "PUT",
    token: artisanLogin.accessToken,
    body: {
      tradeId: trade.id,
      specialtyIds: [specialty.id],
      services: [
        {
          name: "Dépannage électrique E2E",
          description: "Diagnostic et réparation électrique",
        },
      ],
      serviceAreas: [{ city: "Tunis", area: "Centre E2E" }],
      openingHours: [
        { dayOfWeek: "MONDAY", opensAt: "08:00", closesAt: "17:00" },
        { dayOfWeek: "TUESDAY", opensAt: "08:00", closesAt: "17:00" },
      ],
      latitude: 36.8065,
      longitude: 10.1815,
    },
  });
  await api(`/api/admin/artisans/${artisanLogin.id}/verification-status`, {
    method: "PATCH",
    token: adminLogin.accessToken,
    body: { verificationStatus: "APPROVED" },
  });

  const shop = await api("/api/shops/me", {
    method: "PUT",
    token: artisanLogin.accessToken,
    body: {
      sellerType: "ARTISAN",
      tradeName: "Boutique E2E",
      description: "Boutique de test E2E",
      address: "12 rue privée E2E",
      publicAddress: "12 avenue publique E2E",
      city: "Tunis",
      phone: accounts.artisan.phone,
      latitude: 36.8065,
      longitude: 10.1815,
    },
  });
  await api(`/api/admin/shops/${shop.id}/verification-status`, {
    method: "PATCH",
    token: adminLogin.accessToken,
    body: { verificationStatus: "VERIFIED" },
  });

  const formData = new FormData();
  formData.append(
    "product",
    new Blob(
      [
        JSON.stringify({
          name: "Perceuse E2E",
          description: "Perceuse professionnelle pour tests E2E",
          categoryId: category.id,
          price: 250,
          condition: "OCCASION",
          availability: "IN_STOCK",
          brand: "Bosch E2E",
        }),
      ],
      { type: "application/json" },
    ),
  );
  const product = await api("/api/products", {
    method: "POST",
    token: artisanLogin.accessToken,
    formData,
  });

  await api("/api/favorites", {
    method: "POST",
    token: clientLogin.accessToken,
    body: { targetType: "PRODUCT", targetId: product.id },
  });

  const serviceRequest = await api("/api/service-requests", {
    method: "POST",
    token: clientLogin.accessToken,
    body: {
      artisanId: artisanLogin.id,
      title: "Installation E2E",
      description: "Installer un tableau électrique pour test E2E",
      locationCity: "Tunis",
      locationArea: "Centre E2E",
    },
  });

  const seed = {
    password: PASSWORD,
    client: {
      ...accounts.client,
      id: clientLogin.id,
      fullName: `${accounts.client.firstName} ${accounts.client.lastName}`,
    },
    artisan: {
      ...accounts.artisan,
      id: artisanLogin.id,
      fullName: `${accounts.artisan.firstName} ${accounts.artisan.lastName}`,
      tradeName: trade.name,
      specialtyName: specialty.name,
    },
    emptyClient: {
      ...accounts.emptyClient,
      id: emptyClientLogin.id,
      fullName: `${accounts.emptyClient.firstName} ${accounts.emptyClient.lastName}`,
    },
    admin: {
      ...accounts.admin,
      id: adminId,
      fullName: `${accounts.admin.firstName} ${accounts.admin.lastName}`,
    },
    shop: { id: shop.id, tradeName: shop.tradeName },
    product: { id: product.id, name: product.name, price: product.price },
    serviceRequest: { id: serviceRequest.id, title: serviceRequest.title },
    tradeId: trade.id,
    categoryId: category.id,
  };

  fs.writeFileSync(SEED_FILE, JSON.stringify(seed, null, 2), "utf8");
  console.log(`Seed E2E prêt (${SEED_FILE})`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
