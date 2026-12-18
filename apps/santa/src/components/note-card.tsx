import { cn } from "~/lib/utils";

/** A handwritten note on a slip of paper. */
export function NoteCard({
  note,
  from,
  className,
}: {
  note: string;
  from: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-line bg-paper px-5 py-4 text-left font-hand text-[1.3rem] leading-snug text-[var(--ink-hand)]",
        className,
      )}
    >
      {note ? <p className="text-pretty">{note}</p> : null}
      <p className={note ? "mt-2" : undefined}>{from}</p>
    </div>
  );
}
