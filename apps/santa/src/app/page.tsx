import { GiftShop } from "~/components/gift-shop";
import { SeasonBanner } from "~/components/season-banner";

const STEPS = [
  ["Pick a gift", "Anything from a ₦2,000 lollipop to a ₦20,000 tree."],
  ["Write a note", "Say something kind to a stranger, or stay anonymous."],
  [
    "Open your stocking",
    "At midnight on Christmas, a gift from someone else lands in it.",
  ],
] as const;

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { gift } = await searchParams;
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-16 px-4 py-10 sm:py-16">
      <section className="flex flex-col items-center gap-8 text-center sm:items-start sm:text-left">
        <h1 className="max-w-2xl font-display text-5xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-6xl">
          Send a gift to a stranger.{" "}
          <span className="text-primary">Get one back.</span>
        </h1>
        <p className="max-w-xl text-lg text-pretty text-muted-foreground">
          Every gift you send puts one in your stocking. On Christmas morning,
          Santa pairs everyone up and you find out what a stranger sent you.
        </p>
        <SeasonBanner />
      </section>

      <ol className="grid gap-6 sm:grid-cols-3">
        {STEPS.map(([title, body], i) => (
          <li key={title} className="flex gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-pine font-display text-sm font-semibold text-background">
              {i + 1}
            </span>
            <div>
              <p className="font-medium">{title}</p>
              <p className="text-sm text-muted-foreground">{body}</p>
            </div>
          </li>
        ))}
      </ol>

      <section id="shop" className="flex scroll-mt-8 flex-col gap-6">
        <h2 className="font-display text-3xl font-semibold tracking-tight">
          The gift shop
        </h2>
        <GiftShop initialGiftId={typeof gift === "string" ? gift : undefined} />
      </section>
    </div>
  );
}
