import { clampNote, NOTE_MAX } from "~/convex/lib/note";

export function NoteField({
  value,
  onChange,
  autoFocus,
  readOnly,
}: {
  value: string;
  onChange: (value: string) => void;
  autoFocus?: boolean;
  readOnly?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-line bg-paper px-5 pt-4 pb-3 shadow-[0_1px_0_#0000000a]">
      <p className="font-hand text-[1.35rem] text-[var(--ink-hand)]">
        Dear stranger,
      </p>
      <textarea
        value={value}
        autoFocus={autoFocus}
        readOnly={readOnly}
        onChange={(e) => onChange(clampNote(e.target.value))}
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
