"use client";

import { useRouter } from "next/navigation";
import { useState, type ChangeEvent } from "react";
import {
  EmptyState,
} from "@/components/catalog/CatalogStates";
import { ProductImage } from "@/components/catalog/ProductImage";
import { Button } from "@/components/ui/Button";
import { espaceRequest } from "@/lib/espace-client";
import type { OwnedProduct, ProductImage as ProductImageData } from "@/lib/types";
import { NoticeBox, type Notice } from "./NoticeBox";

const MAX_PHOTOS = 10;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function ProductPhotosManager({
  productId,
  initialImages,
}: {
  productId: string;
  initialImages: ProductImageData[];
}) {
  const router = useRouter();
  const [images, setImages] = useState<ProductImageData[]>(initialImages);
  const [busy, setBusy] = useState<"upload" | "delete" | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (selected.length === 0) {
      return;
    }
    setNotice(null);
    if (images.length + selected.length > MAX_PHOTOS) {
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
    const formData = new FormData();
    for (const file of selected) {
      formData.append("photos", file);
    }
    setBusy("upload");
    const result = await espaceRequest<OwnedProduct>(
      `products/${productId}/photos`,
      { method: "POST", formData },
    );
    setBusy(null);
    if (!result.ok) {
      setNotice({ kind: "error", message: result.message });
      return;
    }
    if (Array.isArray(result.data.images)) {
      setImages(result.data.images);
    }
    setNotice({ kind: "success", message: "Photos ajoutées." });
    router.refresh();
  }

  async function handleDelete(photoId: string) {
    setBusy("delete");
    setNotice(null);
    const result = await espaceRequest<unknown>(
      `products/${productId}/photos/${photoId}`,
      { method: "DELETE" },
    );
    setBusy(null);
    setConfirmDeleteId(null);
    if (!result.ok) {
      setNotice({ kind: "error", message: result.message });
      return;
    }
    setImages((current) => current.filter((image) => image.id !== photoId));
    setNotice({ kind: "success", message: "Photo supprimée." });
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-secondary-body text-neutral-700">
          {images.length}/{MAX_PHOTOS} photo(s)
        </p>
        {images.length < MAX_PHOTOS && (
          <label className="inline-flex cursor-pointer items-center">
            <span className="sr-only">Ajouter des photos</span>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              className="block w-full text-secondary-body text-brand-black file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-lg file:border-0 file:bg-brand-primary file:px-4 file:text-sm file:font-medium file:text-brand-white"
              onChange={handleUpload}
              disabled={busy !== null}
            />
          </label>
        )}
      </div>
      <p className="text-caption text-neutral-600">
        JPEG, PNG ou WebP, 5 Mo maximum par photo, 10 photos maximum. Les
        nouvelles photos s’ajoutent à la suite des photos existantes.
      </p>

      {notice && <NoticeBox notice={notice} />}

      {images.length === 0 ? (
        <EmptyState
          title="Aucune photo"
          description="Ajoutez au moins une photo pour illustrer votre annonce."
        />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((image) => (
            <li
              key={image.id}
              className="space-y-2 rounded-xl border border-neutral-200 p-2"
            >
              <div className="overflow-hidden rounded-lg">
                <ProductImage
                  path={image.url}
                  alt={`Photo de l’annonce ${image.sortOrder + 1}`}
                  className="aspect-square w-full"
                />
              </div>
              {confirmDeleteId === image.id ? (
                <div className="flex items-center justify-between gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    disabled={busy !== null}
                    onClick={() => handleDelete(image.id)}
                  >
                    {busy === "delete" ? "…" : "Confirmer"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={busy !== null}
                    onClick={() => setConfirmDeleteId(null)}
                  >
                    Annuler
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="w-full"
                  disabled={busy !== null}
                  onClick={() => setConfirmDeleteId(image.id)}
                >
                  Supprimer
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
