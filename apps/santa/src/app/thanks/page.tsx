import type { Metadata } from "next";
import { Thanks } from "~/components/thanks";

export const metadata: Metadata = { title: "Thank you" };

export default async function ThanksPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  // Bachs sends the buyer back with ?checkout_id=….
  const { checkout_id } = await searchParams;
  const checkoutId = typeof checkout_id === "string" ? checkout_id : "";

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col px-4 py-16">
      <Thanks checkoutId={checkoutId} />
    </div>
  );
}
