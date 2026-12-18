"use client";

import { useRouter } from "next/navigation";
import { EmailCodeForm } from "@/components/email-code-form";
import { identify, track } from "@/lib/analytics";
import { sendSignInCode } from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";

export function SignInForm() {
  const router = useRouter();
  return (
    <EmailCodeForm
      send={sendSignInCode}
      onDone={async () => {
        const { data } = await createClient().auth.getUser();
        if (data.user) identify(data.user.id);
        track("signup_completed", { method: "email" });
        router.push("/plans");
        router.refresh();
      }}
    />
  );
}
