"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  FilterField,
  FIELD_CONTROL_CLASSES,
} from "@/components/catalog/FilterField";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { espaceRequest } from "@/lib/espace-client";
import {
  SELLER_TYPE_LABELS,
  SHOP_VERIFICATION_STATUS_LABELS,
} from "@/lib/labels";
import type { SellerType, ShopPrivate, UserRole } from "@/lib/types";
import { NoticeBox, type Notice } from "./NoticeBox";

const TEXTAREA_CLASSES = `${FIELD_CONTROL_CLASSES} py-2`;

function badgeVariant(status: ShopPrivate["verificationStatus"]) {
  if (status === "VERIFIED") {
    return "verified" as const;
  }
  if (status === "SUSPENDED" || status === "REJECTED") {
    return "outOfStock" as const;
  }
  return "neutral" as const;
}

export function ShopForm({
  initialShop,
  role,
}: {
  initialShop: ShopPrivate | null;
  role: UserRole;
}) {
  const router = useRouter();
  const [shop, setShop] = useState<ShopPrivate | null>(initialShop);
  const [sellerType, setSellerType] = useState<SellerType>(
    initialShop?.sellerType ?? (role === "ARTISAN" ? "ARTISAN" : "BOUTIQUE"),
  );
  const [tradeName, setTradeName] = useState(initialShop?.tradeName ?? "");
  const [description, setDescription] = useState(
    initialShop?.description ?? "",
  );
  const [address, setAddress] = useState(initialShop?.address ?? "");
  const [publicAddress, setPublicAddress] = useState(
    initialShop?.publicAddress ?? "",
  );
  const [city, setCity] = useState(initialShop?.city ?? "");
  const [phone, setPhone] = useState(initialShop?.phone ?? "");
  const [latitude, setLatitude] = useState(
    initialShop?.latitude === null || initialShop?.latitude === undefined
      ? ""
      : String(initialShop.latitude),
  );
  const [longitude, setLongitude] = useState(
    initialShop?.longitude === null || initialShop?.longitude === undefined
      ? ""
      : String(initialShop.longitude),
  );
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setNotice(null);

    const trimmedTradeName = tradeName.trim();
    const trimmedDescription = description.trim();
    const trimmedAddress = address.trim();
    const trimmedPublicAddress = publicAddress.trim();
    const trimmedCity = city.trim();
    const trimmedPhone = phone.trim();

    if (trimmedTradeName.length === 0 || trimmedTradeName.length > 200) {
      setNotice({
        kind: "error",
        message: "Le nom de la boutique est obligatoire (200 caractères max.).",
      });
      return;
    }
    if (trimmedDescription.length > 2000) {
      setNotice({
        kind: "error",
        message: "La description ne doit pas dépasser 2000 caractères.",
      });
      return;
    }
    if (trimmedAddress.length > 255 || trimmedPublicAddress.length > 255) {
      setNotice({
        kind: "error",
        message: "Une adresse ne doit pas dépasser 255 caractères.",
      });
      return;
    }
    if (trimmedCity.length > 100) {
      setNotice({
        kind: "error",
        message: "La ville ne doit pas dépasser 100 caractères.",
      });
      return;
    }
    if (trimmedPhone.length > 20) {
      setNotice({
        kind: "error",
        message: "Le téléphone ne doit pas dépasser 20 caractères.",
      });
      return;
    }

    const trimmedLat = latitude.trim();
    const trimmedLng = longitude.trim();
    if ((trimmedLat.length > 0) !== (trimmedLng.length > 0)) {
      setNotice({
        kind: "error",
        message: "Renseignez la latitude et la longitude ensemble.",
      });
      return;
    }
    let parsedLat: number | null = null;
    let parsedLng: number | null = null;
    if (trimmedLat.length > 0 && trimmedLng.length > 0) {
      parsedLat = Number(trimmedLat);
      parsedLng = Number(trimmedLng);
      if (!Number.isFinite(parsedLat) || parsedLat < -90 || parsedLat > 90) {
        setNotice({
          kind: "error",
          message: "La latitude doit être comprise entre -90 et 90.",
        });
        return;
      }
      if (!Number.isFinite(parsedLng) || parsedLng < -180 || parsedLng > 180) {
        setNotice({
          kind: "error",
          message: "La longitude doit être comprise entre -180 et 180.",
        });
        return;
      }
    }

    setBusy(true);
    const result = await espaceRequest<ShopPrivate>("shops/me", {
      method: "PUT",
      body: {
        sellerType,
        tradeName: trimmedTradeName,
        description: trimmedDescription.length > 0 ? trimmedDescription : null,
        address: trimmedAddress.length > 0 ? trimmedAddress : null,
        publicAddress:
          trimmedPublicAddress.length > 0 ? trimmedPublicAddress : null,
        city: trimmedCity.length > 0 ? trimmedCity : null,
        phone: trimmedPhone.length > 0 ? trimmedPhone : null,
        latitude: parsedLat,
        longitude: parsedLng,
      },
    });
    setBusy(false);
    if (!result.ok) {
      setNotice({ kind: "error", message: result.message });
      return;
    }
    const saved = result.data;
    setShop(saved);
    setSellerType(saved.sellerType);
    setTradeName(saved.tradeName);
    setDescription(saved.description ?? "");
    setAddress(saved.address ?? "");
    setPublicAddress(saved.publicAddress ?? "");
    setCity(saved.city ?? "");
    setPhone(saved.phone ?? "");
    setLatitude(saved.latitude === null ? "" : String(saved.latitude));
    setLongitude(saved.longitude === null ? "" : String(saved.longitude));
    setNotice({
      kind: "success",
      message: initialShop
        ? "Profil boutique mis à jour."
        : "Profil boutique créé. Il est en attente de vérification.",
    });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {shop && (
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant={badgeVariant(shop.verificationStatus)}>
            {SHOP_VERIFICATION_STATUS_LABELS[shop.verificationStatus]}
          </Badge>
          {shop.verificationStatus !== "SUSPENDED" && (
            <Link
              href={`/boutiques/${shop.id}`}
              className="text-sm font-medium text-brand-primary underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              Voir la page publique de la boutique
            </Link>
          )}
        </div>
      )}

      {shop?.verificationStatus === "SUSPENDED" && (
        <NoticeBox
          notice={{
            kind: "error",
            message:
              "Votre boutique est suspendue : elle n’est pas visible publiquement et ne peut pas publier d’annonces ni de campagnes.",
          }}
        />
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <FilterField id="shop-seller-type" label="Type de vendeur">
            <select
              id="shop-seller-type"
              className={FIELD_CONTROL_CLASSES}
              value={sellerType}
              onChange={(event) =>
                setSellerType(event.target.value as SellerType)
              }
            >
              <option value="ARTISAN">{SELLER_TYPE_LABELS.ARTISAN}</option>
              <option value="BOUTIQUE">{SELLER_TYPE_LABELS.BOUTIQUE}</option>
            </select>
          </FilterField>
          <FilterField id="shop-trade-name" label="Nom de la boutique">
            <input
              id="shop-trade-name"
              className={FIELD_CONTROL_CLASSES}
              maxLength={200}
              value={tradeName}
              onChange={(event) => setTradeName(event.target.value)}
              required
            />
          </FilterField>
          <FilterField
            id="shop-description"
            label="Description"
            className="sm:col-span-2"
          >
            <textarea
              id="shop-description"
              rows={4}
              maxLength={2000}
              className={TEXTAREA_CLASSES}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </FilterField>
          <FilterField
            id="shop-address"
            label="Adresse complète (privée, non affichée publiquement)"
          >
            <input
              id="shop-address"
              className={FIELD_CONTROL_CLASSES}
              maxLength={255}
              value={address}
              onChange={(event) => setAddress(event.target.value)}
            />
          </FilterField>
          <FilterField
            id="shop-public-address"
            label="Adresse publique (affichée sur la boutique)"
          >
            <input
              id="shop-public-address"
              className={FIELD_CONTROL_CLASSES}
              maxLength={255}
              value={publicAddress}
              onChange={(event) => setPublicAddress(event.target.value)}
            />
          </FilterField>
          <FilterField id="shop-city" label="Ville">
            <input
              id="shop-city"
              className={FIELD_CONTROL_CLASSES}
              maxLength={100}
              value={city}
              onChange={(event) => setCity(event.target.value)}
            />
          </FilterField>
          <FilterField id="shop-phone" label="Téléphone de la boutique">
            <input
              id="shop-phone"
              type="tel"
              className={FIELD_CONTROL_CLASSES}
              maxLength={20}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
          </FilterField>
          <FilterField id="shop-latitude" label="Latitude (facultative)">
            <input
              id="shop-latitude"
              type="number"
              step="any"
              min={-90}
              max={90}
              className={FIELD_CONTROL_CLASSES}
              value={latitude}
              onChange={(event) => setLatitude(event.target.value)}
            />
          </FilterField>
          <FilterField id="shop-longitude" label="Longitude (facultative)">
            <input
              id="shop-longitude"
              type="number"
              step="any"
              min={-180}
              max={180}
              className={FIELD_CONTROL_CLASSES}
              value={longitude}
              onChange={(event) => setLongitude(event.target.value)}
            />
          </FilterField>
        </div>

        {notice && <NoticeBox notice={notice} />}

        <Button type="submit" disabled={busy}>
          {busy
            ? "Enregistrement…"
            : shop
              ? "Enregistrer les modifications"
              : "Créer ma boutique"}
        </Button>
      </form>
    </div>
  );
}
