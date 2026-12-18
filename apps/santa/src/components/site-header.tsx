"use client";

import Link from "next/link";
import { authClient } from "~/lib/auth-client";
import { Avatar } from "~/components/avatar";

export function SiteHeader() {
  const { data: session } = authClient.useSession();
  const user = session?.user;

  const signOut = async () => {
    await authClient.signOut();
    // Hard navigation so every Convex subscription is torn down with the session.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = "/";
  };

  return (
    <header className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4">
      <Link
        href="/"
        className="font-display text-xl font-semibold tracking-tight"
      >
        Santa
      </Link>
      <nav className="flex items-center gap-5 text-sm">
        <Link
          href="/stocking"
          className="text-muted-foreground underline-offset-2 transition-colors hover:text-foreground hover:underline"
        >
          My stocking
        </Link>
        {user ? (
          <button
            type="button"
            onClick={signOut}
            className="flex cursor-pointer items-center gap-2 text-muted-foreground underline-offset-2 transition-colors hover:text-foreground hover:underline"
            title={`Signed in as ${user.email}`}
          >
            <Avatar name={user.name} image={user.image} size={24} />
            Sign out
          </button>
        ) : null}
      </nav>
    </header>
  );
}
