import {
  ArrowUpRightIcon,
  type LucideIcon,
  CircleSlashIcon,
  ClockIcon,
  EyeOffIcon,
  ImageOffIcon,
  LinkIcon,
  LockIcon,
  RadioIcon,
  Trash2Icon,
  WifiOffIcon,
} from "lucide-react";
import Link from "next/link";
import { RetryButton } from "~/components/retry-button";
import { buttonVariants } from "~/components/ui/button";
import { siteOf } from "~/lib/extract/link";
import { type ExtractErrorCode, SITE_NAMES } from "~/lib/extract/types";
import { cn } from "~/lib/utils";

type Action = "retry" | "open" | "clear";

export type ErrorCode = ExtractErrorCode | "busy";

const COPY: Record<
  ErrorCode,
  {
    icon: LucideIcon;
    title: string;
    body: (site: string) => string;
    actions: Action[];
  }
> = {
  invalid_link: {
    icon: LinkIcon,
    title: "That isn't a post link",
    body: () => "Open the post, tap Share, copy the link, then paste it here.",
    actions: ["clear"],
  },
  unsupported_site: {
    icon: CircleSlashIcon,
    title: "Yank works with X, TikTok and YouTube",
    body: () => "Paste a link from x.com, tiktok.com or youtube.com.",
    actions: ["clear"],
  },
  not_found: {
    icon: Trash2Icon,
    title: "This post is gone",
    body: (site) =>
      `It was deleted, or the link is wrong. Open it on ${site} to check.`,
    actions: ["open", "clear"],
  },
  private: {
    icon: LockIcon,
    title: "This post is private",
    body: () =>
      "The account limits who can see it, so its media can't be saved.",
    actions: ["open", "clear"],
  },
  age_restricted: {
    icon: EyeOffIcon,
    title: "This post is age-restricted",
    body: (site) =>
      `${site} only shows it to signed-in adults, so Yank can't reach it.`,
    actions: ["open", "clear"],
  },
  no_media: {
    icon: ImageOffIcon,
    title: "Nothing to save here",
    body: () => "This post has no video, GIF or photo.",
    actions: ["open", "clear"],
  },
  live: {
    icon: RadioIcon,
    title: "This video is live or scheduled",
    body: () => "Yank can save it once the stream or premiere has ended.",
    actions: ["open", "clear"],
  },
  busy: {
    icon: ClockIcon,
    title: "Slow down a little",
    body: () =>
      "You've fetched a lot of posts in the last minute. Try again shortly.",
    actions: ["retry"],
  },
  rate_limited: {
    icon: ClockIcon,
    title: "Too many requests",
    body: (site) =>
      `${site} is slowing us down. Give it a minute, then try again.`,
    actions: ["retry"],
  },
  upstream: {
    icon: WifiOffIcon,
    title: "Couldn't reach the post",
    body: (site) =>
      `${site} didn't answer the way we expected. This is usually brief.`,
    actions: ["retry", "open"],
  },
};

function siteName(link: string | null): string {
  const site = link ? siteOf(new URL(link).hostname) : null;
  return site ? SITE_NAMES[site] : "the site";
}

function href(input: string): string | null {
  const found =
    input.match(/https?:\/\/\S+/)?.[0] ??
    (input.includes(".") ? `https://${input.trim()}` : null);
  try {
    return found ? new URL(found).toString() : null;
  } catch {
    return null;
  }
}

export function ErrorState({
  code,
  input,
}: {
  code: ErrorCode;
  input: string;
}) {
  const copy = COPY[code];
  const link = href(input);
  const site = siteName(link);
  const Icon = copy.icon;

  return (
    <div
      role="alert"
      className="mt-6 flex flex-col items-center rounded-2xl border border-dashed px-6 py-10 text-center animate-in fade-in slide-in-from-bottom-2 duration-500 ease-out-quint"
    >
      <span className="grid size-12 place-items-center rounded-full bg-secondary text-muted-foreground">
        <Icon className="size-5" />
      </span>
      <h2 className="mt-4 text-lg font-semibold tracking-tight text-balance">
        {copy.title}
      </h2>
      <p className="mt-1.5 max-w-sm text-[15px] text-pretty text-muted-foreground">
        {copy.body(site)}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {copy.actions.map((a, i) => {
          const variant = i === 0 ? "default" : "outline";
          if (a === "retry") return <RetryButton key={a} />;
          if (a === "open" && link)
            return (
              <a
                key={a}
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonVariants({ variant }))}
              >
                Open on {site}
                <ArrowUpRightIcon />
              </a>
            );
          if (a === "clear")
            return (
              <Link
                key={a}
                href="/"
                className={cn(buttonVariants({ variant }))}
              >
                Try another link
              </Link>
            );
          return null;
        })}
      </div>
    </div>
  );
}
