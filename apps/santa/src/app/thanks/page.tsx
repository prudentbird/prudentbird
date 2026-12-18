import type { Metadata } from "next";
import { Thanks } from "~/components/thanks";

export const metadata: Metadata = { title: "Thank you" };

export default async function ThanksPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { reference, trxref } = await searchParams;
  const ref =
    typeof reference === "string"
      ? reference
      : typeof trxref === "string"
        ? trxref
        : "";

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col px-4 py-16">
      <Thanks reference={ref} />
    </div>
  );
}
