"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { authClient } from "~/lib/auth-client";
import { AccountMenu } from "~/components/account-menu";
import { useGoogleSignIn } from "~/components/google-button";
import { SoundToggle } from "~/components/sound-toggle";
import { Button } from "~/components/ui/button";

export function SiteHeader() {
  const { data: session, isPending } = authClient.useSession();
  const pathname = usePathname();

  return (
    <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
      <Link
        href="/"
        className="font-display text-[22px] font-semibold tracking-tight"
      >
        Santa
      </Link>
      <nav aria-label="Main" className="flex items-center gap-1.5 text-[15px]">
        <SoundToggle />
        {session ? (
          <>
            <Link
              href="/stocking"
              className="rounded-full px-3 py-1.5 text-ink-2 transition-colors hover:bg-ink/5 hover:text-ink aria-[current=page]:text-ink"
              aria-current={pathname === "/stocking" ? "page" : undefined}
            >
              My stocking
            </Link>
            <AccountMenu user={session.user} />
          </>
        ) : isPending ? (
          <div className="h-9 w-20" />
        ) : (
          <SignIn callbackURL={pathname} />
        )}
      </nav>
    </header>
  );
}

function SignIn({ callbackURL }: { callbackURL: string }) {
  const { signIn, loading, failed } = useGoogleSignIn(callbackURL);

  return (
    <Button size="sm" onClick={signIn} disabled={loading}>
      {loading ? "Signing in…" : failed ? "Try again" : "Sign in"}
    </Button>
  );
}
