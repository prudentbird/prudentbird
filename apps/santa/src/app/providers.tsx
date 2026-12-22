"use client";

import { env } from "~/env";
import { type ReactNode } from "react";
import { ConvexReactClient } from "convex/react";
import { AuthProvider } from "~/components/auth-provider";

const convex = new ConvexReactClient(env.NEXT_PUBLIC_CONVEX_URL);

export default function Providers({ children }: { children: ReactNode }) {
  return <AuthProvider client={convex}>{children}</AuthProvider>;
}
