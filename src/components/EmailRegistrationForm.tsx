"use client";

import { useMemo, useState } from "react";
import { messagesDe } from "@/lib/messagesDe";
import { registerEmail } from "@/lib/api";

function normalizeEmail(input: string): string {
  return input.trim().toLowerCase();
}

function isValidEmail(input: string): boolean {
  // Simple but robust email validation for UI; server validates again
  const emailRegex =
    /^(?:[a-zA-Z0-9_'^&+%`{}~|-]+(?:\.[a-zA-Z0-9_'^&+%`{}~|-]+)*)@(?:(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,})$/;
  return emailRegex.test(input);
}

export default function EmailRegistrationForm() {
  const t = messagesDe;
  const [firstName, setFirstName] = useState<string>("");
  const [lastName, setLastName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [contractType, setContractType] = useState<string>(t.defaults.contractType);
  const [cancelType, setCancelType] = useState<string>(t.defaults.cancelType);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const emailNormalized = useMemo(() => normalizeEmail(email), [email]);
  const emailValid = useMemo(() => isValidEmail(emailNormalized), [emailNormalized]);

  const canSubmit =
    firstName.trim().length > 0 &&
    lastName.trim().length > 0 &&
    contractType.trim().length > 0 &&
    cancelType.trim().length > 0 &&
    emailValid &&
    !isSubmitting;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatus(null);
    if (!emailValid) {
      setError(t.errors.invalidEmail);
      return;
    }
    setIsSubmitting(true);
    try {
      const result = await registerEmail({
        email: emailNormalized,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        product: contractType,
      });
      setStatus(result.status === "registered" ? t.success.registered : t.success.exists);
    } catch {
      setError(t.errors.generic);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="max-w-2xl w-full space-y-8">
      <h1 className="text-2xl font-semibold">{t.title}</h1>

      <fieldset className="space-y-4">
        <legend className="font-medium">{t.sections.personal}</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1">
            <span>{t.fields.firstName} *</span>
            <input
              className="border rounded px-3 py-2"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              required
            />
          </label>
          <label className="flex flex-col gap-1">
            <span>{t.fields.lastName} *</span>
            <input
              className="border rounded px-3 py-2"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              required
            />
          </label>
        </div>
        <label className="flex flex-col gap-1">
          <span>{t.fields.email} *</span>
          <input
            className="border rounded px-3 py-2"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            aria-invalid={!emailValid && email.length > 0}
          />
        </label>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="font-medium">{t.sections.cancellation}</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1">
            <span>{t.fields.contractType} *</span>
            <select
              className="border rounded px-3 py-2"
              value={contractType}
              onChange={(e) => setContractType(e.target.value)}
              required
            >
              <option value={t.defaults.contractType}>{t.defaults.contractType}</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span>{t.fields.cancelType} *</span>
            <select
              className="border rounded px-3 py-2"
              value={cancelType}
              onChange={(e) => setCancelType(e.target.value)}
              required
            >
              <option value={t.defaults.cancelType}>{t.defaults.cancelType}</option>
            </select>
          </label>
        </div>
      </fieldset>

      <section className="text-sm text-gray-700">
        <h2 className="font-medium mb-1">{t.sections.notice}</h2>
        <p>{t.info.notice}</p>
      </section>

      <div className="space-y-2" aria-live="polite">
        {error && <p className="text-red-600">{error}</p>}
        {status && <p className="text-green-700">{status}</p>}
      </div>

      <button
        type="submit"
        className="rounded bg-[#6001D2] text-white px-4 py-2 disabled:opacity-50 hover:brightness-110"
        disabled={!canSubmit}
      >
        {isSubmitting ? '…' : t.actions.submit}
      </button>
    </form>
  );
}


