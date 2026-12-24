"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { FilterField, FIELD_CONTROL_CLASSES } from "@/components/catalog/FilterField";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { espaceRequest, postAuthAction } from "@/lib/espace-client";
import { ARTISAN_VERIFICATION_LABELS, USER_STATUS_LABELS } from "@/lib/labels";
import type { UserProfile, UserRole } from "@/lib/types";
import { NoticeBox, type Notice } from "./NoticeBox";

const TEXTAREA_CLASSES = `${FIELD_CONTROL_CLASSES} py-2`;

function EmailVerificationPanel({
  accountType,
  email,
  onVerified,
}: {
  accountType: UserRole;
  email: string;
  onVerified: () => void;
}) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"verify" | "resend" | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  async function handleVerify(event: FormEvent) {
    event.preventDefault();
    if (!/^[0-9]{8}$/.test(code.trim())) {
      setNotice({
        kind: "error",
        message: "Saisissez le code à 8 chiffres reçu par e-mail.",
      });
      return;
    }
    setBusy("verify");
    setNotice(null);
    const result = await postAuthAction<unknown>("email/verify", {
      accountType,
      email,
      code: code.trim(),
    });
    setBusy(null);
    if (!result.ok) {
      setNotice({ kind: "error", message: result.message });
      return;
    }
    setCode("");
    setNotice({
      kind: "success",
      message: "Votre adresse e-mail est vérifiée.",
    });
    onVerified();
  }

  async function handleResend() {
    setBusy("resend");
    setNotice(null);
    const result = await postAuthAction<unknown>("email/resend", {
      accountType,
      email,
    });
    setBusy(null);
    if (!result.ok) {
      setNotice({ kind: "error", message: result.message });
      return;
    }
    setNotice({
      kind: "success",
      message: `Un nouveau code a été envoyé à ${email}.`,
    });
  }

  return (
    <div className="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-4">
      <p className="text-secondary-body font-medium text-amber-900">
        Adresse e-mail non vérifiée
      </p>
      <p className="text-caption text-amber-900">
        Saisissez le code à 8 chiffres envoyé à {email} pour la vérifier.
      </p>
      {notice && <NoticeBox notice={notice} />}
      <form onSubmit={handleVerify} className="flex flex-wrap items-end gap-3">
        <FilterField id="email-verification-code" label="Code de vérification">
          <input
            id="email-verification-code"
            className={FIELD_CONTROL_CLASSES}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={8}
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
        </FilterField>
        <Button type="submit" disabled={busy !== null}>
          {busy === "verify" ? "Vérification…" : "Vérifier l’e-mail"}
        </Button>
        <Button
          variant="outline"
          type="button"
          disabled={busy !== null}
          onClick={handleResend}
        >
          {busy === "resend" ? "Envoi…" : "Renvoyer le code"}
        </Button>
      </form>
    </div>
  );
}

export function ProfileForm({
  initialProfile,
  role,
}: {
  initialProfile: UserProfile;
  role: UserRole;
}) {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile>(initialProfile);
  const [firstName, setFirstName] = useState(initialProfile.firstName);
  const [lastName, setLastName] = useState(initialProfile.lastName);
  const [email, setEmail] = useState(initialProfile.email);
  const [phone, setPhone] = useState(initialProfile.phone ?? "");
  const [description, setDescription] = useState(initialProfile.description ?? "");
  const [experience, setExperience] = useState(
    initialProfile.experience === null || initialProfile.experience === undefined
      ? ""
      : String(initialProfile.experience),
  );
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [phoneChanged, setPhoneChanged] = useState(false);
  const isArtisan = role === "ARTISAN";

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setNotice(null);

    const trimmedFirstName = firstName.trim();
    const trimmedLastName = lastName.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    if (trimmedFirstName.length < 2 || trimmedFirstName.length > 100) {
      setNotice({
        kind: "error",
        message: "Le prénom doit contenir entre 2 et 100 caractères.",
      });
      return;
    }
    if (trimmedLastName.length < 2 || trimmedLastName.length > 100) {
      setNotice({
        kind: "error",
        message: "Le nom doit contenir entre 2 et 100 caractères.",
      });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail) || trimmedEmail.length > 150) {
      setNotice({
        kind: "error",
        message: "Saisissez une adresse e-mail valide.",
      });
      return;
    }
    if (!/^\+?[0-9]{8,15}$/.test(trimmedPhone)) {
      setNotice({
        kind: "error",
        message:
          "Le numéro de téléphone doit contenir entre 8 et 15 chiffres, avec un + optionnel.",
      });
      return;
    }

    const payload: Record<string, unknown> = {
      firstName: trimmedFirstName,
      lastName: trimmedLastName,
      email: trimmedEmail,
      phone: trimmedPhone,
    };
    const nextDescription = description.trim();
    if (isArtisan) {
      if (experience.trim().length > 0) {
        const parsed = Number(experience);
        if (!Number.isInteger(parsed) || parsed < 0 || parsed > 70) {
          setNotice({
            kind: "error",
            message:
              "L’expérience doit être un nombre entier compris entre 0 et 70 ans.",
          });
          return;
        }
        payload.experienceYears = parsed;
      } else if ((profile.experience ?? null) !== null) {
        setNotice({
          kind: "error",
          message:
            "Saisissez un nombre d’années d’expérience (0 si vous débutez).",
        });
        return;
      }
      payload.description = nextDescription;
    }

    const unchanged =
      trimmedFirstName === profile.firstName &&
      trimmedLastName === profile.lastName &&
      trimmedEmail === profile.email &&
      trimmedPhone === (profile.phone ?? "") &&
      (!isArtisan ||
        ((payload.experienceYears ?? null) === (profile.experience ?? null) &&
          nextDescription === (profile.description ?? "")));
    if (unchanged) {
      setNotice({
        kind: "info",
        message: "Aucune modification n’a été saisie.",
      });
      return;
    }

    setBusy(true);
    const result = await espaceRequest<UserProfile>("users/me", {
      method: "PATCH",
      body: payload,
    });
    setBusy(false);
    if (!result.ok) {
      setNotice({ kind: "error", message: result.message });
      return;
    }

    const previous = profile;
    const updated: UserProfile = {
      ...previous,
      ...result.data,
      firstName: result.data.firstName ?? trimmedFirstName,
      lastName: result.data.lastName ?? trimmedLastName,
      email: result.data.email ?? trimmedEmail,
      phone: result.data.phone ?? trimmedPhone,
      description:
        result.data.description !== undefined
          ? result.data.description
          : (previous.description ?? ""),
      experience:
        result.data.experience !== undefined
          ? result.data.experience
          : previous.experience,
    };
    setProfile(updated);
    setFirstName(updated.firstName);
    setLastName(updated.lastName);
    setEmail(updated.email);
    setPhone(updated.phone ?? "");
    if (isArtisan) {
      setDescription(updated.description ?? "");
      setExperience(
        updated.experience === null || updated.experience === undefined
          ? ""
          : String(updated.experience),
      );
    }

    const phoneUpdated = (updated.phone ?? "") !== (previous.phone ?? "");
    setPhoneChanged(phoneUpdated);
    if (phoneUpdated) {
      setNotice({
        kind: "info",
        message:
          "Votre numéro de téléphone a été modifié. Votre session actuelle n’est plus valide : reconnectez-vous pour continuer.",
      });
    } else if (updated.email !== previous.email) {
      setNotice({
        kind: "success",
        message: updated.emailVerified
          ? "Profil mis à jour."
          : `Profil mis à jour. Un code de vérification a été envoyé à ${updated.email}.`,
      });
    } else {
      setNotice({ kind: "success", message: "Profil mis à jour." });
    }

    window.dispatchEvent(new Event("sanaaty:session-updated"));
    router.refresh();
  }

  async function handleRelogin() {
    try {
      await fetch("/api/session", { method: "DELETE" });
    } finally {
      router.push("/connexion");
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="neutral">
          Compte {USER_STATUS_LABELS[profile.status]?.toLowerCase() ?? profile.status}
        </Badge>
        {isArtisan && profile.verificationStatus && (
          <Badge
            variant={
              profile.verificationStatus === "APPROVED" ? "verified" : "neutral"
            }
          >
            {ARTISAN_VERIFICATION_LABELS[profile.verificationStatus]}
          </Badge>
        )}
      </div>

      {!profile.emailVerified && profile.email.length > 0 && (
        <EmailVerificationPanel
          accountType={role}
          email={profile.email}
          onVerified={() => {
            setProfile((current) => ({ ...current, emailVerified: true }));
            router.refresh();
          }}
        />
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <FilterField id="profile-first-name" label="Prénom">
            <input
              id="profile-first-name"
              className={FIELD_CONTROL_CLASSES}
              autoComplete="given-name"
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
              required
            />
          </FilterField>
          <FilterField id="profile-last-name" label="Nom">
            <input
              id="profile-last-name"
              className={FIELD_CONTROL_CLASSES}
              autoComplete="family-name"
              value={lastName}
              onChange={(event) => setLastName(event.target.value)}
              required
            />
          </FilterField>
          <FilterField id="profile-email" label="Adresse e-mail">
            <input
              id="profile-email"
              type="email"
              className={FIELD_CONTROL_CLASSES}
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </FilterField>
          <FilterField id="profile-phone" label="Téléphone">
            <input
              id="profile-phone"
              type="tel"
              className={FIELD_CONTROL_CLASSES}
              autoComplete="tel"
              placeholder="+21612345678"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
          </FilterField>
        </div>

        {isArtisan && (
          <div className="grid gap-4 sm:grid-cols-2">
            <FilterField id="profile-experience" label="Années d’expérience">
              <input
                id="profile-experience"
                type="number"
                min={0}
                max={70}
                step={1}
                className={FIELD_CONTROL_CLASSES}
                value={experience}
                onChange={(event) => setExperience(event.target.value)}
              />
            </FilterField>
            <FilterField
              id="profile-description"
              label="Présentation"
              className="sm:col-span-2"
            >
              <textarea
                id="profile-description"
                rows={4}
                maxLength={150}
                className={TEXTAREA_CLASSES}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </FilterField>
          </div>
        )}

        {notice && <NoticeBox notice={notice} />}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={busy}>
            {busy ? "Enregistrement…" : "Enregistrer les modifications"}
          </Button>
          {phoneChanged && (
            <Button variant="outline" type="button" onClick={handleRelogin}>
              Se reconnecter
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
