import { headers } from "next/headers";
import { ErrorState } from "~/components/error-state";
import { PostCard } from "~/components/post-card";
import { extract } from "~/lib/extract";
import { present } from "~/lib/present";
import { clientIp, rateLimit } from "~/lib/rate-limit";

/** Awaits the extractor; rendered inside <Suspense> so the shell streams first. */
export async function Result({ input }: { input: string }) {
  if (!rateLimit(`extract:${clientIp(await headers())}`, 30)) {
    return <ErrorState code="rate_limited" input={input} />;
  }
  const result = await extract(input);
  if (!result.ok) return <ErrorState code={result.code} input={input} />;
  return (
    <PostCard
      view={present(result.post)}
      shareUrl={`/?url=${encodeURIComponent(input)}`}
    />
  );
}
