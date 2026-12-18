import type { Metadata } from "next";
import { Stocking } from "~/components/stocking";

export const metadata: Metadata = { title: "My stocking" };

export default function StockingPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 pt-6 pb-20 sm:px-6 sm:pt-12">
      <h1 className="font-display text-[clamp(2.6rem,6vw,4rem)] leading-none font-semibold tracking-[-0.035em]">
        My stocking
      </h1>
      <Stocking />
    </div>
  );
}
