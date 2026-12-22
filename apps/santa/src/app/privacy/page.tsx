import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy" };

const SECTIONS = [
  {
    title: "What Santa keeps",
    body: "Your name, email address and picture from Google when you sign in, details of that sign-in such as your IP address and browser, the gifts and notes you send and receive, and any feedback you write.",
  },
  {
    title: "What a stranger sees",
    body: "Only the gift and your note, never your name or email. Don’t put anything in a note that you wouldn’t want a stranger to read. If someone reports a note, we may read it and look up who sent it.",
  },
  {
    title: "Who else handles it",
    body: "Google handles sign-in, Convex stores the data, and Vercel hosts the site, counts visits and measures how fast pages load. Your details aren’t sold or used for ads.",
  },
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 pt-6 pb-20 sm:px-6 sm:pt-12">
      <h1 className="font-display text-[clamp(2.6rem,6vw,4rem)] leading-none font-semibold tracking-[-0.035em]">
        Privacy
      </h1>
      <div className="flex max-w-xl flex-col gap-8">
        {SECTIONS.map((section) => (
          <section key={section.title} className="flex flex-col gap-2">
            <h2 className="text-lg font-medium">{section.title}</h2>
            <p className="leading-relaxed text-ink-2">{section.body}</p>
          </section>
        ))}
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-medium">
            Questions, or want it deleted?
          </h2>
          <p className="leading-relaxed text-ink-2">
            Email{" "}
            <a
              href="mailto:me@prudentbird.com"
              className="underline underline-offset-4 hover:text-ink"
            >
              me@prudentbird.com
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
