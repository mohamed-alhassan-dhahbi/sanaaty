"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  FilterField,
  FIELD_CONTROL_CLASSES,
} from "@/components/catalog/FilterField";
import { Button } from "@/components/ui/Button";
import { espaceRequest } from "@/lib/espace-client";
import { CAMPAIGN_TARGET_LABELS } from "@/lib/labels";
import type {
  Campaign,
  CampaignTargetType,
  OwnedProduct,
} from "@/lib/types";
import { NoticeBox, type Notice } from "./NoticeBox";

const BUDGET_PATTERN = /^\d{1,10}(\.\d{1,2})?$/;

export function CampaignForm({ products }: { products: OwnedProduct[] }) {
  const router = useRouter();
  const [targetType, setTargetType] = useState<CampaignTargetType>(
    products.length > 0 ? "PRODUCT" : "SHOP",
  );
  const [productId, setProductId] = useState("");
  const [title, setTitle] = useState("");
  const [budgetDt, setBudgetDt] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setNotice(null);

    const trimmedTitle = title.trim();
    const normalizedBudget = budgetDt.trim().replace(",", ".");

    if (trimmedTitle.length === 0 || trimmedTitle.length > 150) {
      setNotice({
        kind: "error",
        message: "Le titre de la campagne est obligatoire (150 caractères max.).",
      });
      return;
    }
    if (!BUDGET_PATTERN.test(normalizedBudget)) {
      setNotice({
        kind: "error",
        message:
          "Saisissez un budget valide, positif, avec au maximum 2 décimales.",
      });
      return;
    }
    if (!startsAt || !endsAt) {
      setNotice({
        kind: "error",
        message: "Indiquez la date de début et la date de fin de la campagne.",
      });
      return;
    }
    const startDate = new Date(startsAt);
    const endDate = new Date(endsAt);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      setNotice({
        kind: "error",
        message: "Les dates saisies sont invalides.",
      });
      return;
    }
    if (endDate.getTime() <= startDate.getTime()) {
      setNotice({
        kind: "error",
        message: "La date de fin doit être postérieure à la date de début.",
      });
      return;
    }
    if (targetType === "PRODUCT" && !productId) {
      setNotice({
        kind: "error",
        message: "Sélectionnez un produit pour une campagne produit.",
      });
      return;
    }

    const body: Record<string, unknown> = {
      targetType,
      title: trimmedTitle,
      budgetDt: normalizedBudget,
      startsAt: startDate.toISOString(),
      endsAt: endDate.toISOString(),
    };
    if (targetType === "PRODUCT") {
      body.productId = productId;
    }

    setBusy(true);
    const result = await espaceRequest<Campaign>("campaigns", {
      method: "POST",
      body,
    });
    setBusy(false);
    if (!result.ok) {
      setNotice({ kind: "error", message: result.message });
      return;
    }
    setTitle("");
    setBudgetDt("");
    setStartsAt("");
    setEndsAt("");
    setProductId("");
    setNotice({
      kind: "success",
      message:
        "Campagne créée en brouillon. Soumettez-la pour validation afin qu’elle puisse être diffusée.",
    });
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <FilterField id="campaign-target" label="Cible de la campagne">
          <select
            id="campaign-target"
            className={FIELD_CONTROL_CLASSES}
            value={targetType}
            onChange={(event) => {
              setTargetType(event.target.value as CampaignTargetType);
              setProductId("");
            }}
          >
            <option value="PRODUCT">{CAMPAIGN_TARGET_LABELS.PRODUCT}</option>
            <option value="SHOP">{CAMPAIGN_TARGET_LABELS.SHOP}</option>
          </select>
        </FilterField>
        {targetType === "PRODUCT" && (
          <FilterField id="campaign-product" label="Produit à sponsoriser">
            <select
              id="campaign-product"
              className={FIELD_CONTROL_CLASSES}
              value={productId}
              onChange={(event) => setProductId(event.target.value)}
              required
            >
              <option value="">Sélectionnez un produit</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </select>
          </FilterField>
        )}
        <FilterField id="campaign-title" label="Titre de la campagne">
          <input
            id="campaign-title"
            className={FIELD_CONTROL_CLASSES}
            maxLength={150}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
          />
        </FilterField>
        <FilterField id="campaign-budget" label="Budget (DT)">
          <input
            id="campaign-budget"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            className={FIELD_CONTROL_CLASSES}
            value={budgetDt}
            onChange={(event) => setBudgetDt(event.target.value)}
            required
          />
        </FilterField>
        <FilterField id="campaign-start" label="Début">
          <input
            id="campaign-start"
            type="datetime-local"
            className={FIELD_CONTROL_CLASSES}
            value={startsAt}
            onChange={(event) => setStartsAt(event.target.value)}
            required
          />
        </FilterField>
        <FilterField id="campaign-end" label="Fin">
          <input
            id="campaign-end"
            type="datetime-local"
            className={FIELD_CONTROL_CLASSES}
            value={endsAt}
            onChange={(event) => setEndsAt(event.target.value)}
            required
          />
        </FilterField>
      </div>

      {targetType === "PRODUCT" && products.length === 0 && (
        <NoticeBox
          notice={{
            kind: "info",
            message:
              "Vous n’avez encore aucun produit. Publiez une annonce ou choisissez la cible Boutique.",
          }}
        />
      )}

      {notice && <NoticeBox notice={notice} />}

      <Button type="submit" disabled={busy}>
        {busy ? "Création…" : "Créer la campagne"}
      </Button>
    </form>
  );
}
