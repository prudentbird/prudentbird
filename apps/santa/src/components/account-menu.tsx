"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { authClient } from "~/lib/auth-client";
import { Avatar } from "~/components/avatar";

export function AccountMenu({
  user,
}: {
  user: { name: string; email: string; image?: string | null };
}) {
  const router = useRouter();

  const [status, setStatus] = useState<"idle" | "pending" | "failed">("idle");

  const signOut = async () => {
    setStatus("pending");
    const failed = await authClient
      .signOut()
      .then(({ error }) => !!error)
      .catch(() => true);
    if (failed) setStatus("failed");
    else router.push("/");
  };

  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        aria-label="Account"
        className="press flex size-9 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-red/30"
      >
        <Avatar name={user.name} image={user.image} size={30} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={6}
          className="z-50 w-60 origin-(--radix-dropdown-menu-content-transform-origin) rounded-[20px] border border-line bg-surface p-1.5 text-[15px] duration-150 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          <Menu.Label className="truncate px-3 py-2 text-sm text-ink-2">
            {user.email}
          </Menu.Label>
          <Menu.Item
            disabled={status === "pending"}
            onSelect={(event) => {
              event.preventDefault();
              void signOut();
            }}
            className="cursor-pointer rounded-[14px] px-3 py-2 outline-none data-highlighted:bg-ink/5"
          >
            {status === "pending"
              ? "Signing out…"
              : status === "failed"
                ? "Couldn’t sign out. Try again"
                : "Sign out"}
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
