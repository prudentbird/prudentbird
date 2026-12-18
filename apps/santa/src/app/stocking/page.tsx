import type { Metadata } from "next";
import { Stocking } from "~/components/stocking";

export const metadata: Metadata = { title: "My stocking" };

export default function StockingPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10">
      <h1 className="font-display text-4xl font-semibold tracking-tight">
        My stocking
      </h1>
      <Stocking />
    </div>
  );
}
