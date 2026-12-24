import { spawnSync } from "node:child_process";
import zlib from "node:zlib";

const PG_CONTAINER = process.env.PG_CONTAINER ?? "sanaaty-db";
const PG_USER = process.env.PG_USER ?? "sanaaty_user";
const PG_DB = process.env.PG_DB ?? "sanaaty_db";
const BACKEND_URL = (process.env.BACKEND_URL ?? `http://localhost:${process.env.BACKEND_PORT ?? 8082}`).replace(/\/$/, "");

const PASSWORD = "Sanaaty2026!";
const PASSWORD_HASH = "$2a$10$SwfSqAq2UkqLGdChl9CK4Oawy7UQ3vu.TkMGpBuvPtEpyC.ZWq3IC";

const MS_DAY = 24 * 60 * 60 * 1000;
const NOW = Date.now();

function ts(daysAgo, hour = 10, minute = 0) {
  const date = new Date(NOW - daysAgo * MS_DAY);
  date.setUTCHours(hour, minute, 0, 0);
  if (daysAgo >= 0 && date.getTime() > NOW - 3600_000) {
    return new Date(NOW - 3600_000).toISOString();
  }
  return date.toISOString();
}

function futureTs(daysFromNow, hour = 10) {
  const date = new Date(NOW + daysFromNow * MS_DAY);
  date.setUTCHours(hour, 0, 0, 0);
  return date.toISOString();
}

function dateOnly(daysAgo) {
  return ts(daysAgo).slice(0, 10);
}

const uid = (group, n) =>
  `${String(group).padStart(2, "0")}000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

function sqlValue(value) {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "number") return String(value);
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  return `'${String(value).replace(/'/g, "''")}'`;
}

function bulkInsert(table, columns, rows) {
  if (rows.length === 0) return "";
  const values = rows
    .map((row) => `  (${columns.map((column) => sqlValue(row[column])).join(", ")})`)
    .join(",\n");
  return `INSERT INTO ${table} (${columns.join(", ")}) VALUES\n${values}\nON CONFLICT DO NOTHING;`;
}

function psql(sql) {
  const result = spawnSync(
    "docker",
    ["exec", "-i", PG_CONTAINER, "psql", "-U", PG_USER, "-d", PG_DB, "-v", "ON_ERROR_STOP=1", "-tA"],
    { input: sql, encoding: "utf8" },
  );
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`psql a échoué (${result.status}) :\n${result.stderr || result.stdout}`);
  }
  return (result.stdout || "").trim();
}

// --- Référentiel métiers / spécialités -------------------------------------

const tradeDefs = [
  {
    name: "Électricité",
    description: "Installation, dépannage et mise aux normes électriques.",
    specialties: ["Dépannage électrique", "Installation et tableaux", "Domotique"],
  },
  {
    name: "Plomberie",
    description: "Installation sanitaire, recherche de fuite et entretien.",
    specialties: ["Recherche de fuite", "Installation sanitaire", "Chauffage"],
  },
  {
    name: "Menuiserie",
    description: "Travail du bois, portes, fenêtres et mobilier sur mesure.",
    specialties: ["Portes et fenêtres", "Mobilier sur mesure", "Parquet"],
  },
  {
    name: "Peinture",
    description: "Peinture intérieure et extérieure, revêtements muraux.",
    specialties: ["Peinture intérieure", "Façades", "Revêtements muraux"],
  },
  {
    name: "Climatisation",
    description: "Installation, entretien et dépannage de climatiseurs.",
    specialties: ["Installation split", "Entretien climatisation", "Froid industriel"],
  },
  {
    name: "Mécanique auto",
    description: "Entretien, diagnostic et réparation de véhicules.",
    specialties: ["Diagnostic moteur", "Vidange et révision", "Carrosserie"],
  },
];

const trades = [];
const specialties = [];
const tradeSpecialtyIds = new Map();
let specialtyCounter = 1;

tradeDefs.forEach((def, index) => {
  const tradeId = uid(4, index + 1);
  trades.push({
    id: tradeId,
    name: def.name,
    description: def.description,
    is_active: true,
    created_at: ts(180 - index * 3, 9, 0),
  });
  const ids = [];
  def.specialties.forEach((name) => {
    const specialtyId = uid(5, specialtyCounter++);
    ids.push(specialtyId);
    specialties.push({
      id: specialtyId,
      trade_id: tradeId,
      name,
      is_active: true,
    });
  });
  tradeSpecialtyIds.set(tradeId, ids);
});

// --- Catégories produits ---------------------------------------------------

const cat = {
  outillage: uid(7, 1),
  electroportatif: uid(7, 2),
  outillageMain: uid(7, 3),
  maison: uid(7, 4),
  grosElectro: uid(7, 5),
  petitElectro: uid(7, 6),
  meubles: uid(7, 7),
  salons: uid(7, 8),
  chambres: uid(7, 9),
  materiaux: uid(7, 10),
  plomberie: uid(7, 11),
  electricite: uid(7, 12),
  mode: uid(7, 13),
  homme: uid(7, 14),
  femme: uid(7, 15),
  menuiserie: uid(7, 16),
  climatisation: uid(7, 17),
  revetements: uid(7, 18),
};

const categories = [
  { id: cat.outillage, parent_id: null, name: "Outillage", is_active: true },
  { id: cat.electroportatif, parent_id: cat.outillage, name: "Électroportatif", is_active: true },
  { id: cat.outillageMain, parent_id: cat.outillage, name: "Outillage à main", is_active: true },
  { id: cat.maison, parent_id: null, name: "Maison & Électroménager", is_active: true },
  { id: cat.grosElectro, parent_id: cat.maison, name: "Gros électroménager", is_active: true },
  { id: cat.petitElectro, parent_id: cat.maison, name: "Petit électroménager", is_active: true },
  { id: cat.climatisation, parent_id: cat.maison, name: "Climatisation", is_active: true },
  { id: cat.meubles, parent_id: null, name: "Meubles & Décoration", is_active: true },
  { id: cat.salons, parent_id: cat.meubles, name: "Salons", is_active: true },
  { id: cat.chambres, parent_id: cat.meubles, name: "Chambres", is_active: true },
  { id: cat.materiaux, parent_id: null, name: "Matériaux de construction", is_active: true },
  { id: cat.plomberie, parent_id: cat.materiaux, name: "Plomberie", is_active: true },
  { id: cat.electricite, parent_id: cat.materiaux, name: "Électricité", is_active: true },
  { id: cat.menuiserie, parent_id: cat.materiaux, name: "Menuiserie", is_active: true },
  { id: cat.revetements, parent_id: cat.materiaux, name: "Revêtements", is_active: true },
  { id: cat.mode, parent_id: null, name: "Mode & Textile", is_active: true },
  { id: cat.homme, parent_id: cat.mode, name: "Vêtements homme", is_active: true },
  { id: cat.femme, parent_id: cat.mode, name: "Vêtements femme", is_active: true },
];

// --- Comptes ---------------------------------------------------------------

const customerDefs = [
  { first: "Ahmed", last: "Ben Salah", email: "client1@sanaaty.demo", phone: "+21698100001", status: "ACTIVE", days: 178 },
  { first: "Fatma", last: "Trabelsi", email: "client2@sanaaty.demo", phone: "+21698100002", status: "ACTIVE", days: 160 },
  { first: "Mohamed", last: "Gharbi", email: "client3@sanaaty.demo", phone: "+21698100003", status: "ACTIVE", days: 140 },
  { first: "Leïla", last: "Bouazizi", email: "client4@sanaaty.demo", phone: "+21698100004", status: "ACTIVE", days: 115 },
  { first: "Youssef", last: "Mansouri", email: "client5@sanaaty.demo", phone: "+21698100005", status: "ACTIVE", days: 95 },
  { first: "Inès", last: "Jebali", email: "client6@sanaaty.demo", phone: "+21698100006", status: "ACTIVE", days: 70 },
  { first: "Karim", last: "Haddad", email: "client7@sanaaty.demo", phone: "+21698100007", status: "ACTIVE", days: 45 },
  { first: "Sonia", last: "Mejri", email: "client8@sanaaty.demo", phone: "+21698100008", status: "SUSPENDED", days: 24 },
];

const customers = customerDefs.map((def, index) => ({
  id: uid(1, index + 1),
  first_name: def.first,
  last_name: def.last,
  email: def.email,
  password_hash: PASSWORD_HASH,
  phone: def.phone,
  status: def.status,
  email_verified: true,
  created_at: ts(def.days, 9, 20 + index),
  updated_at: ts(Math.max(def.days - 10, 1), 14, 0),
  last_login: ts(Math.max(def.days - 6, 1), 18, 0),
}));

const admin = {
  id: uid(3, 1),
  first_name: "Nadia",
  last_name: "Ben Youssef",
  email: "admin@sanaaty.demo",
  password_hash: PASSWORD_HASH,
  phone: "+21698300001",
  status: "ACTIVE",
  email_verified: true,
  created_at: ts(179, 9, 0),
  updated_at: ts(20, 9, 0),
  last_login: ts(1, 8, 30),
};

const artisanDefs = [
  {
    first: "Sami", last: "Khelifi", email: "artisan1@sanaaty.demo", phone: "+21698200001",
    trade: 1, specialties: [0, 1], city: "Tunis", area: "Centre-ville", lat: 36.8065, lng: 10.1815,
    verified: "APPROVED", days: 176, experience: 12,
    description: "Électricien agréé, dépannage et installations neuves.",
  },
  {
    first: "Nizar", last: "Ben Amor", email: "artisan2@sanaaty.demo", phone: "+21698200002",
    trade: 2, specialties: [0, 1], city: "Sousse", area: "Corniche", lat: 35.8256, lng: 10.6084,
    verified: "APPROVED", days: 158, experience: 9,
    description: "Plombier chauffagiste, intervention rapide à Sousse.",
  },
  {
    first: "Rania", last: "Dridi", email: "artisan3@sanaaty.demo", phone: "+21698200003",
    trade: 3, specialties: [1, 2], city: "Sfax", area: "Centre", lat: 34.7406, lng: 10.7603,
    verified: "APPROVED", days: 140, experience: 15,
    description: "Atelier de menuiserie sur mesure, bois massif.",
  },
  {
    first: "Hatem", last: "Saidi", email: "artisan4@sanaaty.demo", phone: "+21698200004",
    trade: 4, specialties: [0, 1], city: "Ariana", area: "Ennasr", lat: 36.8625, lng: 10.1956,
    verified: "APPROVED", days: 122, experience: 7,
    description: "Peintre en bâtiment, finitions intérieures et façades.",
  },
  {
    first: "Olfa", last: "Chaabane", email: "artisan5@sanaaty.demo", phone: "+21698200005",
    trade: 5, specialties: [0, 1], city: "Nabeul", area: "Centre", lat: 36.4513, lng: 10.7357,
    verified: "APPROVED", days: 104, experience: 10,
    description: "Technicienne froid et climatisation, agréée SAV.",
  },
  {
    first: "Mehdi", last: "Ayari", email: "artisan6@sanaaty.demo", phone: "+21698200006",
    trade: 6, specialties: [0, 1], city: "Bizerte", area: "Ville", lat: 37.2746, lng: 9.8739,
    verified: "APPROVED", days: 84, experience: 6,
    description: "Mécanicien auto, diagnostic électronique toutes marques.",
  },
  {
    first: "Wassim", last: "Tlili", email: "artisan7@sanaaty.demo", phone: "+21698200007",
    trade: 1, specialties: [0], city: "Kairouan", area: "Médina", lat: 35.6781, lng: 10.0963,
    verified: "APPROVED", days: 42, experience: 18,
    description: "Électricien bâtiment, interventions rapides dans le centre.",
  },
  {
    first: "Amel", last: "Sassi", email: "artisan8@sanaaty.demo", phone: "+21698200008",
    trade: 4, specialties: [1, 2], city: "La Marsa", area: "Corniche", lat: 36.8782, lng: 10.3247,
    verified: "PENDING", days: 14, experience: 4,
    description: "Peintre décoratrice, façades et revêtements muraux.",
  },
];

const serviceTemplates = {
  1: [
    ["Dépannage électrique 24/7", "Recherche de panne, remplacement de disjoncteur et remise en service."],
    ["Installation tableau électrique", "Mise aux normes, tableau divisionnaire et protection différentielle."],
  ],
  2: [
    ["Recherche de fuite", "Détection sans casse et réparation de fuite d'eau."],
    ["Installation sanitaire", "Pose de sanitaires, mitigeurs et raccordements."],
  ],
  3: [
    ["Mobilier sur mesure", "Conception et fabrication de meubles en bois massif."],
    ["Pose de parquet", "Pose et rénovation de parquet, portes et fenêtres."],
  ],
  4: [
    ["Peinture intérieure", "Préparation des supports et peinture des pièces."],
    ["Rafraîchissement façade", "Nettoyage, traitement et mise en peinture de façade."],
  ],
  5: [
    ["Installation split", "Installation complète de climatiseurs split et multi-split."],
    ["Entretien climatisation", "Nettoyage, recharge de gaz et vérification annuelle."],
  ],
  6: [
    ["Diagnostic moteur", "Lecture des codes défaut et diagnostic électronique."],
    ["Vidange et révision", "Vidange, filtres et points de contrôle complets."],
  ],
};

const artisans = [];
const artisanSpecialties = [];
const artisanServices = [];
const artisanServiceAreas = [];
const artisanOpeningHours = [];
const hoursByDay = [
  ["MONDAY", "08:00", "17:30"],
  ["TUESDAY", "08:00", "17:30"],
  ["WEDNESDAY", "08:00", "17:30"],
  ["THURSDAY", "08:00", "17:30"],
  ["FRIDAY", "08:00", "17:30"],
  ["SATURDAY", "09:00", "13:00"],
];
let serviceIdCounter = 1;
let areaIdCounter = 1;
let hoursIdCounter = 1;

artisanDefs.forEach((def, index) => {
  const tradeId = trades[def.trade - 1].id;
  const artisanId = uid(2, index + 1);
  artisans.push({
    id: artisanId,
    first_name: def.first,
    last_name: def.last,
    email: def.email,
    password_hash: PASSWORD_HASH,
    phone: def.phone,
    status: "ACTIVE",
    email_verified: true,
    verified: def.verified,
    description: def.description,
    experience: def.experience,
    trade_id: tradeId,
    latitude: def.lat,
    longitude: def.lng,
    created_at: ts(def.days, 10, 10 + index),
    updated_at: ts(Math.max(def.days - 8, 1), 15, 0),
    last_login: ts(Math.max(def.days - 4, 1), 17, 0),
  });

  const specialtyIds = tradeSpecialtyIds.get(tradeId);
  def.specialties.forEach((specialtyIndex) => {
    artisanSpecialties.push({
      artisan_id: artisanId,
      specialty_id: specialtyIds[specialtyIndex],
    });
  });

  serviceTemplates[def.trade].forEach(([name, description]) => {
    artisanServices.push({
      id: uid(16, serviceIdCounter++),
      artisan_id: artisanId,
      name,
      description,
    });
  });

  artisanServiceAreas.push({
    id: uid(17, areaIdCounter++),
    artisan_id: artisanId,
    city: def.city,
    area: def.area,
  });
  if (index % 2 === 0) {
    artisanServiceAreas.push({
      id: uid(17, areaIdCounter++),
      artisan_id: artisanId,
      city: def.city,
      area: "Périphérie",
    });
  }

  hoursByDay.forEach(([day, opensAt, closesAt]) => {
    artisanOpeningHours.push({
      id: uid(18, hoursIdCounter++),
      artisan_id: artisanId,
      day_of_week: day,
      opens_at: opensAt,
      closes_at: closesAt,
    });
  });
});

// --- Boutiques -------------------------------------------------------------

const shopDefs = [
  {
    ownerType: "ARTISAN", ownerIndex: 1, sellerType: "ARTISAN", tradeName: "ÉlecPro Tunis",
    description: "Matériel et outillage électrique professionnel.",
    address: "14 rue Ali Bach Hamba, Tunis", publicAddress: "14 avenue Habib Bourguiba, Tunis",
    city: "Tunis", phone: "+21698200001", verification: "VERIFIED", lat: 36.8065, lng: 10.1815, days: 170,
  },
  {
    ownerType: "ARTISAN", ownerIndex: 3, sellerType: "ARTISAN", tradeName: "Menuiserie Dridi",
    description: "Créations bois massif et mobilier sur mesure.",
    address: "8 rue de la République, Sfax", publicAddress: "8 avenue Farhat Hached, Sfax",
    city: "Sfax", phone: "+21698200003", verification: "VERIFIED", lat: 34.7406, lng: 10.7603, days: 128,
  },
  {
    ownerType: "CUSTOMER", ownerIndex: 1, sellerType: "BOUTIQUE", tradeName: "Maison & Confort",
    description: "Meubles, décoration et linge de maison.",
    address: "22 rue de Marseille, Tunis", publicAddress: "22 avenue de Paris, Tunis",
    city: "Tunis", phone: "+21698100001", verification: "VERIFIED", lat: 36.8003, lng: 10.1702, days: 112,
  },
  {
    ownerType: "CUSTOMER", ownerIndex: 2, sellerType: "BOUTIQUE", tradeName: "Sousse Électro",
    description: "Électroménager neuf et reconditionné.",
    address: "5 rue d'Alger, Sousse", publicAddress: "5 avenue Habib Bourguiba, Sousse",
    city: "Sousse", phone: "+21698100002", verification: "VERIFIED", lat: 35.828, lng: 10.635, days: 90,
  },
  {
    ownerType: "CUSTOMER", ownerIndex: 3, sellerType: "BOUTIQUE", tradeName: "Sfax Matériaux",
    description: "Plomberie, électricité et revêtements.",
    address: "31 route de Gabès, Sfax", publicAddress: "31 avenue de l'Aéroport, Sfax",
    city: "Sfax", phone: "+21698100003", verification: "PENDING", lat: 34.745, lng: 10.755, days: 58,
  },
  {
    ownerType: "ARTISAN", ownerIndex: 5, sellerType: "ARTISAN", tradeName: "Clim Nabeul",
    description: "Climatisation résidentielle et petits équipements.",
    address: "9 rue des Orangers, Nabeul", publicAddress: "9 avenue de la Plage, Nabeul",
    city: "Nabeul", phone: "+21698200005", verification: "VERIFIED", lat: 36.4513, lng: 10.7357, days: 28,
  },
];

const shops = shopDefs.map((def, index) => ({
  id: uid(6, index + 1),
  owner_customer_id: def.ownerType === "CUSTOMER" ? customers[def.ownerIndex - 1].id : null,
  owner_artisan_id: def.ownerType === "ARTISAN" ? artisans[def.ownerIndex - 1].id : null,
  seller_type: def.sellerType,
  trade_name: def.tradeName,
  description: def.description,
  address: def.address,
  public_address: def.publicAddress,
  city: def.city,
  phone: def.phone,
  is_verified: def.verification === "VERIFIED",
  verification_status: def.verification,
  latitude: def.lat,
  longitude: def.lng,
  created_at: ts(def.days, 11, 0),
}));

const shopOwner = (shopIndex) => {
  const def = shopDefs[shopIndex - 1];
  if (def.ownerType === "CUSTOMER") {
    const customer = customers[def.ownerIndex - 1];
    return { type: "CUSTOMER", id: customer.id, email: customer.email };
  }
  const artisan = artisans[def.ownerIndex - 1];
  return { type: "ARTISAN", id: artisan.id, email: artisan.email };
};

// --- Produits --------------------------------------------------------------

const productDefs = [
  {
    shop: 1, category: cat.electroportatif, name: "Perceuse-visseuse sans fil 18V", brand: "Bosch",
    description: "Perceuse-visseuse professionnelle 18V, 2 batteries et chargeur rapide.",
    price: 289, condition: "NEUF", publication: "ACTIVE", availability: "IN_STOCK", moderation: "NORMAL",
    sponsored: false, days: 168,
  },
  {
    shop: 1, category: cat.outillageMain, name: "Kit outillage électricien 120 pièces", brand: "Stanley",
    description: "Coffret complet : tournevis isolés, pinces, testeur et accessoires.",
    price: 450, condition: "NEUF", publication: "ACTIVE", availability: "LOW_STOCK", moderation: "NORMAL",
    sponsored: false, days: 156,
  },
  {
    shop: 1, category: cat.electroportatif, name: "Scie circulaire plongeante", brand: "Makita",
    description: "Scie circulaire 1400 W avec guide parallèle et lame carbure.",
    price: 520, condition: "NEUF", publication: "ACTIVE", availability: "IN_STOCK", moderation: "NORMAL",
    sponsored: false, days: 144,
  },
  {
    shop: 2, category: cat.salons, name: "Table à manger en chêne massif", brand: "Artisan Dridi",
    description: "Table 6 places en chêne massif, finition huilée, fabrication artisanale.",
    price: 890, condition: "NEUF", publication: "ACTIVE", availability: "ON_ORDER", moderation: "NORMAL",
    sponsored: false, days: 132,
  },
  {
    shop: 2, category: cat.menuiserie, name: "Porte d'entrée en bois vitrée", brand: "Artisan Dridi",
    description: "Porte d'entrée bois exotique avec vitrage sécurit et poignée inox.",
    price: 1250, condition: "NEUF", publication: "PAUSED", availability: "IN_STOCK", moderation: "NORMAL",
    sponsored: false, days: 150,
  },
  {
    shop: 3, category: cat.salons, name: "Fauteuil de salon beige", brand: "Maison & Confort",
    description: "Fauteuil rembourré tissu beige, structure bois, très bon état.",
    price: 650, condition: "OCCASION", publication: "ACTIVE", availability: "IN_STOCK", moderation: "NORMAL",
    sponsored: false, days: 120,
  },
  {
    shop: 3, category: cat.salons, name: "Canapé 3 places tissu gris", brand: "Maison & Confort",
    description: "Canapé 3 places convertible, tissu gris chiné, livraison possible.",
    price: 1450, condition: "NEUF", publication: "ACTIVE", availability: "OUT_OF_STOCK", moderation: "NORMAL",
    sponsored: false, days: 108,
  },
  {
    shop: 4, category: cat.grosElectro, name: "Réfrigérateur combiné 400L", brand: "Samsung",
    description: "Réfrigérateur combiné no frost, classe A++, garantie 2 ans.",
    price: 2190, condition: "NEUF", publication: "ACTIVE", availability: "IN_STOCK", moderation: "NORMAL",
    sponsored: true, days: 98,
  },
  {
    shop: 4, category: cat.climatisation, name: "Climatiseur split 12000 BTU", brand: "Condor",
    description: "Split inverter 12000 BTU, installation en option.",
    price: 1890, condition: "NEUF", publication: "ACTIVE", availability: "LOW_STOCK", moderation: "NORMAL",
    sponsored: false, days: 88,
  },
  {
    shop: 4, category: cat.grosElectro, name: "Machine à laver 8 kg", brand: "LG",
    description: "Lave-linge frontal 8 kg, moteur inverter, vendu.",
    price: 1590, condition: "NEUF", publication: "SOLD", availability: "IN_STOCK", moderation: "NORMAL",
    sponsored: false, days: 150,
  },
  {
    shop: 5, category: cat.plomberie, name: "Mitigeur lavabo chromé", brand: "Grohe",
    description: "Mitigeur monobloc chromé avec cartouche céramique.",
    price: 149, condition: "NEUF", publication: "ACTIVE", availability: "IN_STOCK", moderation: "NORMAL",
    sponsored: false, days: 76,
  },
  {
    shop: 5, category: cat.revetements, name: "Carrelage grès cérame 60x60", brand: "Sfax Matériaux",
    description: "Grès cérame rectifié 60x60 cm, aspect marbre, prix au m².",
    price: 38.5, condition: "NEUF", publication: "ACTIVE", availability: "IN_STOCK", moderation: "NORMAL",
    sponsored: false, days: 64,
  },
  {
    shop: 5, category: cat.electricite, name: "Câble électrique 3x2.5mm 100m", brand: "Nexans",
    description: "Couronne de câble rigide 3G2.5 mm² pour installations domestiques.",
    price: 210, condition: "NEUF", publication: "ACTIVE", availability: "OUT_OF_STOCK", moderation: "NORMAL",
    sponsored: false, days: 52,
  },
  {
    shop: 6, category: cat.climatisation, name: "Climatiseur mobile 9000 BTU", brand: "Klarstein",
    description: "Climatiseur mobile sans installation, télécommande incluse.",
    price: 1290, condition: "NEUF", publication: "ACTIVE", availability: "IN_STOCK", moderation: "NORMAL",
    sponsored: false, days: 40,
  },
  {
    shop: 6, category: cat.climatisation, name: "Kit d'entretien climatisation", brand: "Clim Nabeul",
    description: "Kit complet de nettoyage et désinfection pour splits.",
    price: 89, condition: "NEUF", publication: "ACTIVE", availability: "LOW_STOCK", moderation: "NORMAL",
    sponsored: false, days: 30,
  },
  {
    shop: 3, category: cat.femme, name: "Robe traditionnelle brodée", brand: "Maison & Confort",
    description: "Robe traditionnelle brodée main, taille M, portée une fois.",
    price: 320, condition: "OCCASION", publication: "ACTIVE", availability: "IN_STOCK", moderation: "NORMAL",
    sponsored: false, days: 92,
  },
  {
    shop: 3, category: cat.homme, name: "Veste en cuir vintage", brand: "Maison & Confort",
    description: "Veste en cuir véritable, taille L, annonce masquée suite à signalement.",
    price: 280, condition: "OCCASION", publication: "HIDDEN", availability: "IN_STOCK", moderation: "REPORTED",
    sponsored: false, days: 84,
  },
  {
    shop: 4, category: cat.petitElectro, name: "Blender 1.5L", brand: "Moulinex",
    description: "Blender 1000 W, bol en verre 1.5L, 4 vitesses.",
    price: 189, condition: "NEUF", publication: "ACTIVE", availability: "LOW_STOCK", moderation: "NORMAL",
    sponsored: false, days: 35,
  },
  {
    shop: 1, category: cat.electroportatif, name: "Perceuse à percussion 850W", brand: "Makita",
    description: "Perceuse filaire 850 W avec mandrin métal et poignée auxiliaire.",
    price: 410, condition: "NEUF", publication: "PAUSED", availability: "IN_STOCK", moderation: "NORMAL",
    sponsored: false, days: 22,
  },
  {
    shop: 5, category: cat.outillageMain, name: "Lampe de chantier LED 50W", brand: "Sfax Matériaux",
    description: "Projecteur chantier LED 50 W sur trépied, classe IP65.",
    price: 75, condition: "NEUF", publication: "ACTIVE", availability: "IN_STOCK", moderation: "UNDER_REVIEW",
    sponsored: false, days: 8,
  },
];

const products = productDefs.map((def, index) => {
  const owner = shopOwner(def.shop);
  return {
    id: uid(8, index + 1),
    seller_customer_id: owner.type === "CUSTOMER" ? owner.id : null,
    seller_artisan_id: owner.type === "ARTISAN" ? owner.id : null,
    shop_id: shops[def.shop - 1].id,
    category_id: def.category,
    name: def.name,
    description: def.description,
    price_dt: def.price,
    condition: def.condition,
    publication_status: def.publication,
    availability_status: def.availability,
    moderation_status: def.moderation,
    is_sponsored: def.sponsored,
    brand: def.brand,
    created_at: ts(def.days, 12, 15 + (index % 30)),
  };
});

// --- Demandes de service ---------------------------------------------------

const requestDefs = [
  { customer: 1, artisan: 1, title: "Remplacement tableau électrique", description: "Tableau vétuste à remplacer par un tableau aux normes avec différentiels.", status: "CLOSED", days: 172, city: "Tunis", area: "Centre-ville" },
  { customer: 3, artisan: 3, title: "Fabrication de placard sur mesure", description: "Placard 3 portes pour chambre principale en bois clair.", status: "CLOSED", days: 165, city: "Sfax", area: "Centre" },
  { customer: 2, artisan: 2, title: "Réparation fuite cuisine", description: "Fuite sous l'évier avec trace d'humidité sur le mur.", status: "REFUSED", days: 150, city: "Sousse", area: "Corniche" },
  { customer: 1, artisan: 4, title: "Peinture chambre à coucher", description: "Repeindre une chambre de 14 m² en blanc mat, murs et plafond.", status: "ACCEPTED", days: 138, city: "Ariana", area: "Ennasr" },
  { customer: 4, artisan: 5, title: "Installation climatiseur salon", description: "Fourniture et pose d'un split 12000 BTU dans le salon.", status: "CLOSED", days: 126, city: "Nabeul", area: "Centre" },
  { customer: 2, artisan: 6, title: "Vidange et révision complète", description: "Vidange, filtres, plaquettes et contrôle général avant voyage.", status: "ACCEPTED", days: 112, city: "Bizerte", area: "Ville" },
  { customer: 5, artisan: 1, title: "Ajout prises cuisine", description: "Ajouter deux prises murales au-dessus du plan de travail.", status: "CANCELLED", days: 98, city: "Tunis", area: "Centre-ville" },
  { customer: 4, artisan: 3, title: "Pose parquet chambre", description: "Pose de 18 m² de parquet flottant chêne naturel.", status: "ACCEPTED", days: 84, city: "Nabeul", area: "Centre" },
  { customer: 6, artisan: 2, title: "Installation chauffe-eau", description: "Remplacement d'un chauffe-eau 100L par un modèle 150L.", status: "CLOSED", days: 72, city: "Bizerte", area: "Ville" },
  { customer: 7, artisan: 7, title: "Mise aux normes appartement", description: "Vérifier et mettre aux normes l'installation électrique d'un F3.", status: "REFUSED", days: 60, city: "Kairouan", area: "Médina" },
  { customer: 3, artisan: 8, title: "Peinture façade maison", description: "Rafraîchissement de la façade sur rue, environ 80 m².", status: "ACCEPTED", days: 48, city: "Sfax", area: "Centre" },
  { customer: 5, artisan: 5, title: "Entretien annuel climatisation", description: "Nettoyage et vérification de deux splits installés en 2024.", status: "CONSULTED", days: 36, city: "Tunis", area: "Centre-ville" },
  { customer: 6, artisan: 4, title: "Rénovation couloir", description: "Enduit de rebouchage et peinture d'un couloir de 9 m².", status: "CONSULTED", days: 24, city: "Bizerte", area: "Ville" },
  { customer: 1, artisan: 1, title: "Dépannage disjoncteur", description: "Le disjoncteur général saute dès la mise en marche du four.", status: "NEW", days: 14, city: "Tunis", area: "Centre-ville" },
  { customer: 7, artisan: 6, title: "Diagnostic voyant moteur", description: "Voyant moteur allumé par intermittence sur une Clio 4.", status: "NEW", days: 7, city: "Kairouan", area: "Médina" },
  { customer: 2, artisan: 3, title: "Réparation porte de placard", description: "Réglage des charnières et remplacement d'une joue abîmée.", status: "NEW", days: 2, city: "Sousse", area: "Corniche" },
];

const serviceRequests = requestDefs.map((def, index) => ({
  id: uid(9, index + 1),
  customer_id: customers[def.customer - 1].id,
  artisan_id: artisans[def.artisan - 1].id,
  title: def.title,
  description: def.description,
  status: def.status,
  location_city: def.city,
  location_area: def.area,
  location_directions: index % 3 === 0 ? "Sonner à l'interphone au nom du client." : null,
  preferred_start_date: dateOnly(def.days + 2),
  preferred_end_date: dateOnly(Math.max(def.days - 1, 0)),
  created_at: ts(def.days, 13, 5 + (index % 40)),
}));

// --- Favoris ---------------------------------------------------------------

const favoriteDefs = [
  { customer: 1, product: 1, days: 150 },
  { customer: 1, artisan: 2, days: 140 },
  { customer: 1, product: 8, days: 95 },
  { customer: 1, product: 16, days: 40 },
  { customer: 2, shop: 1, days: 130 },
  { customer: 2, product: 9, days: 80 },
  { customer: 2, artisan: 5, days: 60 },
  { customer: 2, product: 12, days: 30 },
  { customer: 3, artisan: 3, days: 120 },
  { customer: 3, product: 4, days: 70 },
  { customer: 3, shop: 6, days: 20 },
  { customer: 4, artisan: 1, days: 100 },
  { customer: 4, product: 14, days: 35 },
  { customer: 4, product: 11, days: 10 },
  { customer: 5, shop: 4, days: 55 },
  { customer: 5, product: 8, days: 18 },
  { customer: 6, artisan: 6, days: 45 },
  { customer: 6, product: 6, days: 12 },
  { artisanOwner: 1, product: 14, days: 25 },
  { artisanOwner: 1, shop: 3, days: 30 },
  { artisanOwner: 3, product: 6, days: 15 },
];

const favorites = favoriteDefs.map((def, index) => ({
  id: uid(10, index + 1),
  customer_id: def.customer ? customers[def.customer - 1].id : null,
  artisan_owner_id: def.artisanOwner ? artisans[def.artisanOwner - 1].id : null,
  product_id: def.product ? products[def.product - 1].id : null,
  shop_id: def.shop ? shops[def.shop - 1].id : null,
  artisan_id: def.artisan ? artisans[def.artisan - 1].id : null,
  created_at: ts(def.days, 16, index % 50),
}));

// --- Signalements ----------------------------------------------------------

const reportDefs = [
  {
    reporterType: "CUSTOMER", reporter: 1, targetType: "PRODUCT", target: 17, reason: "FAKE_PROFILE_OR_LISTING",
    details: "Photos non conformes et description trompeuse.", status: "IN_REVIEW",
    adminNote: "Vérification des photos en cours.", days: 80, updatedDays: 78,
  },
  {
    reporterType: "CUSTOMER", reporter: 2, targetType: "PRODUCT", target: 20, reason: "SCAM_OR_FRAUD",
    details: "Le vendeur demande un paiement hors plateforme.", status: "OPEN",
    adminNote: null, days: 10, updatedDays: null,
  },
  {
    reporterType: "CUSTOMER", reporter: 3, targetType: "SHOP", target: 5, reason: "WRONG_INFORMATION",
    details: "Adresse publique inexacte.", status: "RESOLVED",
    adminNote: "Informations corrigées par le vendeur.", days: 55, updatedDays: 50,
  },
  {
    reporterType: "CUSTOMER", reporter: 4, targetType: "ARTISAN", target: 8, reason: "FAKE_PROFILE_OR_LISTING",
    details: null, status: "REJECTED",
    adminNote: "Profil vérifié, signalement non fondé.", days: 20, updatedDays: 18,
  },
  {
    reporterType: "CUSTOMER", reporter: 5, targetType: "PRODUCT", target: 9, reason: "OTHER",
    details: "Prix affiché différent de celui indiqué en magasin.", status: "RESOLVED",
    adminNote: "Vendeur averti, annonce mise à jour.", days: 40, updatedDays: 38,
  },
  {
    reporterType: "CUSTOMER", reporter: 6, targetType: "SHOP", target: 4, reason: "SPAM",
    details: "Messages promotionnels répétitifs.", status: "OPEN",
    adminNote: null, days: 5, updatedDays: null,
  },
  {
    reporterType: "ARTISAN", reporter: 2, targetType: "PRODUCT", target: 17, reason: "SPAM",
    details: null, status: "REJECTED",
    adminNote: "Doublon d'un signalement déjà traité.", days: 70, updatedDays: 68,
  },
];

const targetIdFor = (type, index) => {
  if (type === "PRODUCT") return products[index - 1].id;
  if (type === "SHOP") return shops[index - 1].id;
  return artisans[index - 1].id;
};

const reports = reportDefs.map((def, index) => ({
  id: uid(11, index + 1),
  reporter_customer_id: def.reporterType === "CUSTOMER" ? customers[def.reporter - 1].id : null,
  reporter_artisan_id: def.reporterType === "ARTISAN" ? artisans[def.reporter - 1].id : null,
  target_type: def.targetType,
  target_id: targetIdFor(def.targetType, def.target),
  reason: def.reason,
  details: def.details,
  status: def.status,
  admin_note: def.adminNote,
  handled_by_admin_id: def.adminNote ? admin.id : null,
  created_at: ts(def.days, 11, 30 + index),
  updated_at: def.updatedDays ? ts(def.updatedDays, 15, 10) : null,
}));

// --- Campagnes sponsorisées ------------------------------------------------

const campaignDefs = [
  {
    shop: 4, targetType: "PRODUCT", product: 8, title: "Réfrigérateur Samsung à la une",
    budget: 150, status: "ACTIVE", startsDays: 35, endsDays: -20, createdDays: 36, updatedDays: 34,
  },
  {
    shop: 3, targetType: "SHOP", product: null, title: "Maison & Confort en vedette",
    budget: 80, status: "ACTIVE", startsDays: 25, endsDays: -25, createdDays: 27, updatedDays: 24,
  },
  {
    shop: 1, targetType: "PRODUCT", product: 1, title: "Perceuse Bosch 18V",
    budget: 100, status: "PENDING_APPROVAL", startsDays: -5, endsDays: -35, createdDays: 3, updatedDays: 2,
  },
  {
    shop: 2, targetType: "PRODUCT", product: 5, title: "Portes vitrées artisanales",
    budget: 0, status: "DRAFT", startsDays: -10, endsDays: -40, createdDays: 4, updatedDays: null,
  },
  {
    shop: 6, targetType: "PRODUCT", product: 14, title: "Climatiseur mobile Nabeul",
    budget: 60, status: "ENDED", startsDays: 150, endsDays: 60, createdDays: 155, updatedDays: 60,
  },
  {
    shop: 5, targetType: "PRODUCT", product: 11, title: "Mitigeurs Grohe",
    budget: 50, status: "SUSPENDED", startsDays: 45, endsDays: -20, createdDays: 47, updatedDays: 40,
  },
];

const toCampaignTs = (value, hour = 9) =>
  value < 0 ? futureTs(-value, hour) : ts(value, hour, 0);

const campaigns = campaignDefs.map((def, index) => ({
  id: uid(12, index + 1),
  shop_id: shops[def.shop - 1].id,
  target_type: def.targetType,
  product_id: def.product ? products[def.product - 1].id : null,
  title: def.title,
  budget_dt: def.budget,
  starts_at: toCampaignTs(def.startsDays, 8),
  ends_at: toCampaignTs(def.endsDays, 20),
  status: def.status,
  created_at: ts(def.createdDays, 9, 0),
  updated_at: def.updatedDays ? ts(def.updatedDays, 11, 0) : null,
}));

const events = [];
let eventCounter = 1;

function addEvents(campaign, startDaysAgo, endDaysAgo, impressions, clicks) {
  const total = impressions + clicks;
  const clickEvery = Math.max(2, Math.round(total / clicks));
  for (let i = 0; i < total; i += 1) {
    const ratio = total === 1 ? 0 : i / (total - 1);
    const day = Math.round(startDaysAgo - ratio * (startDaysAgo - endDaysAgo));
    const isClick = clicks > 0 && i % clickEvery === clickEvery - 1;
    events.push({
      id: uid(13, eventCounter++),
      campaign_id: campaign.id,
      event_type: isClick ? "CLICK" : "IMPRESSION",
      created_at: ts(day, 9 + (i % 10), (i * 7) % 60),
    });
  }
}

addEvents(campaigns[0], 33, 1, 46, 9);
addEvents(campaigns[1], 24, 1, 30, 6);
addEvents(campaigns[2], 140, 62, 44, 8);
addEvents(campaigns[5], 44, 41, 14, 2);

// --- Journal admin ---------------------------------------------------------

const auditLogDefs = [
  { action: "PRODUCT_HIDDEN", targetType: "PRODUCT", target: 17, note: "Annonce masquée en attente de vérification.", days: 79 },
  { action: "REPORT_IN_REVIEW", targetType: "REPORT", report: 1, note: "Prise en charge du signalement.", days: 78 },
  { action: "REPORT_REJECTED", targetType: "REPORT", report: 7, note: "Doublon d'un signalement déjà traité.", days: 68 },
  { action: "REPORT_RESOLVED", targetType: "REPORT", report: 3, note: "Informations corrigées par le vendeur.", days: 50 },
  { action: "REPORT_RESOLVED", targetType: "REPORT", report: 5, note: "Vendeur averti, annonce mise à jour.", days: 38 },
  { action: "ARTISAN_HIDDEN", targetType: "ARTISAN", target: 8, note: "Suspension provisoire pour contrôle de profil.", days: 19 },
  { action: "REPORT_REJECTED", targetType: "REPORT", report: 4, note: "Profil vérifié, signalement non fondé.", days: 18 },
  { action: "ARTISAN_RESTORED", targetType: "ARTISAN", target: 8, note: "Contrôle terminé, profil restauré.", days: 17 },
  { action: "PRODUCT_HIDDEN", targetType: "PRODUCT", target: 20, note: "Alerte fraude en cours, annonce retenue en modération.", days: 6 },
];

const auditLogs = auditLogDefs.map((def, index) => ({
  id: uid(14, index + 1),
  admin_id: admin.id,
  action: def.action,
  target_type: def.targetType,
  target_id: def.targetType === "REPORT" ? reports[def.report - 1].id : targetIdFor(def.targetType, def.target),
  note: def.note,
  created_at: ts(def.days, 16, 20 + index),
}));

// --- SQL -------------------------------------------------------------------

const sql = [
  "BEGIN;",
  bulkInsert("trades", ["id", "name", "description", "is_active", "created_at"], trades),
  bulkInsert("specialties", ["id", "trade_id", "name", "is_active"], specialties),
  bulkInsert("product_categories", ["id", "parent_id", "name", "is_active"], categories),
  bulkInsert(
    "customers",
    ["id", "first_name", "last_name", "email", "password_hash", "phone", "status", "email_verified", "created_at", "updated_at", "last_login"],
    customers,
  ),
  bulkInsert(
    "admins",
    ["id", "first_name", "last_name", "email", "password_hash", "phone", "status", "email_verified", "created_at", "updated_at", "last_login"],
    [admin],
  ),
  bulkInsert(
    "artisans",
    ["id", "first_name", "last_name", "email", "password_hash", "phone", "status", "email_verified", "verified", "description", "experience", "trade_id", "latitude", "longitude", "created_at", "updated_at", "last_login"],
    artisans,
  ),
  bulkInsert("artisan_specialties", ["artisan_id", "specialty_id"], artisanSpecialties),
  bulkInsert("artisan_services", ["id", "artisan_id", "name", "description"], artisanServices),
  bulkInsert("artisan_service_areas", ["id", "artisan_id", "city", "area"], artisanServiceAreas),
  bulkInsert("artisan_opening_hours", ["id", "artisan_id", "day_of_week", "opens_at", "closes_at"], artisanOpeningHours),
  bulkInsert(
    "shops",
    ["id", "owner_customer_id", "owner_artisan_id", "seller_type", "trade_name", "description", "address", "public_address", "city", "phone", "is_verified", "verification_status", "latitude", "longitude", "created_at"],
    shops,
  ),
  bulkInsert(
    "products",
    ["id", "seller_customer_id", "seller_artisan_id", "shop_id", "category_id", "name", "description", "price_dt", "condition", "publication_status", "availability_status", "moderation_status", "is_sponsored", "brand", "created_at"],
    products,
  ),
  bulkInsert(
    "service_requests",
    ["id", "customer_id", "artisan_id", "title", "description", "status", "location_city", "location_area", "location_directions", "preferred_start_date", "preferred_end_date", "created_at"],
    serviceRequests,
  ),
  bulkInsert(
    "favorites",
    ["id", "customer_id", "artisan_owner_id", "product_id", "shop_id", "artisan_id", "created_at"],
    favorites,
  ),
  bulkInsert(
    "reports",
    ["id", "reporter_customer_id", "reporter_artisan_id", "target_type", "target_id", "reason", "details", "status", "admin_note", "handled_by_admin_id", "created_at", "updated_at"],
    reports,
  ),
  bulkInsert(
    "ad_campaigns",
    ["id", "shop_id", "target_type", "product_id", "title", "budget_dt", "starts_at", "ends_at", "status", "created_at", "updated_at"],
    campaigns,
  ),
  bulkInsert("ad_campaign_events", ["id", "campaign_id", "event_type", "created_at"], events),
  bulkInsert(
    "admin_audit_logs",
    ["id", "admin_id", "action", "target_type", "target_id", "note", "created_at"],
    auditLogs,
  ),
  "COMMIT;",
].join("\n");

// --- Photos de démo (PNG générés + upload via l'API) -----------------------

const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buffer) {
  let c = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    c = crcTable[(c ^ buffer[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuffer = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function makePng(seed, variant = 0) {
  const width = 640;
  const height = 420;
  const hue = (seed * 47 + variant * 90) % 360;
  const raw = Buffer.alloc((width * 3 + 1) * height);
  let offset = 0;
  for (let y = 0; y < height; y += 1) {
    raw[offset++] = 0;
    for (let x = 0; x < width; x += 1) {
      const gradient = (x / width) * 0.55 + (y / height) * 0.45;
      const band = ((x + variant * 60) % 160 < 80) ^ (y % 140 < 70) ? 18 : -12;
      const h = (hue + gradient * 40 + band) / 360;
      const s = 0.52;
      const l = 0.42 + gradient * 0.22;
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      const channel = (t) => {
        let value = t;
        if (value < 0) value += 1;
        if (value > 1) value -= 1;
        if (value < 1 / 6) return p + (q - p) * 6 * value;
        if (value < 1 / 2) return q;
        if (value < 2 / 3) return p + (q - p) * (2 / 3 - value) * 6;
        return p;
      };
      raw[offset++] = Math.round(channel(h + 1 / 3) * 255);
      raw[offset++] = Math.round(channel(h) * 255);
      raw[offset++] = Math.round(channel(h - 1 / 3) * 255);
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", header),
    pngChunk("IDAT", zlib.deflateSync(raw, { level: 6 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

async function waitForBackend() {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${BACKEND_URL}/api/trades`);
      if (response.ok) return;
    } catch {
      // backend encore en cours de démarrage
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`Backend injoignable sur ${BACKEND_URL}`);
}

async function login(identifier) {
  const response = await fetch(`${BACKEND_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ identifier, password: PASSWORD }),
  });
  if (!response.ok) {
    throw new Error(`Connexion impossible pour ${identifier} (${response.status}) : ${await response.text()}`);
  }
  const payload = await response.json();
  return payload.accessToken;
}

async function uploadProductPhotos() {
  await waitForBackend();
  const tokenByEmail = new Map();
  let uploaded = 0;

  for (let index = 0; index < products.length; index += 1) {
    const product = products[index];
    const desiredPhotos = index % 4 === 0 ? 2 : 1;
    const existing = Number(psql(`SELECT count(*) FROM product_images WHERE product_id = '${product.id}';`));
    if (existing >= desiredPhotos) continue;

    const owner = shopOwner(productDefs[index].shop);
    if (!tokenByEmail.has(owner.email)) {
      tokenByEmail.set(owner.email, await login(owner.email));
    }
    const token = tokenByEmail.get(owner.email);

    for (let variant = existing; variant < desiredPhotos; variant += 1) {
      const form = new FormData();
      form.append(
        "photos",
        new Blob([makePng(index + 1, variant)], { type: "image/png" }),
        `demo-${index + 1}-${variant + 1}.png`,
      );
      const response = await fetch(`${BACKEND_URL}/api/products/${product.id}/photos`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      if (!response.ok) {
        throw new Error(`Upload photo produit ${index + 1} échoué (${response.status}) : ${await response.text()}`);
      }
      uploaded += 1;
    }
  }
  return uploaded;
}

async function main() {
  psql(sql);
  const uploaded = await uploadProductPhotos();

  console.log("Seed démo inséré (données réparties sur les 6 derniers mois).");
  console.log(`Photos ajoutées : ${uploaded}`);
  console.log("");
  console.log("Comptes de démonstration (mot de passe : " + PASSWORD + ")");
  console.log("  Admin    : admin@sanaaty.demo");
  console.log("  Clients  : client1@sanaaty.demo ... client8@sanaaty.demo");
  console.log("  Artisans : artisan1@sanaaty.demo ... artisan8@sanaaty.demo");
  console.log(`  Frontend : http://localhost:3000`);
  console.log(`  Backend  : ${BACKEND_URL}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
