import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense } from "react";
import { Hero } from "~/components/hero";
import { Result } from "~/components/result";
import { ResultSkeleton } from "~/components/result-skeleton";
import { extract } from "~/lib/extract";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function readUrl(params: Awaited<SearchParams>): string | undefined {
  const raw = params.url;
  const value = (Array.isArray(raw) ? raw[0] : raw)?.trim();
  return value ? value.slice(0, 2048) : undefined;
}

// Link unfurlers that don't always identify as bots.
const UNFURLERS =
  /bot|crawl|spider|facebookexternalhit|slack|discord|whatsapp|telegram|embedly|skype|iframely/i;

/**
 * Shared /?url= links preview as the post. Only for crawlers: awaiting the
 * extractor here would block streaming, and people get the skeleton instead.
 */
export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const input = readUrl(await searchParams);
  if (!input) return {};
  const ua = (await headers()).get("user-agent") ?? "";
  if (!UNFURLERS.test(ua)) return { robots: { index: false } };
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
    openGraph: { title, description },
    twitter: { title, description },
  };
}

export default async function Home({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const input = readUrl(await searchParams);

  return (
    <main className="mx-auto w-full max-w-3xl px-[max(1rem,env(safe-area-inset-left))] pb-12">
      <Hero initialUrl={input} />
      {input ? (
        <Suspense key={input} fallback={<ResultSkeleton />}>
          <Result input={input} />
        </Suspense>
      ) : null}
    </main>
  );
}
