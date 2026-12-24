"use client";

import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  FilterField,
  FIELD_CONTROL_CLASSES,
} from "@/components/catalog/FilterField";
import { Button } from "@/components/ui/Button";
import type { CategoryOption } from "@/lib/categories";
import { espaceRequest } from "@/lib/espace-client";
import { AVAILABILITY_LABELS, CONDITION_LABELS } from "@/lib/labels";
import type {
  OwnedProduct,
  ProductAvailabilityStatus,
  ProductCondition,
} from "@/lib/types";
import { NoticeBox, type Notice } from "./NoticeBox";

const TEXTAREA_CLASSES = `${FIELD_CONTROL_CLASSES} py-2`;
const MAX_PHOTOS = 10;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const PRICE_PATTERN = /^\d{1,10}(\.\d{1,2})?$/;

interface ProductFormProps {
  mode: "create" | "edit";
  productId?: string;
  initialProduct?: OwnedProduct;
  categories: CategoryOption[];
}

export function ProductForm({
  mode,
  productId,
  initialProduct,
  categories,
}: ProductFormProps) {
  const router = useRouter();
  const [name, setName] = useState(initialProduct?.name ?? "");
  const [description, setDescription] = useState(
    initialProduct?.description ?? "",
  );
  const [categoryId, setCategoryId] = useState(
    initialProduct?.categoryId ?? "",
  );
  const [price, setPrice] = useState(
    initialProduct ? String(initialProduct.price) : "",
  );
  const [condition, setCondition] = useState<ProductCondition>(
    initialProduct?.condition ?? "NEUF",
  );
  const [availability, setAvailability] = useState<ProductAvailabilityStatus>(
    initialProduct?.availabilityStatus ?? "IN_STOCK",
  );
  const [brand, setBrand] = useState(initialProduct?.brand ?? "");
  const [photos, setPhotos] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  function handlePhotoSelection(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (selected.length === 0) {
      return;
    }
    setNotice(null);
    const combined = [...photos, ...selected];
    if (combined.length > MAX_PHOTOS) {
      setNotice({
        kind: "error",
        message: `Une annonce peut contenir au maximum ${MAX_PHOTOS} photos.`,
      });
      return;
    }
    for (const file of selected) {
      if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
        setNotice({
          kind: "error",
          message: "Seules les photos JPEG, PNG et WebP sont acceptées.",
        });
        return;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        setNotice({
          kind: "error",
          message: "Chaque photo ne doit pas dépasser 5 Mo.",
        });
        return;
      }
      if (file.size === 0) {
        setNotice({
          kind: "error",
          message: "Une photo ne peut pas être vide.",
        });
        return;
      }
    }
    setPhotos(combined);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setNotice(null);

    const trimmedName = name.trim();
    const trimmedDescription = description.trim();
    const trimmedBrand = brand.trim();
    const normalizedPrice = price.trim().replace(",", ".");

    if (trimmedName.length === 0 || trimmedName.length > 200) {
      setNotice({
        kind: "error",
        message: "Le nom de l’annonce est obligatoire (200 caractères max.).",
      });
      return;
    }
    if (trimmedDescription.length > 5000) {
      setNotice({
        kind: "error",
        message: "La description ne doit pas dépasser 5000 caractères.",
      });
      return;
    }
    if (!categoryId) {
      setNotice({ kind: "error", message: "Sélectionnez une catégorie." });
      return;
    }
    if (!PRICE_PATTERN.test(normalizedPrice)) {
      setNotice({
        kind: "error",
        message:
          "Saisissez un prix valide, positif, avec au maximum 2 décimales.",
      });
      return;
    }
    if (trimmedBrand.length > 100) {
      setNotice({
        kind: "error",
        message: "La marque ne doit pas dépasser 100 caractères.",
      });
      return;
    }
    if (mode === "create" && photos.length === 0) {
      setNotice({
        kind: "error",
        message: "Sélectionnez au moins une photo.",
      });
      return;
    }

    const payload = {
      name: trimmedName,
      description: trimmedDescription.length > 0 ? trimmedDescription : null,
      categoryId,
      price: normalizedPrice,
      condition,
      availability,
      brand: trimmedBrand.length > 0 ? trimmedBrand : null,
    };

    setBusy(true);
    if (mode === "create") {
      const formData = new FormData();
      formData.append(
        "product",
        new Blob([JSON.stringify(payload)], { type: "application/json" }),
        "product.json",
      );
      for (const file of photos) {
        formData.append("photos", file);
      }
      const result = await espaceRequest<OwnedProduct>("products", {
        method: "POST",
        formData,
      });
      setBusy(false);
      if (!result.ok) {
        setNotice({ kind: "error", message: result.message });
        return;
      }
      router.push(`/espace/annonces/${result.data.id}`);
      router.refresh();
      return;
    }

    const result = await espaceRequest<OwnedProduct>(
      `products/${productId}`,
      {
        method: "PUT",
        body: payload,
      },
    );
    setBusy(false);
    if (!result.ok) {
      setNotice({ kind: "error", message: result.message });
      return;
    }
    setNotice({ kind: "success", message: "Annonce mise à jour." });
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <FilterField id="product-name" label="Nom de l’annonce">
          <input
            id="product-name"
            className={FIELD_CONTROL_CLASSES}
            maxLength={200}
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />
        </FilterField>
        <FilterField id="product-category" label="Catégorie">
          <select
            id="product-category"
            className={FIELD_CONTROL_CLASSES}
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            required
          >
            <option value="">Sélectionnez une catégorie</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
          </select>
        </FilterField>
        <FilterField id="product-price" label="Prix (DT)">
          <input
            id="product-price"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            className={FIELD_CONTROL_CLASSES}
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            required
          />
        </FilterField>
        <FilterField id="product-brand" label="Marque (facultatif)">
          <input
            id="product-brand"
            className={FIELD_CONTROL_CLASSES}
            maxLength={100}
            value={brand}
            onChange={(event) => setBrand(event.target.value)}
          />
        </FilterField>
        <FilterField id="product-condition" label="État">
          <select
            id="product-condition"
            className={FIELD_CONTROL_CLASSES}
            value={condition}
            onChange={(event) =>
              setCondition(event.target.value as ProductCondition)
            }
          >
            <option value="NEUF">{CONDITION_LABELS.NEUF}</option>
            <option value="OCCASION">{CONDITION_LABELS.OCCASION}</option>
          </select>
        </FilterField>
        <FilterField id="product-availability" label="Disponibilité">
          <select
            id="product-availability"
            className={FIELD_CONTROL_CLASSES}
            value={availability}
            onChange={(event) =>
              setAvailability(
                event.target.value as ProductAvailabilityStatus,
              )
            }
          >
            <option value="IN_STOCK">{AVAILABILITY_LABELS.IN_STOCK}</option>
            <option value="LOW_STOCK">{AVAILABILITY_LABELS.LOW_STOCK}</option>
            <option value="ON_ORDER">{AVAILABILITY_LABELS.ON_ORDER}</option>
            <option value="OUT_OF_STOCK">
              {AVAILABILITY_LABELS.OUT_OF_STOCK}
            </option>
          </select>
        </FilterField>
        <FilterField
          id="product-description"
          label="Description"
          className="sm:col-span-2"
        >
          <textarea
            id="product-description"
            rows={5}
            maxLength={5000}
            className={TEXTAREA_CLASSES}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </FilterField>
      </div>

      {mode === "create" && (
        <div className="space-y-3 rounded-xl border border-neutral-200 p-4">
          <div className="space-y-1">
            <p className="text-secondary-body font-medium text-brand-black">
              Photos ({photos.length}/{MAX_PHOTOS})
            </p>
            <p className="text-caption text-neutral-600">
              JPEG, PNG ou WebP, 5 Mo maximum par photo, 10 photos maximum.
            </p>
          </div>
          <input
            id="product-photos"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="block w-full text-secondary-body text-brand-black file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-lg file:border-0 file:bg-brand-primary file:px-4 file:text-sm file:font-medium file:text-brand-white"
            onChange={handlePhotoSelection}
            disabled={photos.length >= MAX_PHOTOS}
          />
          {photos.length > 0 && (
            <ul className="space-y-2">
              {photos.map((file, index) => (
                <li
                  key={`${file.name}-${index}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-neutral-50 px-3 py-2 text-caption text-neutral-800"
                >
                  <span className="break-all">
                    {file.name} ({Math.max(1, Math.round(file.size / 1024))} Ko)
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setPhotos((current) =>
                        current.filter((_, i) => i !== index),
                      )
                    }
                  >
                    Retirer
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {notice && <NoticeBox notice={notice} />}

      <Button type="submit" disabled={busy}>
        {busy
          ? "Enregistrement…"
          : mode === "create"
            ? "Publier l’annonce"
            : "Enregistrer les modifications"}
      </Button>
    </form>
  );
}
