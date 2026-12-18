import { GiftShop } from "~/components/gift-shop";
import { HeroPresent } from "~/components/hero-present";
import { SeasonLine } from "~/components/season-line";
import { Button } from "~/components/ui/button";
import { SERVICE_FEE_RATE } from "~/convex/lib/gifts";

const STEPS = [
  {
    title: "Choose a gift",
    body: `Anything from ₦2,000 to ₦20,000, plus a ${SERVICE_FEE_RATE * 100}% service fee. Write the stranger a note. Every gift is anonymous.`,
  },
  {
    title: "The swap",
    body: "At midnight on 25 December, every gift goes to someone else at random. Nobody gets their own.",
  },
  {
    title: "Open and cash out",
    body: "Unwrap what landed in your stocking, read the note, and withdraw its value to your bank. It may be worth more or less than what you sent.",
  },
];

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { gift } = await searchParams;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-24 px-4 pt-6 pb-20 sm:px-6 sm:pt-12 lg:gap-32">
      <section className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        <div className="flex flex-col items-start gap-7">
          <h1 className="font-display text-[clamp(2.6rem,6.4vw,4.75rem)] leading-[0.98] font-semibold tracking-[-0.035em] text-balance">
            Send a gift to a stranger. Get one back on Christmas.
          </h1>
          <p className="max-w-[31rem] text-lg leading-relaxed text-pretty text-ink-2">
            Pick a gift and write a note. At midnight on Christmas, everyone’s
            gifts are swapped at random, and whatever lands in your stocking is
            yours to withdraw.
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Button size="lg" asChild>
              <a href="#gifts">Choose a gift</a>
            </Button>
            <SeasonLine />
          </div>
        </div>
        <div className="mx-auto w-full max-w-[520px]">
          <HeroPresent />
        </div>
      </section>

      <section id="gifts" className="flex scroll-mt-6 flex-col gap-8">
        <h2 className="font-display text-[clamp(2rem,4vw,2.75rem)] leading-none font-semibold tracking-[-0.03em]">
          Choose a gift
        </h2>
        <GiftShop initialGiftId={typeof gift === "string" ? gift : undefined} />
      </section>

      <section className="grid gap-10 border-t border-line pt-12 lg:grid-cols-[1fr_2fr]">
        <h2 className="font-display text-[clamp(2rem,4vw,2.75rem)] leading-none font-semibold tracking-[-0.03em]">
          How it works
        </h2>
        <ol className="grid gap-8 sm:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex flex-col gap-2">
              <span className="font-display text-sm font-semibold text-red tabular-nums">
                {i + 1}
              </span>
              <p className="font-medium">{step.title}</p>
              <p className="text-[15px] leading-relaxed text-ink-2">
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
