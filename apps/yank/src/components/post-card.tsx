import { ArrowUpRightIcon, Share2Icon } from "lucide-react";
import { CopyButton } from "~/components/copy-button";
import { DownloadAll } from "~/components/download-all";
import { MediaCard } from "~/components/media-card";
import { buttonVariants } from "~/components/ui/button";
import { SITE_NAMES } from "~/lib/extract/types";
import type { PostView } from "~/lib/present";
import { cn } from "~/lib/utils";

export function PostCard({
  view,
  shareUrl,
}: {
  view: PostView;
  shareUrl: string;
}) {
  const site = SITE_NAMES[view.site];
  const multi = view.media.length > 1;

  return (
    <article
      aria-label={`Post by ${view.author.name}`}
      className="mt-6 animate-in fade-in slide-in-from-bottom-2 duration-500 ease-out-quint"
    >
      <header className="flex items-center gap-3">
        {view.author.avatarSrc ? (
          <img
            src={view.author.avatarSrc}
            alt=""
            referrerPolicy="no-referrer"
            className="size-10 shrink-0 rounded-full bg-secondary object-cover"
          />
        ) : (
          <div
            aria-hidden
            className="size-10 shrink-0 rounded-full bg-secondary"
          />
        )}
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate font-medium">{view.author.name}</p>
          <p className="truncate text-sm text-muted-foreground">
            @{view.author.handle}
          </p>
        </div>
        <CopyButton
          value={shareUrl}
          label="Copy link to these results"
          icon={<Share2Icon />}
        />
        <a
          href={view.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open on ${site}`}
          title={`Open on ${site}`}
          className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}
        >
          <ArrowUpRightIcon />
        </a>
      </header>
      {view.text ? (
        <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-pretty break-words whitespace-pre-line text-muted-foreground">
          {view.text}
        </p>
      ) : null}

      {view.photos.length > 1 ? (
        <div className="mt-4 flex justify-end">
          <DownloadAll photos={view.photos} name={view.zipName} />
        </div>
      ) : null}

      <div
        className={cn("mt-4 grid items-start gap-3", multi && "sm:grid-cols-2")}
      >
        {view.media.map((m, i) => (
          <MediaCard key={i} media={m} />
        ))}
      </div>
    </article>
  );
}
