"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  FIELD_CONTROL_CLASSES,
  FilterField,
} from "@/components/catalog/FilterField";
import { Button } from "@/components/ui/Button";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { DAY_LABELS, DAYS_OF_WEEK } from "@/lib/labels";
import type {
  AccountType,
  DayOfWeek,
  SessionUser,
  Specialty,
  Trade,
} from "@/lib/types";

type Mode = "login" | "register" | "forgot";

interface Notice {
  kind: "error" | "success";
  message: string;
}

interface AuthPanelProps {
  nextPath: string;
  trades?: Trade[];
}

interface ServiceRow {
  name: string;
  description: string;
}

interface AreaRow {
  city: string;
  area: string;
}

interface DaySchedule {
  enabled: boolean;
  opensAt: string;
  closesAt: string;
}

function createInitialSchedules(): Record<DayOfWeek, DaySchedule> {
  const schedules = {} as Record<DayOfWeek, DaySchedule>;
  for (const day of DAYS_OF_WEEK) {
    schedules[day] = { enabled: false, opensAt: "08:00", closesAt: "17:00" };
  }
  return schedules;
}

type PostResult<T> = { ok: true; data: T } | { ok: false; message: string };

async function postAuth<T>(
  path: string,
  body: unknown,
): Promise<PostResult<T>> {
  let response: Response;
  try {
    response = await fetch(`/api/auth/${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
    });
  } catch {
    return {
      ok: false,
      message: "Le serveur Sana3ty est momentanément injoignable.",
    };
  }
  let data: { message?: unknown } | null = null;
  try {
    data = (await response.json()) as { message?: unknown };
  } catch {
    data = null;
  }
  if (!response.ok) {
    return {
      ok: false,
      message:
        typeof data?.message === "string"
          ? data.message
          : `La demande a échoué (${response.status}).`,
    };
  }
  return { ok: true, data: data as T };
}

function NoticeBox({ notice }: { notice: Notice }) {
  if (notice.kind === "error") {
    return (
      <div
        role="alert"
        className="rounded-lg border border-red-300 bg-red-50 p-3 text-secondary-body text-red-900"
      >
        {notice.message}
      </div>
    );
  }
  return (
    <div
      role="status"
      className="rounded-lg border border-brand-cyan bg-[#66BFD4]/15 p-3 text-secondary-body text-brand-primary"
    >
      {notice.message}
    </div>
  );
}

function TypeChoice({
  legend,
  name,
  value,
  options,
  onChange,
}: {
  legend: string;
  name: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <fieldset className="space-y-1">
      <legend className="text-secondary-body font-medium text-brand-black">
        {legend}
      </legend>
      <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1">
        {options.map((option) => (
          <label
            key={option.value}
            className="inline-flex items-center gap-2 text-body text-brand-black"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="h-4 w-4 accent-brand-primary"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function FormActions({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-3">{children}</div>;
}

export function AuthPanel({ nextPath, trades = [] }: AuthPanelProps) {
  const [mode, setMode] = useState<Mode>("login");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [pending, setPending] = useState(false);

  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [registerType, setRegisterType] = useState<"CUSTOMER" | "ARTISAN">(
    "CUSTOMER",
  );
  const [registerStep, setRegisterStep] = useState<"form" | "verify">("form");
  const [registerForm, setRegisterForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    description: "",
    experience: "",
  });
  const specialtyRequestRef = useRef(0);
  const [tradeId, setTradeId] = useState("");
  const [specialtyOptions, setSpecialtyOptions] = useState<Specialty[]>([]);
  const [specialtiesLoading, setSpecialtiesLoading] = useState(false);
  const [specialtyError, setSpecialtyError] = useState<string | null>(null);
  const [selectedSpecialtyIds, setSelectedSpecialtyIds] = useState<string[]>([]);
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [serviceAreas, setServiceAreas] = useState<AreaRow[]>([]);
  const [schedules, setSchedules] = useState<Record<DayOfWeek, DaySchedule>>(
    () => createInitialSchedules(),
  );
  const [registeredEmail, setRegisteredEmail] = useState("");
  const [registeredPassword, setRegisteredPassword] = useState("");
  const [verifyCode, setVerifyCode] = useState("");

  const [forgotType, setForgotType] = useState<AccountType>("CUSTOMER");
  const [forgotStep, setForgotStep] = useState<"request" | "reset" | "done">(
    "request",
  );
  const [forgotEmail, setForgotEmail] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  function switchMode(next: Mode) {
    setMode(next);
    setNotice(null);
    setPending(false);
    if (next !== "register") {
      setRegisterStep("form");
      setRegisteredPassword("");
      setVerifyCode("");
    }
    if (next !== "forgot") {
      setForgotStep("request");
      setResetCode("");
      setNewPassword("");
      setConfirmNewPassword("");
    }
  }

  function updateRegister(
    field: keyof typeof registerForm,
    value: string,
  ) {
    setRegisterForm((current) => ({ ...current, [field]: value }));
  }

  async function handleTradeChange(nextTradeId: string) {
    setTradeId(nextTradeId);
    setSelectedSpecialtyIds([]);
    setSpecialtyError(null);
    const requestId = specialtyRequestRef.current + 1;
    specialtyRequestRef.current = requestId;
    if (!nextTradeId) {
      setSpecialtyOptions([]);
      setSpecialtiesLoading(false);
      return;
    }
    setSpecialtyOptions([]);
    setSpecialtiesLoading(true);
    try {
      const response = await fetch(`/api/trades/${nextTradeId}/specialties`, {
        method: "GET",
        headers: { Accept: "application/json" },
      });
      if (specialtyRequestRef.current !== requestId) {
        return;
      }
      setSpecialtiesLoading(false);
      if (!response.ok) {
        setSpecialtyOptions([]);
        setSpecialtyError("Impossible de charger les spécialités.");
        return;
      }
      const data = (await response.json()) as Specialty[];
      setSpecialtyOptions(Array.isArray(data) ? data : []);
    } catch {
      if (specialtyRequestRef.current !== requestId) {
        return;
      }
      setSpecialtiesLoading(false);
      setSpecialtyOptions([]);
      setSpecialtyError("Impossible de charger les spécialités.");
    }
  }

  function toggleSpecialty(id: string) {
    setSelectedSpecialtyIds((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id],
    );
  }

  function updateService(index: number, patch: Partial<ServiceRow>) {
    setServices((rows) =>
      rows.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    );
  }

  function updateArea(index: number, patch: Partial<AreaRow>) {
    setServiceAreas((rows) =>
      rows.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    );
  }

  function updateSchedule(day: DayOfWeek, patch: Partial<DaySchedule>) {
    setSchedules((current) => ({
      ...current,
      [day]: { ...current[day], ...patch },
    }));
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) {
      return;
    }
    setPending(true);
    setNotice(null);
    const result = await postAuth<{ user: SessionUser }>("login", {
      identifier: loginIdentifier.trim(),
      password: loginPassword,
    });
    if (!result.ok) {
      setNotice({ kind: "error", message: result.message });
      setPending(false);
      return;
    }
    window.location.assign(nextPath);
  }

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) {
      return;
    }
    setNotice(null);
    if (registerForm.password !== registerForm.confirmPassword) {
      setNotice({
        kind: "error",
        message: "Les mots de passe ne correspondent pas.",
      });
      return;
    }
    const email = registerForm.email.trim();
    const phone = registerForm.phone.trim();
    if (!email && !phone) {
      setNotice({
        kind: "error",
        message: "Renseignez au moins une adresse e-mail ou un numéro de téléphone.",
      });
      return;
    }
    const password = registerForm.password;
    const payload: Record<string, unknown> = {
      firstName: registerForm.firstName.trim(),
      lastName: registerForm.lastName.trim(),
      email: email || null,
      phone: phone || null,
      password,
    };
    if (registerType === "ARTISAN") {
      if (!tradeId) {
        setNotice({
          kind: "error",
          message: "Sélectionnez votre métier.",
        });
        return;
      }
      if (registerForm.description.trim()) {
        payload.description = registerForm.description.trim();
      }
      if (registerForm.experience.trim()) {
        const experience = Number(registerForm.experience);
        if (!Number.isInteger(experience) || experience < 0) {
          setNotice({
            kind: "error",
            message: "L’expérience doit être un nombre entier positif ou nul.",
          });
          return;
        }
        payload.experience = experience;
      }

      const cleanedServices: { name: string; description: string | null }[] = [];
      const serviceNames = new Set<string>();
      for (const row of services) {
        const name = row.name.trim();
        const description = row.description.trim();
        if (name.length === 0 && description.length === 0) {
          continue;
        }
        if (name.length === 0) {
          setNotice({
            kind: "error",
            message: "Chaque service renseigné doit avoir un nom.",
          });
          return;
        }
        if (name.length > 150 || description.length > 2000) {
          setNotice({
            kind: "error",
            message:
              "Le nom (150 caractères max.) ou la description (2000 max.) d’un service est trop long.",
          });
          return;
        }
        const key = name.toLowerCase();
        if (serviceNames.has(key)) {
          setNotice({
            kind: "error",
            message: "Un même service ne peut apparaître qu’une seule fois.",
          });
          return;
        }
        serviceNames.add(key);
        cleanedServices.push({
          name,
          description: description.length > 0 ? description : null,
        });
      }

      const cleanedAreas: { city: string; area: string }[] = [];
      const areaKeys = new Set<string>();
      for (const row of serviceAreas) {
        const city = row.city.trim();
        const area = row.area.trim();
        if (city.length === 0 && area.length === 0) {
          continue;
        }
        if (city.length === 0 || area.length === 0) {
          setNotice({
            kind: "error",
            message: "Renseignez la ville et la zone d’intervention ensemble.",
          });
          return;
        }
        if (city.length > 100 || area.length > 150) {
          setNotice({
            kind: "error",
            message:
              "La ville (100 caractères max.) ou la zone (150 caractères max.) est trop longue.",
          });
          return;
        }
        const key = `${city.toLowerCase()}|${area.toLowerCase()}`;
        if (areaKeys.has(key)) {
          setNotice({
            kind: "error",
            message:
              "Une même zone d’intervention ne peut apparaître qu’une seule fois.",
          });
          return;
        }
        areaKeys.add(key);
        cleanedAreas.push({ city, area });
      }

      const openingHours: {
        dayOfWeek: DayOfWeek;
        opensAt: string;
        closesAt: string;
      }[] = [];
      for (const day of DAYS_OF_WEEK) {
        const schedule = schedules[day];
        if (!schedule.enabled) {
          continue;
        }
        if (!schedule.opensAt || !schedule.closesAt) {
          setNotice({
            kind: "error",
            message: `Renseignez les horaires d’ouverture du ${DAY_LABELS[day].toLowerCase()}.`,
          });
          return;
        }
        if (schedule.opensAt >= schedule.closesAt) {
          setNotice({
            kind: "error",
            message:
              "L’heure d’ouverture doit précéder l’heure de fermeture.",
          });
          return;
        }
        openingHours.push({
          dayOfWeek: day,
          opensAt: schedule.opensAt,
          closesAt: schedule.closesAt,
        });
      }

      payload.tradeId = tradeId;
      payload.specialtyIds = selectedSpecialtyIds;
      payload.services = cleanedServices;
      payload.serviceAreas = cleanedAreas;
      payload.openingHours = openingHours;
    }
    setPending(true);
    const result = await postAuth<{ message: string }>(
      registerType === "CUSTOMER" ? "register/customer" : "register/artisan",
      payload,
    );
    setPending(false);
    if (!result.ok) {
      setNotice({ kind: "error", message: result.message });
      return;
    }
    if (!email) {
      backToLogin(
        phone,
        result.data.message ||
          (registerType === "ARTISAN"
            ? "Compte artisan créé avec succès. Il est en attente de validation par un administrateur."
            : "Compte créé avec succès. Vous pouvez maintenant vous connecter."),
      );
      return;
    }
    setRegisteredEmail(email);
    setRegisteredPassword(password);
    setVerifyCode("");
    setRegisterStep("verify");
    setNotice({
      kind: "success",
      message:
        result.data.message ||
        "Un code de vérification a été envoyé par e-mail.",
    });
  }

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) {
      return;
    }
    const code = verifyCode.trim();
    if (!/^[0-9]{8}$/.test(code)) {
      setNotice({
        kind: "error",
        message: "Le code de vérification doit contenir 8 chiffres.",
      });
      return;
    }
    setPending(true);
    setNotice(null);
    const verifyResult = await postAuth<{ message: string }>("email/verify", {
      accountType: registerType,
      email: registeredEmail,
      code,
    });
    if (!verifyResult.ok) {
      setNotice({ kind: "error", message: verifyResult.message });
      setPending(false);
      return;
    }
    if (registerType === "ARTISAN") {
      setMode("login");
      setLoginIdentifier(registeredEmail);
      setLoginPassword("");
      setRegisteredPassword("");
      setRegisterStep("form");
      setPending(false);
      setNotice({
        kind: "success",
        message:
          "Adresse e-mail vérifiée. Votre compte artisan est en attente de validation par un administrateur avant de pouvoir vous connecter.",
      });
      return;
    }
    const loginResult = await postAuth<{ user: SessionUser }>("login", {
      identifier: registeredEmail,
      password: registeredPassword,
    });
    if (loginResult.ok) {
      window.location.assign(nextPath);
      return;
    }
    setMode("login");
    setLoginIdentifier(registeredEmail);
    setLoginPassword("");
    setRegisteredPassword("");
    setRegisterStep("form");
    setPending(false);
    setNotice({
      kind: "success",
      message: "Adresse e-mail vérifiée. Connectez-vous pour continuer.",
    });
  }

  async function handleResendCode() {
    if (pending) {
      return;
    }
    setPending(true);
    setNotice(null);
    const result = await postAuth<{ message: string }>("email/resend", {
      accountType: registerType,
      email: registeredEmail,
    });
    setPending(false);
    setNotice(
      result.ok
        ? { kind: "success", message: result.data.message }
        : { kind: "error", message: result.message },
    );
  }

  async function handleForgotRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) {
      return;
    }
    setPending(true);
    setNotice(null);
    const result = await postAuth<{ message: string }>("password/forgot", {
      accountType: forgotType,
      email: forgotEmail.trim(),
    });
    setPending(false);
    if (!result.ok) {
      setNotice({ kind: "error", message: result.message });
      return;
    }
    setResetCode("");
    setNewPassword("");
    setConfirmNewPassword("");
    setForgotStep("reset");
    setNotice({ kind: "success", message: result.data.message });
  }

  async function handlePasswordReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) {
      return;
    }
    setNotice(null);
    const code = resetCode.trim();
    if (!/^[0-9]{8}$/.test(code)) {
      setNotice({
        kind: "error",
        message: "Le code de réinitialisation doit contenir 8 chiffres.",
      });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setNotice({
        kind: "error",
        message: "Les mots de passe ne correspondent pas.",
      });
      return;
    }
    setPending(true);
    const result = await postAuth<{ message: string }>("password/reset", {
      accountType: forgotType,
      email: forgotEmail.trim(),
      code,
      newPassword,
    });
    setPending(false);
    if (!result.ok) {
      setNotice({ kind: "error", message: result.message });
      return;
    }
    setNewPassword("");
    setConfirmNewPassword("");
    setResetCode("");
    setForgotStep("done");
    setNotice({
      kind: "success",
      message: result.data.message || "Mot de passe réinitialisé.",
    });
  }

  function backToLogin(identifier: string, message?: string) {
    setMode("login");
    setLoginIdentifier(identifier);
    setLoginPassword("");
    setForgotStep("request");
    setRegisteredPassword("");
    setPending(false);
    setNotice(
      message ? { kind: "success", message } : null,
    );
  }

  const MODES: { value: Mode; label: string }[] = [
    { value: "login", label: "Connexion" },
    { value: "register", label: "Créer un compte" },
  ];

  return (
    <div className="rounded-2xl border border-neutral-200 bg-brand-white p-5 shadow-sm sm:p-7">
      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label="Choix du formulaire"
      >
        {MODES.map((item) => {
          const active = mode === item.value;
          return (
            <button
              key={item.value}
              type="button"
              aria-pressed={active}
              onClick={() => switchMode(item.value)}
              className={`min-h-10 rounded-lg px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${
                active
                  ? "bg-brand-primary text-brand-white"
                  : "border border-neutral-300 text-brand-black hover:bg-neutral-100"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <p className="mt-4 text-caption text-neutral-600">
        {nextPath === "/espace"
          ? "Connectez-vous pour accéder à votre espace personnel."
          : "Après connexion, vous serez redirigé vers la page demandée."}
      </p>

      {notice && (
        <div className="mt-4">
          <NoticeBox notice={notice} />
        </div>
      )}

      {mode === "login" && (
        <form onSubmit={handleLogin} className="mt-4 space-y-4">
          <FilterField id="login-identifier" label="E-mail ou téléphone">
            <input
              id="login-identifier"
              name="identifier"
              type="text"
              required
              maxLength={150}
              autoComplete="username"
              value={loginIdentifier}
              onChange={(event) => setLoginIdentifier(event.target.value)}
              className={FIELD_CONTROL_CLASSES}
              placeholder="vous@exemple.tn ou +21612345678"
            />
          </FilterField>
          <FilterField id="login-password" label="Mot de passe">
            <PasswordInput
              id="login-password"
              name="password"
              required
              maxLength={100}
              autoComplete="current-password"
              value={loginPassword}
              onChange={(event) => setLoginPassword(event.target.value)}
            />
          </FilterField>
          <FormActions>
            <Button type="submit" disabled={pending}>
              {pending ? "Connexion…" : "Se connecter"}
            </Button>
          </FormActions>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-caption text-neutral-600">
            <button
              type="button"
              onClick={() => switchMode("forgot")}
              className="font-medium text-brand-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              Mot de passe oublié ?
            </button>
            <p>
              Nouveau sur Sana3ty ?{" "}
              <button
                type="button"
                onClick={() => switchMode("register")}
                className="font-medium text-brand-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
              >
                Créer un compte
              </button>
            </p>
          </div>
        </form>
      )}

      {mode === "register" && registerStep === "form" && (
        <form onSubmit={handleRegister} className="mt-4 space-y-4">
          <TypeChoice
            legend="Type de compte"
            name="register-type"
            value={registerType}
            onChange={(value) =>
              setRegisterType(value as "CUSTOMER" | "ARTISAN")
            }
            options={[
              { value: "CUSTOMER", label: "Client" },
              { value: "ARTISAN", label: "Artisan" },
            ]}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FilterField id="register-first-name" label="Prénom">
              <input
                id="register-first-name"
                type="text"
                required
                maxLength={100}
                autoComplete="given-name"
                value={registerForm.firstName}
                onChange={(event) =>
                  updateRegister("firstName", event.target.value)
                }
                className={FIELD_CONTROL_CLASSES}
              />
            </FilterField>
            <FilterField id="register-last-name" label="Nom">
              <input
                id="register-last-name"
                type="text"
                required
                maxLength={100}
                autoComplete="family-name"
                value={registerForm.lastName}
                onChange={(event) =>
                  updateRegister("lastName", event.target.value)
                }
                className={FIELD_CONTROL_CLASSES}
              />
            </FilterField>
          </div>
          <FilterField id="register-email" label="E-mail (ou téléphone ci-dessous)">
            <input
              id="register-email"
              type="email"
              maxLength={150}
              autoComplete="email"
              placeholder="vous@exemple.tn"
              value={registerForm.email}
              onChange={(event) => updateRegister("email", event.target.value)}
              className={FIELD_CONTROL_CLASSES}
            />
          </FilterField>
          <FilterField
            id="register-phone"
            label="Téléphone (ou e-mail ci-dessus)"
            className="max-w-sm"
          >
            <input
              id="register-phone"
              type="tel"
              pattern="(\+216)?[0-9]{8}"
              title="8 chiffres, éventuellement précédés de +216"
              autoComplete="tel"
              placeholder="+21612345678"
              value={registerForm.phone}
              onChange={(event) => updateRegister("phone", event.target.value)}
              className={FIELD_CONTROL_CLASSES}
            />
          </FilterField>
          {registerType === "ARTISAN" && (
            <div className="space-y-4 rounded-xl border border-neutral-200 bg-neutral-50/50 p-4">
              <p className="text-secondary-body font-semibold text-brand-primary">
                Informations professionnelles de l’artisan
              </p>

              <FilterField id="register-trade" label="Métier">
                <select
                  id="register-trade"
                  required
                  className={FIELD_CONTROL_CLASSES}
                  value={tradeId}
                  onChange={(event) => handleTradeChange(event.target.value)}
                >
                  <option value="">Sélectionnez un métier</option>
                  {trades.map((trade) => (
                    <option key={trade.id} value={trade.id}>
                      {trade.name}
                    </option>
                  ))}
                </select>
              </FilterField>

              <fieldset className="space-y-2">
                <legend className="text-secondary-body font-medium text-brand-black">
                  Spécialités (facultatif)
                </legend>
                {specialtiesLoading ? (
                  <p className="text-caption text-neutral-600">
                    Chargement des spécialités…
                  </p>
                ) : specialtyError ? (
                  <NoticeBox
                    notice={{ kind: "error", message: specialtyError }}
                  />
                ) : specialtyOptions.length === 0 ? (
                  <p className="text-caption text-neutral-600">
                    {tradeId
                      ? "Aucune spécialité disponible pour ce métier."
                      : "Sélectionnez un métier pour voir les spécialités."}
                  </p>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {specialtyOptions
                      .filter((specialty) => specialty.active)
                      .map((specialty) => (
                        <label
                          key={specialty.id}
                          className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-neutral-200 bg-brand-white px-3 text-body text-brand-black"
                        >
                          <input
                            type="checkbox"
                            className="h-4 w-4 accent-brand-primary"
                            checked={selectedSpecialtyIds.includes(
                              specialty.id,
                            )}
                            onChange={() => toggleSpecialty(specialty.id)}
                          />
                          {specialty.name}
                        </label>
                      ))}
                  </div>
                )}
              </fieldset>

              <FilterField
                id="register-description"
                label="Présentation (optionnel)"
              >
                <textarea
                  id="register-description"
                  maxLength={150}
                  rows={3}
                  value={registerForm.description}
                  onChange={(event) =>
                    updateRegister("description", event.target.value)
                  }
                  className={`${FIELD_CONTROL_CLASSES} py-2`}
                  placeholder="Votre activité artisanale en quelques mots"
                />
              </FilterField>

              <FilterField
                id="register-experience"
                label="Années d’expérience (optionnel)"
                className="max-w-xs"
              >
                <input
                  id="register-experience"
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  value={registerForm.experience}
                  onChange={(event) =>
                    updateRegister("experience", event.target.value)
                  }
                  className={FIELD_CONTROL_CLASSES}
                />
              </FilterField>

              <fieldset className="space-y-3">
                <legend className="text-secondary-body font-medium text-brand-black">
                  Services proposés (facultatif)
                </legend>
                {services.map((service, index) => (
                  <div
                    key={index}
                    className="grid gap-3 rounded-xl border border-neutral-200 bg-brand-white p-3 sm:grid-cols-[1fr_1.5fr_auto] sm:items-end"
                  >
                    <FilterField
                      id={`register-service-name-${index}`}
                      label="Nom du service"
                    >
                      <input
                        id={`register-service-name-${index}`}
                        className={FIELD_CONTROL_CLASSES}
                        maxLength={150}
                        value={service.name}
                        onChange={(event) =>
                          updateService(index, { name: event.target.value })
                        }
                      />
                    </FilterField>
                    <FilterField
                      id={`register-service-desc-${index}`}
                      label="Description (facultative)"
                    >
                      <input
                        id={`register-service-desc-${index}`}
                        className={FIELD_CONTROL_CLASSES}
                        maxLength={2000}
                        value={service.description}
                        onChange={(event) =>
                          updateService(index, {
                            description: event.target.value,
                          })
                        }
                      />
                    </FilterField>
                    <Button
                      variant="outline"
                      size="sm"
                      type="button"
                      onClick={() =>
                        setServices((rows) =>
                          rows.filter((_, i) => i !== index),
                        )
                      }
                    >
                      Retirer
                    </Button>
                  </div>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  onClick={() =>
                    setServices((rows) => [
                      ...rows,
                      { name: "", description: "" },
                    ])
                  }
                >
                  + Ajouter un service
                </Button>
              </fieldset>

              <fieldset className="space-y-3">
                <legend className="text-secondary-body font-medium text-brand-black">
                  Zones d’intervention (facultatif)
                </legend>
                {serviceAreas.map((area, index) => (
                  <div
                    key={index}
                    className="grid gap-3 rounded-xl border border-neutral-200 bg-brand-white p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
                  >
                    <FilterField
                      id={`register-area-city-${index}`}
                      label="Ville"
                    >
                      <input
                        id={`register-area-city-${index}`}
                        className={FIELD_CONTROL_CLASSES}
                        maxLength={100}
                        value={area.city}
                        onChange={(event) =>
                          updateArea(index, { city: event.target.value })
                        }
                      />
                    </FilterField>
                    <FilterField
                      id={`register-area-zone-${index}`}
                      label="Zone"
                    >
                      <input
                        id={`register-area-zone-${index}`}
                        className={FIELD_CONTROL_CLASSES}
                        maxLength={150}
                        value={area.area}
                        onChange={(event) =>
                          updateArea(index, { area: event.target.value })
                        }
                      />
                    </FilterField>
                    <Button
                      variant="outline"
                      size="sm"
                      type="button"
                      onClick={() =>
                        setServiceAreas((rows) =>
                          rows.filter((_, i) => i !== index),
                        )
                      }
                    >
                      Retirer
                    </Button>
                  </div>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  onClick={() =>
                    setServiceAreas((rows) => [
                      ...rows,
                      { city: "", area: "" },
                    ])
                  }
                >
                  + Ajouter une zone
                </Button>
              </fieldset>

              <fieldset className="space-y-2">
                <legend className="text-secondary-body font-medium text-brand-black">
                  Horaires d’ouverture (facultatif)
                </legend>
                <div className="space-y-2">
                  {DAYS_OF_WEEK.map((day) => {
                    const schedule = schedules[day];
                    return (
                      <div
                        key={day}
                        className="flex flex-wrap items-center gap-3 rounded-xl border border-neutral-200 bg-brand-white p-2.5"
                      >
                        <label className="flex min-h-10 w-32 cursor-pointer items-center gap-2 text-body font-medium text-brand-black">
                          <input
                            type="checkbox"
                            className="h-4 w-4 accent-brand-primary"
                            checked={schedule.enabled}
                            onChange={(event) =>
                              updateSchedule(day, {
                                enabled: event.target.checked,
                              })
                            }
                          />
                          {DAY_LABELS[day]}
                        </label>
                        <div className="flex items-center gap-2">
                          <label
                            htmlFor={`register-open-${day}`}
                            className="text-caption text-neutral-700"
                          >
                            Ouvre
                          </label>
                          <input
                            id={`register-open-${day}`}
                            type="time"
                            className={`${FIELD_CONTROL_CLASSES} w-28`}
                            disabled={!schedule.enabled}
                            value={schedule.opensAt}
                            onChange={(event) =>
                              updateSchedule(day, {
                                opensAt: event.target.value,
                              })
                            }
                          />
                          <label
                            htmlFor={`register-close-${day}`}
                            className="text-caption text-neutral-700"
                          >
                            Ferme
                          </label>
                          <input
                            id={`register-close-${day}`}
                            type="time"
                            className={`${FIELD_CONTROL_CLASSES} w-28`}
                            disabled={!schedule.enabled}
                            value={schedule.closesAt}
                            onChange={(event) =>
                              updateSchedule(day, {
                                closesAt: event.target.value,
                              })
                            }
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </fieldset>
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FilterField id="register-password" label="Mot de passe">
              <PasswordInput
                id="register-password"
                required
                minLength={8}
                maxLength={100}
                autoComplete="new-password"
                value={registerForm.password}
                onChange={(event) =>
                  updateRegister("password", event.target.value)
                }
              />
            </FilterField>
            <FilterField
              id="register-confirm-password"
              label="Confirmer le mot de passe"
            >
              <PasswordInput
                id="register-confirm-password"
                required
                minLength={8}
                maxLength={100}
                autoComplete="new-password"
                value={registerForm.confirmPassword}
                onChange={(event) =>
                  updateRegister("confirmPassword", event.target.value)
                }
              />
            </FilterField>
          </div>
          <p className="text-caption text-neutral-600">
            8 caractères minimum. Si vous indiquez une adresse e-mail, un code
            de vérification à 8 chiffres vous sera envoyé.
            {registerType === "ARTISAN"
              ? " Votre compte artisan devra ensuite être validé par un administrateur avant votre première connexion."
              : ""}
          </p>
          <FormActions>
            <Button type="submit" disabled={pending}>
              {pending ? "Création…" : "Créer mon compte"}
            </Button>
          </FormActions>
        </form>
      )}

      {mode === "register" && registerStep === "verify" && (
        <form onSubmit={handleVerify} className="mt-4 space-y-4">
          <p className="text-body text-neutral-800">
            Saisissez le code à 8 chiffres envoyé à{" "}
            <span className="font-medium text-brand-black">
              {registeredEmail}
            </span>
            .
          </p>
          <FilterField id="verify-code" label="Code de vérification" className="max-w-xs">
            <input
              id="verify-code"
              type="text"
              required
              inputMode="numeric"
              pattern="[0-9]{8}"
              maxLength={8}
              autoComplete="one-time-code"
              value={verifyCode}
              onChange={(event) => setVerifyCode(event.target.value)}
              className={FIELD_CONTROL_CLASSES}
            />
          </FilterField>
          <p className="text-caption text-neutral-600">
            Le code expire au bout de 10 minutes. Pensez à vérifier vos
            courriers indésirables.
          </p>
          <FormActions>
            <Button type="submit" disabled={pending}>
              {pending ? "Vérification…" : "Vérifier mon e-mail"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleResendCode}
              disabled={pending}
            >
              Renvoyer le code
            </Button>
          </FormActions>
          <p className="text-caption text-neutral-600">
            <button
              type="button"
              onClick={() => backToLogin(registeredEmail)}
              className="font-medium text-brand-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              Retour à la connexion
            </button>
          </p>
        </form>
      )}

      {mode === "forgot" && forgotStep === "request" && (
        <form onSubmit={handleForgotRequest} className="mt-4 space-y-4">
          <TypeChoice
            legend="Type de compte"
            name="forgot-type"
            value={forgotType}
            onChange={(value) => setForgotType(value as AccountType)}
            options={[
              { value: "CUSTOMER", label: "Client" },
              { value: "ARTISAN", label: "Artisan" },
            ]}
          />
          <FilterField id="forgot-email" label="E-mail du compte">
            <input
              id="forgot-email"
              type="email"
              required
              maxLength={150}
              autoComplete="email"
              value={forgotEmail}
              onChange={(event) => setForgotEmail(event.target.value)}
              className={FIELD_CONTROL_CLASSES}
            />
          </FilterField>
          <FormActions>
            <Button type="submit" disabled={pending}>
              {pending ? "Envoi…" : "Recevoir un code"}
            </Button>
          </FormActions>
        </form>
      )}

      {mode === "forgot" && forgotStep === "reset" && (
        <form onSubmit={handlePasswordReset} className="mt-4 space-y-4">
          <p className="text-body text-neutral-800">
            Saisissez le code reçu par e-mail pour{" "}
            <span className="font-medium text-brand-black">
              {forgotEmail.trim()}
            </span>{" "}
            et choisissez un nouveau mot de passe.
          </p>
          <FilterField
            id="reset-code"
            label="Code de réinitialisation"
            className="max-w-xs"
          >
            <input
              id="reset-code"
              type="text"
              required
              inputMode="numeric"
              pattern="[0-9]{8}"
              maxLength={8}
              autoComplete="one-time-code"
              value={resetCode}
              onChange={(event) => setResetCode(event.target.value)}
              className={FIELD_CONTROL_CLASSES}
            />
          </FilterField>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FilterField id="reset-new-password" label="Nouveau mot de passe">
              <PasswordInput
                id="reset-new-password"
                required
                minLength={8}
                maxLength={100}
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
              />
            </FilterField>
            <FilterField
              id="reset-confirm-password"
              label="Confirmer le mot de passe"
            >
              <PasswordInput
                id="reset-confirm-password"
                required
                minLength={8}
                maxLength={100}
                autoComplete="new-password"
                value={confirmNewPassword}
                onChange={(event) =>
                  setConfirmNewPassword(event.target.value)
                }
              />
            </FilterField>
          </div>
          <FormActions>
            <Button type="submit" disabled={pending}>
              {pending ? "Réinitialisation…" : "Réinitialiser le mot de passe"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setForgotStep("request")}
              disabled={pending}
            >
              Modifier l’e-mail
            </Button>
          </FormActions>
        </form>
      )}

      {mode === "forgot" && forgotStep === "done" && (
        <div className="mt-4 space-y-4">
          <p className="text-body text-neutral-800">
            Votre mot de passe a été réinitialisé. Vous pouvez maintenant vous
            connecter avec votre nouveau mot de passe.
          </p>
          <Button
            type="button"
            onClick={() =>
              backToLogin(
                forgotEmail.trim(),
                "Mot de passe réinitialisé. Connectez-vous avec votre nouveau mot de passe.",
              )
            }
          >
            Retour à la connexion
          </Button>
        </div>
      )}
    </div>
  );
}
