import { PullRing } from "~/components/pull-ring";
import { cn } from "~/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <PullRing className="logo-cord h-8 w-auto origin-top text-primary" />
      <span className="text-xl font-semibold tracking-[-0.02em]">yank</span>
    </span>
  );
}
