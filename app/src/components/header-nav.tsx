"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

/**
 * "Sign in", or "My plans" once signed in with an email (spec 1, 3.6). Read from the local
 * session in the browser, so pages keep their static shell.
 */
export function HeaderNav() {
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    const update = (email: string | undefined, anon: boolean | undefined) => setSignedIn(Boolean(email) && !anon);
    supabase.auth.getSession().then(({ data }) => update(data.session?.user.email, data.session?.user.is_anonymous));
    const { data } = supabase.auth.onAuthStateChange((_e, session) =>
      update(session?.user.email, session?.user.is_anonymous),
    );
    return () => data.subscription.unsubscribe();
  }, []);

  return signedIn ? (
    <Link href="/plans" className="text-foreground hover:text-primary">
      My plans
    </Link>
  ) : (
    <Link href="/signin" className="text-muted-foreground hover:text-foreground">
      Sign in
    </Link>
  );
}
