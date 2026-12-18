"use client";

import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isValidEmail, verifyCode, type CodeMode, type SendResult } from "@/lib/auth";

const RESEND_AFTER_S = 60;

type Step = { kind: "email" } | { kind: "code"; mode: CodeMode; anonToken?: string };

/**
 * Email → 6-digit code, typed on the same screen (spec 3.4, G7). `send` decides whether the
 * code upgrades the anonymous user or signs in to an existing account.
 */
export function EmailCodeForm({
  send,
  onDone,
  submitLabel = "Send me a code",
}: {
  send: (email: string) => Promise<SendResult>;
  onDone: (email: string) => void;
  submitLabel?: string;
}) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<Step>({ kind: "email" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = window.setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [resendIn]);

  async function sendCode() {
    if (!isValidEmail(email)) {
      setMessage("Enter a valid email address.");
      return;
    }
    setBusy(true);
    setMessage(null);
    const result = await send(email);
    setBusy(false);
    if (!result.ok) {
      setMessage(result.message);
      return;
    }
    setCode("");
    setStep({ kind: "code", mode: result.mode, anonToken: result.anonToken });
    setResendIn(RESEND_AFTER_S);
  }

  async function checkCode() {
    if (step.kind !== "code") return;
    setBusy(true);
    setMessage(null);
    const result = await verifyCode(email, code, step.mode, step.anonToken);
    setBusy(false);
    if (!result.ok) {
      setMessage(result.message);
      return;
    }
    onDone(email.trim().toLowerCase());
  }

  if (step.kind === "email") {
    return (
      <form
        className="flex flex-col gap-2"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void sendCode();
        }}
      >
        <Label htmlFor={`${id}-email`}>Email</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id={`${id}-email`}
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={message ? true : undefined}
            aria-describedby={message ? `${id}-msg` : undefined}
            className="h-11 text-base"
          />
          <Button type="submit" size="lg" className="h-11 px-5 text-base" disabled={busy || !email}>
            {busy ? "Sending…" : submitLabel}
          </Button>
        </div>
        <p id={`${id}-msg`} role={message ? "alert" : undefined} className="min-h-5 text-sm text-destructive">
          {message}
        </p>
      </form>
    );
  }

  return (
    <form
      className="flex flex-col gap-2"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void checkCode();
      }}
    >
      <p className="text-sm text-muted-foreground">
        {step.mode === "signin" ? "You already have an account. " : ""}We sent a 6-digit code to{" "}
        <span className="font-medium text-foreground">{email.trim()}</span>.
      </p>
      <Label htmlFor={`${id}-code`}>Code</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id={`${id}-code`}
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={10}
          placeholder="123456"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          aria-invalid={message ? true : undefined}
          aria-describedby={message ? `${id}-msg` : undefined}
          className="h-11 text-center font-mono text-lg tracking-[0.4em]"
          autoFocus
        />
        <Button type="submit" size="lg" className="h-11 px-5 text-base" disabled={busy || code.length < 6}>
          {busy ? "Checking…" : "Confirm"}
        </Button>
      </div>
      <p id={`${id}-msg`} role={message ? "alert" : undefined} className="min-h-5 text-sm text-destructive">
        {message}
      </p>
      <div className="flex flex-wrap gap-x-4 text-sm">
        <button
          type="button"
          className="text-primary underline-offset-4 hover:underline disabled:text-muted-foreground disabled:no-underline"
          disabled={resendIn > 0 || busy}
          onClick={() => void sendCode()}
        >
          {resendIn > 0 ? `Send a new code in ${resendIn}s` : "Send a new code"}
        </button>
        <button
          type="button"
          className="text-muted-foreground underline-offset-4 hover:underline"
          onClick={() => {
            setStep({ kind: "email" });
            setMessage(null);
          }}
        >
          Use a different email
        </button>
      </div>
    </form>
  );
}
