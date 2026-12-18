"use client";

import posthog from "posthog-js";

/**
 * PostHog events (spec 8). Every event and its properties are typed here, and no property
 * is free text, so plan text can never be sent (CLAUDE.md). Without NEXT_PUBLIC_POSTHOG_KEY
 * (tests, local work) every call does nothing.
 */
export type AnalyticsEvents = {
  landing_viewed: { referrer_domain: string | null };
  example_used: { example_id: string };
  critique_requested: { version_n: number | null; is_example: boolean; is_pro: boolean };
  critique_viewed: { version_n: number; is_example: boolean; ms_to_first_token: number; ms_total: number; model: string };
  revision_submitted: { version_n: number };
  paywall_viewed: { trigger: "rescore" | "new_plan" | "export" };
  signup_completed: { method: "email" | "google" };
  checkout_started: Record<string, never>;
  checkout_completed: { via: "confirm" | "webhook" };
  export_used: { kind: "markdown" | "print" };
};

let started = false;

function ready(): boolean {
  if (typeof window === "undefined") return false;
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key) return false;
  if (!started) {
    posthog.init(key, {
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://eu.i.posthog.com",
      person_profiles: "identified_only",
      capture_pageview: false,
      capture_pageleave: false,
      autocapture: false, // would record clicks with their text
      disable_session_recording: true, // would record the plan as it's typed
      mask_all_text: true,
      // Only our own events: no surveys, web vitals, experiments or extra scripts.
      disable_surveys: true,
      capture_performance: false,
      disable_web_experiments: true,
      disable_external_dependency_loading: true,
      advanced_disable_flags: true,
    });
    started = true;
  }
  return true;
}

export function track<E extends keyof AnalyticsEvents>(event: E, properties: AnalyticsEvents[E]): void {
  if (!ready()) return;
  posthog.capture(event, properties);
}

/** Links the anonymous visitor to their Supabase user id (and keeps it across the upgrade). */
export function identify(userId: string): void {
  if (!ready()) return;
  if (posthog.get_distinct_id() !== userId) posthog.identify(userId);
}

/** Only the referrer's domain, never its full URL. */
export function referrerDomain(): string | null {
  try {
    return document.referrer ? new URL(document.referrer).hostname : null;
  } catch {
    return null;
  }
}
