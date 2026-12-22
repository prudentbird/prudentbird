"use client";

import Link from "next/link";
import { authClient } from "~/lib/auth-client";
import { Avatar } from "~/components/avatar";
import { SoundToggle } from "~/components/sound-toggle";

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
    <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
      <Link
        href="/"
        className="font-display text-[22px] font-semibold tracking-tight"
      >
        Santa
      </Link>
      <nav className="flex items-center gap-1 text-[15px]">
        <SoundToggle />
        <Link
          href="/stocking"
          className="rounded-full px-3 py-1.5 text-ink-2 transition-colors hover:bg-ink/5 hover:text-ink"
        >
          My stocking
        </Link>
        {user ? (
          <button
            type="button"
            onClick={signOut}
            className="flex cursor-pointer items-center gap-2 rounded-full py-1.5 pr-3 pl-1.5 text-ink-2 transition-colors hover:bg-ink/5 hover:text-ink"
            title={`Signed in as ${user.email}`}
          >
            <Avatar name={user.name} image={user.image} size={24} />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        ) : null}
      </nav>
    </header>
  );
}
