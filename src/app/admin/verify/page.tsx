"use client";

import { cardClass, primaryButton } from "@/components/admin/admin-ui";
import { cn } from "@/lib/utils";
import { verifyEmail } from "@/services/api/admin.api";
import { CheckIcon, LoaderCircleIcon, XIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

type State = { status: "checking" } | { status: "verified"; already: boolean } | { status: "failed"; message: string };

function Verify() {
  const params = useSearchParams();
  const token = params.get("token");
  const userid = params.get("userid");
  const [state, setState] = useState<State>(
    token && userid ? { status: "checking" } : { status: "failed", message: "This link is incomplete." }
  );

  useEffect(() => {
    if (!token || !userid) return;
    let cancelled = false;
    verifyEmail(token, userid)
      .then((res) => !cancelled && setState({ status: "verified", already: !!res.data?.alreadyVerified }))
      .catch((err: Error) => {
        if (cancelled) return;
        if (/already verified/i.test(err.message)) setState({ status: "verified", already: true });
        else setState({ status: "failed", message: err.message });
      });
    return () => {
      cancelled = true;
    };
  }, [token, userid]);

  return (
    <div className="flex min-h-svh flex-col px-5 pt-6 pb-10 md:px-10">
      <Link href="/" className="flex items-center gap-3">
        <Image src="/images/logo.png" alt="" width={32} height={32} />
        <span className="text-eyebrow">LIC Youth Fellowship</span>
      </Link>

      <div className="flex flex-1 items-center justify-center py-12">
        <div className={cn(cardClass, "w-full max-w-md p-8 md:p-10")} role="status" aria-live="polite">
          {state.status === "checking" ? (
            <p className="text-muted-foreground flex items-center gap-2">
              <LoaderCircleIcon className="size-4 animate-spin" /> Verifying your email…
            </p>
          ) : state.status === "verified" ? (
            <>
              <span className="border-ember text-ember grid size-12 place-items-center rounded-full border">
                <CheckIcon className="size-5" />
              </span>
              <h1 className="font-display mt-5 text-4xl leading-tight">
                {state.already ? "Already verified" : "Email verified"}
              </h1>
              <p className="text-muted-foreground mt-3 leading-relaxed">
                Next, a super admin needs to approve your account. Once they have, sign in with your email and
                we&apos;ll send you a code.
              </p>
              <Link href="/admin/sign-in" className={cn(primaryButton, "mt-8 h-12 w-full text-base")}>
                Go to sign in
              </Link>
              <p className="text-muted-foreground mt-4 text-center text-xs">Signing in needs a tablet or computer.</p>
            </>
          ) : (
            <>
              <span className="border-destructive text-destructive grid size-12 place-items-center rounded-full border">
                <XIcon className="size-5" />
              </span>
              <h1 className="font-display mt-5 text-4xl leading-tight">That link didn&apos;t work</h1>
              <p className="text-muted-foreground mt-3 leading-relaxed">
                {state.message.replace(/\.?$/, ".")} Links can only be used once. If you&apos;ve already verified, go
                ahead and sign in. Otherwise, sign up again or ask a super admin for help.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/admin/sign-in" className={cn(primaryButton, "h-12")}>
                  Sign in
                </Link>
                <Link
                  href="/admin/sign-up"
                  className="border-border hover:bg-foreground hover:text-background inline-flex h-12 items-center rounded-full border px-5 text-sm font-medium transition-colors"
                >
                  Sign up
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function VerifyForLink() {
  const params = useSearchParams();
  return <Verify key={params.toString()} />;
}

export default function VerifyPage() {
  return (
    <Suspense>
      <VerifyForLink />
    </Suspense>
  );
}
