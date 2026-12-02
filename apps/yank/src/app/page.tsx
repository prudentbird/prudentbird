import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense } from "react";
import { Hero } from "~/components/hero";
import { Result } from "~/components/result";
import { ResultSkeleton } from "~/components/result-skeleton";
import { extract } from "~/lib/extract";
import { clientIp, rateLimit } from "~/lib/rate-limit";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function readUrl(params: Awaited<SearchParams>): string | undefined {
  const raw = params.url;
  const value = (Array.isArray(raw) ? raw[0] : raw)?.trim();
  return value ? value.slice(0, 2048) : undefined;
}

const UNFURLERS =
  /bot|crawl|spider|facebookexternalhit|slack|discord|whatsapp|telegram|embedly|skype|iframely/i;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const input = readUrl(await searchParams);
  if (!input) return {};
  const requestHeaders = await headers();
  const ua = requestHeaders.get("user-agent") ?? "";
  if (!UNFURLERS.test(ua)) return { robots: { index: false } };
  if (!rateLimit(`extract:${clientIp(requestHeaders)}`, 30))
    return { robots: { index: false } };
  const result = await extract(input);
  if (!result.ok) return { robots: { index: false } };
  const { post } = result;
  const site = post.site === "x" ? "X" : "TikTok";
  const title = `@${post.author.handle} on ${site} · Yank`;
  const description =
    post.text.slice(0, 160) || `Save media from @${post.author.handle}'s post.`;
  return {
    title,
    description,
    robots: { index: false },
    openGraph: { type: "website", siteName: "Yank", title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function Home({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const input = readUrl(await searchParams);
  const isMac = /Mac|iPhone|iPad/.test(
    (await headers()).get("user-agent") ?? "",
  );

  return (
    <main className="mx-auto w-full max-w-3xl pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] pb-12">
      <Hero initialUrl={input} isMac={isMac} />
      {input ? (
        <Suspense key={input} fallback={<ResultSkeleton />}>
          <Result input={input} />
        </Suspense>
      ) : null}
    </main>
  );
}
