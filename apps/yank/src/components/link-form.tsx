"use client";

import { ArrowRightIcon, ClipboardIcon, LoaderIcon, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { Button } from "~/components/ui/button";
import { useMounted } from "~/hooks/use-mounted";
import { parseLink } from "~/lib/extract/link";
import { cn } from "~/lib/utils";

const HINTS = {
  invalid_link:
    "That doesn't look like a post link. Copy it from the post's Share menu.",
  unsupported_site: "Yank works with links from x.com and tiktok.com.",
  offline: "You're offline. Reconnect, then try again.",
} as const;

type Hint = keyof typeof HINTS;

function isEditable(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  return (
    el.isContentEditable ||
    el.tagName === "INPUT" ||
    el.tagName === "TEXTAREA" ||
    el.tagName === "SELECT"
  );
}

function tug() {
  const root = document.documentElement;
  root.removeAttribute("data-tugging");
  void root.offsetWidth; // restart the animation
  root.setAttribute("data-tugging", "");
  window.setTimeout(() => root.removeAttribute("data-tugging"), 600);
}

function shortLabel(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/, "").replace(/\?.*$/, "");
}

export function LinkForm({
  initialUrl,
  activeUrl,
  onNavigate,
}: {
  /** The ?url= the server rendered. */
  initialUrl?: string;
  /** The link being shown or fetched, ahead of the server (optimistic). */
  activeUrl?: string;
  /** Called inside the navigation transition with the link being loaded. */
  onNavigate: (url: string | undefined) => void;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const hintId = useId();
  const [value, setValue] = useState(initialUrl ?? "");
  const [hint, setHint] = useState<Hint | null>(null);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const mounted = useMounted();
  const canReadClipboard = mounted && !!navigator.clipboard?.readText;
  const isMac = mounted && /Mac|iPhone|iPad/.test(navigator.platform);
  const [pending, startTransition] = useTransition();

  // Back/forward changes ?url= without remounting; follow it.
  const [lastInitial, setLastInitial] = useState(initialUrl);
  if (initialUrl !== lastInitial) {
    setLastInitial(initialUrl);
    setValue(initialUrl ?? "");
    setHint(null);
  }

  function submit(raw: string) {
    const text = raw.trim();
    if (!text) {
      inputRef.current?.focus();
      return;
    }
    const link = parseLink(text);
    if (!link.ok) {
      setHint(link.reason);
      inputRef.current?.focus();
      return;
    }
    if (!navigator.onLine) {
      setHint("offline");
      return;
    }
    setHint(null);
    setSuggestion(null);
    tug();
    const href = `/?url=${encodeURIComponent(text)}` as const;
    startTransition(() => {
      onNavigate(text);
      if (text === initialUrl) router.refresh();
      else router.push(href, { scroll: false });
    });
  }

  function take(text: string) {
    setValue(text);
    const link = parseLink(text);
    if (link.ok) submit(text);
    else setHint(link.reason);
  }

  async function pasteFromClipboard() {
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (!text) {
        inputRef.current?.focus();
        return;
      }
      take(text);
    } catch {
      // Permission denied: fall back to the native paste gesture.
      inputRef.current?.focus();
    }
  }

  // Paste anywhere on the page, and "/" to jump to the field.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (isEditable(e.target)) return;
      const text = e.clipboardData?.getData("text")?.trim();
      if (!text) return;
      e.preventDefault();
      inputRef.current?.focus();
      take(text);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && !isEditable(e.target) && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    document.addEventListener("paste", onPaste);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("paste", onPaste);
      document.removeEventListener("keydown", onKey);
    };
  });

  // When clipboard access is already granted, offer a link that's sitting
  // there. Never prompts: we only read if the browser says it's allowed.
  async function detectClipboard() {
    if (value.trim()) return;
    try {
      const status = await navigator.permissions?.query({
        name: "clipboard-read" as PermissionName,
      });
      if (status?.state !== "granted") return;
      const text = (await navigator.clipboard.readText()).trim();
      if (text && parseLink(text).ok) setSuggestion(text);
    } catch {}
  }

  return (
    <div className="w-full">
      <form
        role="search"
        aria-label="Post link"
        onSubmit={(e) => {
          e.preventDefault();
          submit(value);
        }}
        className={cn(
          "yank-field group relative flex items-center gap-1 rounded-full border bg-card p-1.5 shadow-[0_1px_0_0_oklch(0_0_0/0.03),0_8px_24px_-12px_oklch(0_0_0/0.18)] transition-[border-color,box-shadow] duration-200",
          "focus-within:border-primary/60 focus-within:shadow-[0_0_0_4px_color-mix(in_oklch,var(--primary)_14%,transparent),0_8px_24px_-12px_oklch(0_0_0/0.2)]",
          hint && "border-destructive/60",
        )}
      >
        <label htmlFor="link" className="sr-only">
          Link to a post on X or TikTok
        </label>
        <input
          ref={inputRef}
          id="link"
          name="url"
          type="text"
          inputMode="url"
          enterKeyHint="go"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          autoFocus={!activeUrl}
          placeholder="Paste an X or TikTok link"
          value={value}
          aria-invalid={hint ? true : undefined}
          aria-describedby={hint ? hintId : undefined}
          onFocus={detectClipboard}
          onChange={(e) => {
            setValue(e.target.value);
            if (hint) setHint(null);
          }}
          onPaste={(e) => {
            const text = e.clipboardData.getData("text").trim();
            if (!text) return;
            e.preventDefault();
            take(text);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape" && value) {
              e.preventDefault();
              setValue("");
              setHint(null);
            }
          }}
          className="h-11 min-w-0 flex-1 bg-transparent pl-4 text-base outline-none placeholder:text-muted-foreground/80 [&::-webkit-search-cancel-button]:hidden"
        />
        {value && !pending ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Clear"
            onClick={() => {
              setValue("");
              setHint(null);
              inputRef.current?.focus();
              if (initialUrl)
                startTransition(() => {
                  onNavigate(undefined);
                  router.push("/", { scroll: false });
                });
            }}
          >
            <XIcon />
          </Button>
        ) : null}
        {!value && canReadClipboard ? (
          <Button
            type="button"
            variant="secondary"
            onClick={pasteFromClipboard}
            className="px-4"
          >
            <ClipboardIcon />
            Paste
          </Button>
        ) : (
          <Button
            type="submit"
            size="icon"
            aria-label={pending ? "Fetching" : "Yank"}
            disabled={pending}
            className="disabled:opacity-100"
          >
            {pending ? (
              <LoaderIcon className="animate-spin" />
            ) : (
              <ArrowRightIcon />
            )}
          </Button>
        )}
      </form>

      <div className="min-h-11 px-4 pt-2.5 text-sm" aria-live="polite">
        {hint ? (
          <p
            id={hintId}
            className="text-destructive animate-in fade-in slide-in-from-top-1 duration-200"
          >
            {HINTS[hint]}
          </p>
        ) : suggestion ? (
          <button
            type="button"
            onClick={() => take(suggestion)}
            className="-mx-2 inline-flex min-h-9 max-w-full cursor-pointer items-center gap-2 rounded-full px-2 text-muted-foreground transition-colors animate-in fade-in hover:text-foreground"
          >
            <ClipboardIcon className="size-3.5 shrink-0" />
            <span className="truncate">
              Yank{" "}
              <span className="font-mono text-[13px] text-foreground">
                {shortLabel(suggestion)}
              </span>
            </span>
          </button>
        ) : !activeUrl ? (
          <p className="hidden text-muted-foreground pointer-fine:block">
            or press{" "}
            <kbd className="rounded border bg-card px-1.5 py-0.5 font-mono text-xs">
              {isMac ? "⌘V" : "Ctrl V"}
            </kbd>{" "}
            anywhere
          </p>
        ) : null}
      </div>
    </div>
  );
}
