"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { PencilIcon } from "lucide-react";
import { api } from "~/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import type { Id } from "~/convex/_generated/dataModel";
import type { StockingGift } from "~/convex/christmas";
import { getGift } from "~/convex/lib/gifts";
import { Present } from "~/components/present";
import { GiftArt } from "~/components/gift-art";
import { GoogleButton } from "~/components/google-button";
import { NoteCard } from "~/components/note-card";
import { NoteField } from "~/components/note-field";
import { isBlankNote } from "~/convex/lib/note";
import { Button } from "~/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "~/components/ui/sheet";
import { useSeason } from "~/hooks/use-season";
import { celebrate } from "~/lib/confetti";
import { playGift, preloadSound, stopSound, toggleGift } from "~/lib/sound";

type SentPresent = NonNullable<
  FunctionReturnType<typeof api.christmas.stocking>
>["sent"][number];

type PersonalGift = NonNullable<
  NonNullable<FunctionReturnType<typeof api.christmas.stocking>>["personal"]
>;

export function Stocking() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { season, phase } = useSeason();
  const data = useQuery(
    api.christmas.stocking,
    isAuthenticated ? { season } : "skip",
  );

  useEffect(() => stopSound, []);

  if (isLoading) return null;
  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-start gap-5">
        <p className="text-lg text-ink-2">
          Sign in to see what you sent and what’s coming to you.
        </p>
        <GoogleButton callbackURL="/stocking" />
      </div>
    );
  }
  if (!data) return null;

  const personalSent = data.personalSent ?? [];
  const received = data.entries.length > 0 || !!data.personal;

  if (!received && personalSent.length === 0) {
    return (
      <div className="flex flex-col items-start gap-5">
        <p className="max-w-md text-lg text-ink-2">
          Nothing here yet. Every gift you send puts one in your stocking for
          Christmas morning.
        </p>
        <Button asChild>
          <Link href="/#gifts">Choose a gift</Link>
        </Button>
      </div>
    );
  }

  const waiting =
    data.entries.length > 0 &&
    data.entries.every((e) => e.gift.state === "waiting");

  return (
    <div className="flex flex-col gap-16">
      {received ? (
        <section className="flex flex-col gap-6">
          <p className="text-lg text-ink-2">
            {data.personal
              ? "Merry Christmas. Tap a present to open it."
              : waiting && phase === "drawing"
                ? "Swapping gifts now. Yours will show up here in a moment."
                : waiting
                  ? data.entries.length === 1
                    ? "One gift is coming your way at midnight on Christmas."
                    : `${data.entries.length} gifts are coming your way at midnight on Christmas.`
                  : "Merry Christmas. Tap a present to open it."}
          </p>
          <ul className="grid grid-cols-1 gap-x-5 gap-y-10 min-[480px]:grid-cols-2 lg:grid-cols-3">
            {data.personal ? (
              <li>
                <PersonalItem gift={data.personal} />
              </li>
            ) : null}
            {data.entries.map((entry) => (
              <li key={entry.entryId}>
                <StockingItem entryId={entry.entryId} gift={entry.gift} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {data.sent.length + personalSent.length > 0 ? (
        <section className="flex flex-col gap-5 border-t border-line pt-10">
          <h2 className="font-display text-3xl font-semibold tracking-[-0.03em]">
            You sent
          </h2>
          <ul className="grid grid-cols-1 gap-x-5 gap-y-10 min-[480px]:grid-cols-2 lg:grid-cols-3">
            {personalSent.map((gift) => (
              <li key={gift._id}>
                <SentGift
                  giftId={gift.giftId}
                  to={gift.name}
                  sentAt={gift.sentAt}
                  opened={
                    gift.openedAt ? sentTime.format(gift.openedAt) : "Not yet"
                  }
                >
                  <NoteCard
                    note={gift.note}
                    greeting={`Dear ${gift.name},`}
                    from={gift.from}
                  />
                </SentGift>
              </li>
            ))}
            {data.sent.map((present) => (
              <li key={present._id}>
                <SentItem
                  present={present}
                  drawn={!waiting}
                  editable={phase === "open"}
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

const sentTime = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "long",
  timeStyle: "short",
});

function SentItem({
  present,
  drawn,
  editable,
}: {
  present: SentPresent;
  drawn: boolean;
  editable: boolean;
}) {
  const opened = present.openedAt
    ? sentTime.format(present.openedAt)
    : present.delivered
      ? "Not yet"
      : "There wasn’t a stranger left for this one";

  return (
    <SentGift
      giftId={present.giftId}
      sentAt={present.sentAt}
      opened={drawn ? opened : undefined}
    >
      <SentNote present={present} editable={editable} />
    </SentGift>
  );
}

function SentGift({
  giftId,
  to,
  sentAt,
  opened,
  children,
}: {
  giftId: string;
  to?: string;
  sentAt: number;
  opened?: string;
  children: ReactNode;
}) {
  const gift = getGift(giftId);
  if (!gift) return null;

  return (
    <Sheet onOpenChange={(open) => (open ? playGift(gift.id) : stopSound())}>
      <SheetTrigger
        onPointerEnter={() => preloadSound(gift.id)}
        className="press group flex w-full cursor-pointer flex-col gap-3 text-left outline-none"
      >
        <span className="relative block aspect-square w-full rounded-[28px] bg-tile transition-colors duration-200 group-hover:bg-[#e2e6de] group-focus-visible:ring-[3px] group-focus-visible:ring-red/30">
          <span className="absolute inset-[20%] block transition-transform duration-300 ease-(--ease-out) group-hover:-translate-y-1 group-hover:-rotate-3 motion-reduce:transform-none">
            <GiftArt id={gift.id} />
          </span>
        </span>
        <span className="flex flex-col px-1">
          <span className="font-medium">{gift.name}</span>
          {to ? <span className="text-sm text-ink-2">For {to}</span> : null}
        </span>
      </SheetTrigger>
      <SheetContent>
        <div className="flex flex-col gap-6 p-5 pb-6 sm:p-6">
          <div className="relative aspect-[16/10] w-full shrink-0 rounded-[22px] bg-tile sm:aspect-[4/3]">
            <div className="absolute inset-y-[14%] left-1/2 aspect-square -translate-x-1/2">
              <GiftArt id={gift.id} />
            </div>
          </div>
          <SheetTitle className="font-display text-[28px] leading-tight font-semibold tracking-[-0.02em]">
            {gift.name}
          </SheetTitle>
          <SheetDescription className="sr-only">
            The note you sent with this gift
          </SheetDescription>
          {children}
          <dl className="flex flex-col gap-2 border-t border-line pt-5 text-[15px]">
            <div className="flex justify-between gap-6">
              <dt className="text-ink-2">Sent</dt>
              <dd className="text-right">{sentTime.format(sentAt)}</dd>
            </div>
            {opened ? (
              <div className="flex justify-between gap-6">
                <dt className="text-ink-2">First opened</dt>
                <dd className="text-right">{opened}</dd>
              </div>
            ) : null}
          </dl>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function SentNote({
  present,
  editable,
}: {
  present: SentPresent;
  editable: boolean;
}) {
  const editNote = useMutation(api.presents.editNote);
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!editable || draft === null) {
    return (
      <div className="relative">
        <NoteCard
          note={present.note}
          greeting="Dear stranger,"
          from="A secret Santa"
        />
        {editable ? (
          <button
            type="button"
            onClick={() => setDraft(present.note)}
            aria-label="Edit note"
            className="absolute top-2 right-2 flex size-9 cursor-pointer items-center justify-center rounded-full text-ink-2 transition-colors outline-none hover:bg-ink/5 hover:text-ink focus-visible:ring-[3px] focus-visible:ring-red/30"
          >
            <PencilIcon className="size-4" />
          </button>
        ) : null}
      </div>
    );
  }

  const close = () => {
    setDraft(null);
    setError(null);
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await editNote({ presentId: present._id, note: draft });
      close();
    } catch (err) {
      setError(
        err instanceof ConvexError
          ? String(err.data)
          : "Couldn’t save it. Try again.",
      );
    }
    setSaving(false);
  };

  return (
    <div className="flex flex-col gap-3">
      <NoteField
        value={draft}
        onChange={setDraft}
        readOnly={saving}
        autoFocus
      />
      <div className="flex gap-2">
        <Button onClick={save} disabled={saving || isBlankNote(draft)}>
          {saving ? "Saving…" : "Save"}
        </Button>
        <Button variant="ghost" onClick={close} disabled={saving}>
          Cancel
        </Button>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-red">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function StockingItem({
  entryId,
  gift,
}: {
  entryId: Id<"presents">;
  gift: StockingGift;
}) {
  const open = useMutation(api.presents.open);
  const report = useMutation(api.presents.report);
  const [error, setError] = useState<string | null>(null);

  if (gift.state === "waiting") {
    return (
      <div className="flex flex-col gap-3">
        <div className="relative aspect-square rounded-[28px] bg-tile">
          <div className="absolute inset-[16%]">
            <Present wrap="var(--art-green)" mystery />
          </div>
        </div>
      </div>
    );
  }

  return (
    <WrappedGift
      giftId={gift.giftId}
      opened={gift.opened}
      onOpen={() => open({ entryId })}
    >
      {gift.reported ? (
        <p className="text-sm text-ink-2">
          Thanks for telling us. The note is hidden.
        </p>
      ) : (
        <NoteCard
          note={gift.note}
          greeting={gift.fromSanta ? undefined : "Dear stranger,"}
          from={gift.fromSanta ? "Santa himself" : "A secret Santa"}
        />
      )}
      {gift.note && !gift.fromSanta ? (
        <button
          type="button"
          onClick={() => {
            setError(null);
            report({ entryId }).catch(() =>
              setError("Couldn’t report it. Try again."),
            );
          }}
          className="cursor-pointer self-start text-sm text-ink-2 underline underline-offset-4 hover:text-ink"
        >
          Report this note
        </button>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-red">
          {error}
        </p>
      ) : null}
    </WrappedGift>
  );
}

function PersonalItem({ gift }: { gift: PersonalGift }) {
  const open = useMutation(api.presents.openPersonal);

  return (
    <WrappedGift
      giftId={gift.giftId}
      opened={gift.opened}
      onOpen={() => open({ giftId: gift._id })}
    >
      <NoteCard
        note={gift.note}
        greeting={`Dear ${gift.name},`}
        from={gift.from}
      />
    </WrappedGift>
  );
}

function WrappedGift({
  giftId,
  opened,
  onOpen,
  children,
}: {
  giftId: string;
  opened: boolean;
  onOpen: () => Promise<unknown>;
  children: ReactNode;
}) {
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!opened) preloadSound(giftId);
  }, [giftId, opened]);

  const item = getGift(giftId);
  if (!item) return null;
  const isOpen = opened || opening;

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={() => {
          if (isOpen) {
            toggleGift(item.id);
            return;
          }
          setOpening(true);
          celebrate();
          playGift(item.id);
          setError(null);
          onOpen().catch(() => {
            setOpening(false);
            stopSound();
            setError("Couldn’t open it. Try again.");
          });
        }}
        className="press group relative aspect-square cursor-pointer rounded-[28px] bg-tile outline-none focus-visible:ring-[3px] focus-visible:ring-red/30"
        aria-label={
          isOpen ? `Play or stop the ${item.name} sound` : "Open this present"
        }
      >
        <div className="absolute inset-[16%] transition-transform duration-300 ease-(--ease-out) group-hover:-rotate-3">
          <Present wrap={item.wrap} giftId={item.id} open={isOpen} />
        </div>
      </button>
      {isOpen ? (
        <div className="flex animate-in flex-col gap-3 px-1 duration-500 fade-in-0 slide-in-from-bottom-2">
          <p className="font-medium">{item.name}</p>
          {children}
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="px-1 text-sm text-red">
          {error}
        </p>
      ) : null}
    </div>
  );
}
