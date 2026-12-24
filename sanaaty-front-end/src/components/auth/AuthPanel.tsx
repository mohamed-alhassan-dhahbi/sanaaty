"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import {
  FIELD_CONTROL_CLASSES,
  FilterField,
} from "@/components/catalog/FilterField";
import { Button } from "@/components/ui/Button";
import type { AccountType, SessionUser } from "@/lib/types";

type Mode = "login" | "register" | "forgot";

interface Notice {
  kind: "error" | "success";
  message: string;
}

interface AuthPanelProps {
  nextPath: string;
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

export function AuthPanel({ nextPath }: AuthPanelProps) {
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
    const password = registerForm.password;
    const payload: Record<string, unknown> = {
      firstName: registerForm.firstName.trim(),
      lastName: registerForm.lastName.trim(),
      email,
      phone: registerForm.phone.trim(),
      password,
    };
    if (registerType === "ARTISAN") {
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
    { value: "forgot", label: "Mot de passe oublié" },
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
            <input
              id="login-password"
              name="password"
              type="password"
              required
              maxLength={100}
              autoComplete="current-password"
              value={loginPassword}
              onChange={(event) => setLoginPassword(event.target.value)}
              className={FIELD_CONTROL_CLASSES}
            />
          </FilterField>
          <FormActions>
            <Button type="submit" disabled={pending}>
              {pending ? "Connexion…" : "Se connecter"}
            </Button>
            <button
              type="button"
              onClick={() => switchMode("forgot")}
              className="text-sm font-medium text-brand-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              Mot de passe oublié ?
            </button>
          </FormActions>
          <p className="text-caption text-neutral-600">
            Nouveau sur Sana3ty ?{" "}
            <button
              type="button"
              onClick={() => switchMode("register")}
              className="font-medium text-brand-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              Créer un compte
            </button>
          </p>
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
          <FilterField id="register-email" label="E-mail">
            <input
              id="register-email"
              type="email"
              required
              maxLength={150}
              autoComplete="email"
              value={registerForm.email}
              onChange={(event) => updateRegister("email", event.target.value)}
              className={FIELD_CONTROL_CLASSES}
            />
          </FilterField>
          <FilterField
            id="register-phone"
            label="Téléphone"
            className="max-w-sm"
          >
            <input
              id="register-phone"
              type="tel"
              required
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
            <>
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
            </>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FilterField id="register-password" label="Mot de passe">
              <input
                id="register-password"
                type="password"
                required
                minLength={8}
                maxLength={100}
                autoComplete="new-password"
                value={registerForm.password}
                onChange={(event) =>
                  updateRegister("password", event.target.value)
                }
                className={FIELD_CONTROL_CLASSES}
              />
            </FilterField>
            <FilterField
              id="register-confirm-password"
              label="Confirmer le mot de passe"
            >
              <input
                id="register-confirm-password"
                type="password"
                required
                minLength={8}
                maxLength={100}
                autoComplete="new-password"
                value={registerForm.confirmPassword}
                onChange={(event) =>
                  updateRegister("confirmPassword", event.target.value)
                }
                className={FIELD_CONTROL_CLASSES}
              />
            </FilterField>
          </div>
          <p className="text-caption text-neutral-600">
            8 caractères minimum. Un code de vérification à 8 chiffres sera
            envoyé par e-mail.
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
              { value: "ADMIN", label: "Administrateur" },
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
              <input
                id="reset-new-password"
                type="password"
                required
                minLength={8}
                maxLength={100}
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                className={FIELD_CONTROL_CLASSES}
              />
            </FilterField>
            <FilterField
              id="reset-confirm-password"
              label="Confirmer le mot de passe"
            >
              <input
                id="reset-confirm-password"
                type="password"
                required
                minLength={8}
                maxLength={100}
                autoComplete="new-password"
                value={confirmNewPassword}
                onChange={(event) =>
                  setConfirmNewPassword(event.target.value)
                }
                className={FIELD_CONTROL_CLASSES}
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
