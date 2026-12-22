import { NOTE_MAX } from "~/convex/lib/note";

/** The letter as it's being written: greeting and sign-off are fixed. */
export function NoteField({
  value,
  onChange,
  autoFocus,
}: {
  value: string;
  onChange: (value: string) => void;
  autoFocus?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-line bg-paper px-5 pt-4 pb-3 shadow-[0_1px_0_#0000000a]">
      <p className="font-hand text-[1.35rem] text-[var(--ink-hand)]">
        Dear stranger,
      </p>
      <textarea
        value={value}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value.slice(0, NOTE_MAX))}
        rows={3}
        aria-label="Your note"
        placeholder="Merry Christmas! Hope this makes you smile."
        className="ruled w-full resize-none bg-transparent font-hand text-[1.35rem] text-[var(--ink-hand)] outline-none placeholder:text-[var(--ink-hand)]/35"
      />
      <div className="flex items-baseline justify-between">
        <p className="font-hand text-[1.35rem] text-[var(--ink-hand)]">
          A secret Santa
        </p>
        <span className="text-xs text-ink-3 tabular-nums">
          {value.length}/{NOTE_MAX}
        </span>
      </div>
    </div>
  );
}
