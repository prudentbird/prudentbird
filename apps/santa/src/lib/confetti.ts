import confetti from "canvas-confetti";

export function celebrate() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const colors = ["#c8323f", "#f3c44f", "#2f7d5b", "#ffffff"];
  void confetti({ particleCount: 90, spread: 75, origin: { y: 0.6 }, colors });
}
