"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOutIcon } from "lucide-react";
import { authClient } from "~/lib/auth-client";
import { Avatar } from "~/components/avatar";
import { useGoogleSignIn } from "~/components/google-button";
import { SoundToggle } from "~/components/sound-toggle";
import { Button } from "~/components/ui/button";

export function SiteHeader() {
  const { data: session, isPending } = authClient.useSession();
  const pathname = usePathname();
  const router = useRouter();

  const signOut = async () => {
    await authClient.signOut();
    router.push("/");
  };

  return (
    <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
      <Link
        href="/"
        className="font-display text-[22px] font-semibold tracking-tight"
      >
        Santa
      </Link>
      <nav className="flex items-center gap-1.5 text-[15px]">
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
            <Avatar
              name={session.user.name}
              image={session.user.image}
              size={28}
            />
            <button
              type="button"
              onClick={signOut}
              aria-label="Sign out"
              title="Sign out"
              className="flex size-9 cursor-pointer items-center justify-center rounded-full text-ink-2 transition-colors hover:bg-ink/5 hover:text-ink"
            >
              <LogOutIcon className="size-[18px]" />
            </button>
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
