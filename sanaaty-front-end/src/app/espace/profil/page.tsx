import type { Metadata } from "next";
import { ArtisanProfileForm } from "@/components/espace/ArtisanProfileForm";
import { DeactivateAccountButton } from "@/components/espace/DeactivateAccountButton";
import {
  EspaceLoadError,
  EspacePageHeader,
  EspaceSection,
} from "@/components/espace/EspaceUI";
import { ProfileForm } from "@/components/espace/ProfileForm";
import { apiGet } from "@/lib/api";
import {
  espaceErrorMessage,
  loadEspace,
  redirectIfUnauthorized,
} from "@/lib/espace";
import type { ArtisanProfile, Trade } from "@/lib/types";

export const metadata: Metadata = {
  title: "Mon profil — Sana3ty",
};

export default async function EspaceProfilPage() {
  const context = await loadEspace("/espace/profil");
  if (!context.ok) {
    return <EspaceLoadError message={context.message} />;
  }
  const { session, profile } = context;
  const role = session.user.role;

  let artisanProfile: ArtisanProfile | null = null;
  let trades: Trade[] = [];
  if (role === "ARTISAN") {
    try {
      [artisanProfile, trades] = await Promise.all([
        apiGet<ArtisanProfile>("/api/artisans/me/profile", {}, session.token),
        apiGet<Trade[]>("/api/trades"),
      ]);
    } catch (error) {
      redirectIfUnauthorized(error, "/espace/profil");
      return (
        <EspaceLoadError
          message={espaceErrorMessage(
            error,
            "Impossible de charger votre profil artisan pour le moment. Réessayez plus tard.",
          )}
        />
      );
    }
  }

  return (
    <div className="space-y-6">
      <EspacePageHeader
        title="Mon profil"
        description="Gérez vos informations personnelles et la sécurité de votre compte."
      />

      <EspaceSection title="Informations personnelles">
        <ProfileForm initialProfile={profile} role={role} />
      </EspaceSection>

      {artisanProfile && (
        <EspaceSection
          title="Profil artisan"
          description="Complétez votre métier, vos spécialités, vos services, vos zones d’intervention et vos horaires. Ces informations sont affichées sur votre fiche publique."
        >
          <ArtisanProfileForm
            initialProfile={artisanProfile}
            trades={trades}
          />
        </EspaceSection>
      )}

      {role !== "ADMIN" && (
        <EspaceSection
          title="Désactivation du compte"
          description="La désactivation rend votre compte inactif et vous déconnecte. Cette action est réservée aux comptes client et artisan."
        >
          <DeactivateAccountButton />
        </EspaceSection>
      )}
    </div>
  );
}
