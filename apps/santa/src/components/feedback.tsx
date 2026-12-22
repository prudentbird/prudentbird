"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { useConvexAuth, useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "~/convex/_generated/api";
import { FEEDBACK_MAX } from "~/convex/lib/feedback";
import { GoogleButton } from "~/components/google-button";
import { Button } from "~/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "~/components/ui/sheet";

const link = "underline underline-offset-4 transition-colors hover:text-ink";

/** Footer link that opens a short feedback form. */
export function Feedback() {
  return (
    <Sheet>
      <SheetTrigger className="cursor-pointer py-1 transition-colors hover:text-ink">
        Feedback
      </SheetTrigger>
      <SheetContent>
        <FeedbackForm />
      </SheetContent>
    </Sheet>
  );
}

function FeedbackForm() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const pathname = usePathname();
  const send = useMutation(api.feedback.send);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSending(true);
    setError(null);
    try {
      await send({ message });
      setSent(true);
    } catch (err) {
      setError(
        err instanceof ConvexError
          ? String(err.data)
          : "Couldn’t send it. Try again.",
      );
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 p-6 pt-8">
      <div role="status" className="flex flex-col gap-1.5 pr-10">
        <SheetTitle className="font-display text-[28px] leading-tight font-semibold tracking-[-0.02em]">
          {sent ? "Thank you" : "How’s the swap?"}
        </SheetTitle>
        <SheetDescription className="text-ink-2">
          {sent
            ? "Your feedback is in."
            : "Tell us what you liked, what broke or what’s missing."}
        </SheetDescription>
      </div>

      {sent || isLoading ? null : isAuthenticated ? (
        <form onSubmit={submit} className="flex flex-col gap-3">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={FEEDBACK_MAX}
            rows={6}
            required
            aria-label="Your feedback"
            className="w-full resize-none rounded-xl border border-line bg-surface px-4 py-3 text-base transition-colors outline-none focus:border-ink-3"
          />
          <p className="text-sm text-ink-2">
            We’ll see your email address, in case we need to reply.
          </p>
          <Button type="submit" size="lg" disabled={sending || !message.trim()}>
            {sending ? "Sending…" : "Send feedback"}
          </Button>
          {error ? (
            <p role="alert" className="text-center text-sm text-red">
              {error}
            </p>
          ) : null}
        </form>
      ) : (
        <div className="flex flex-col gap-4">
          <GoogleButton
            callbackURL={pathname}
            label="Sign in with Google to write"
            className="h-13 w-full text-base"
          />
          <p className="text-center text-sm text-ink-2">
            Or email{" "}
            <a
              href="mailto:me@prudentbird.com?subject=Santa%20feedback"
              className={link}
            >
              me@prudentbird.com
            </a>
          </p>
        </div>
      )}
    </div>
  );
}
