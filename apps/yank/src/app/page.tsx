import { LinkForm } from "~/components/link-form";
import { SiteHeader } from "~/components/site-header";
import { cn } from "~/lib/utils";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function readUrl(params: Awaited<SearchParams>): string | undefined {
  const raw = params.url;
  const value = (Array.isArray(raw) ? raw[0] : raw)?.trim();
  return value ? value.slice(0, 2048) : undefined;
}

export default async function Home({ searchParams }: { searchParams: SearchParams }) {
  const input = readUrl(await searchParams);

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-[max(1rem,env(safe-area-inset-left))] pb-[max(3rem,env(safe-area-inset-bottom))]">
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
            <div className="overflow-hidden">
              <h1 className="pb-8 text-[clamp(2.25rem,9vw,3.75rem)] leading-[0.95] font-semibold tracking-[-0.045em] text-balance">
                Paste a link.
                <br />
                <span className="text-muted-foreground">Keep the file.</span>
              </h1>
            </div>
          </div>
          <LinkForm initialUrl={input} />
        </section>
      </main>
    </div>
  );
}
