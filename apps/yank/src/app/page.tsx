import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense } from "react";
import { LinkForm } from "~/components/link-form";
import { Result } from "~/components/result";
import { ResultSkeleton } from "~/components/result-skeleton";
import { extract } from "~/lib/extract";
import { cn } from "~/lib/utils";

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
      <section
        className={cn(
          "mx-auto max-w-xl transition-[padding] duration-500 ease-out-quint",
          input ? "pt-4 sm:pt-8" : "pt-[14svh] sm:pt-[18svh]",
        )}
      >
        <div
          className={cn(
            "grid transition-[grid-template-rows,opacity] duration-500 ease-out-quint",
            input ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100",
          )}
        >
          {/* Collapsed once a link is in: hidden from AT and tab order. */}
          <div
            className="overflow-hidden"
            inert={!!input}
            aria-hidden={input ? true : undefined}
          >
            <h1 className="pb-8 text-[clamp(2.25rem,9vw,3.75rem)] leading-[0.95] font-semibold tracking-[-0.045em] text-balance">
              Paste a link.
              <br />
              <span className="text-muted-foreground">Keep the file.</span>
            </h1>
          </div>
        </div>
        {input ? <h1 className="sr-only">Media in this post</h1> : null}
        <LinkForm initialUrl={input} />
      </section>
      {input ? (
        <Suspense key={input} fallback={<ResultSkeleton />}>
          <Result input={input} />
        </Suspense>
      ) : null}
    </main>
  );
}
