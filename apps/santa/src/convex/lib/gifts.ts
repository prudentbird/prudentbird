export type Gift = {
  id: string;
  name: string;
  /** Price in naira. */
  price: number;
  emoji: string;
  /** One line shown on the card and inside the unwrapped gift. */
  blurb: string;
  /** Wrapping paper colour, as a CSS colour. */
  wrap: string;
};

export const MIN_PRICE = 2_000;
export const MAX_PRICE = 20_000;
export const NOTE_MAX = 280;

/**
 * Charged on top of each gift. It pays Paystack's card and transfer fees and
 * covers the gifts Santa gives himself; the recipient gets the full gift price.
 */
export const SERVICE_FEE_RATE = 0.1;

export function serviceFee(price: number): number {
  return Math.round(price * SERVICE_FEE_RATE);
}

export const GIFTS: readonly Gift[] = [
  {
    id: "lollipop",
    name: "Lollipop",
    price: 2_000,
    emoji: "🍭",
    blurb: "A swirl of sugar for a sweet Christmas.",
    wrap: "#e2465b",
  },
  {
    id: "candy-cane",
    name: "Candy Cane",
    price: 2_000,
    emoji: "🍬",
    blurb: "Peppermint stripes, hooked on joy.",
    wrap: "#d63b3b",
  },
  {
    id: "gingerbread",
    name: "Gingerbread Man",
    price: 3_000,
    emoji: "🍪",
    blurb: "Run, run, as fast as you can.",
    wrap: "#b8733a",
  },
  {
    id: "hot-cocoa",
    name: "Hot Cocoa",
    price: 3_500,
    emoji: "☕",
    blurb: "Warm hands, warmer heart.",
    wrap: "#7a4a2e",
  },
  {
    id: "mittens",
    name: "Woolly Mittens",
    price: 5_000,
    emoji: "🧤",
    blurb: "For harmattan mornings.",
    wrap: "#2f7d5b",
  },
  {
    id: "umbrella",
    name: "Umbrella",
    price: 6_000,
    emoji: "☂️",
    blurb: "Rain or shine, someone's got you covered.",
    wrap: "#3a5fb8",
  },
  {
    id: "snow-globe",
    name: "Snow Globe",
    price: 7_500,
    emoji: "🔮",
    blurb: "A little Lagos snow, finally.",
    wrap: "#5b8fd6",
  },
  {
    id: "jumper",
    name: "Christmas Jumper",
    price: 9_000,
    emoji: "🧶",
    blurb: "Gloriously ugly, worn with pride.",
    wrap: "#a2324a",
  },
  {
    id: "teddy",
    name: "Teddy Bear",
    price: 10_000,
    emoji: "🧸",
    blurb: "A hug that never lets go.",
    wrap: "#c98a4b",
  },
  {
    id: "fairy-lights",
    name: "Fairy Lights",
    price: 12_000,
    emoji: "✨",
    blurb: "Twinkle for the whole season.",
    wrap: "#d4a32a",
  },
  {
    id: "bells",
    name: "Golden Bells",
    price: 15_000,
    emoji: "🔔",
    blurb: "Jingle all the way.",
    wrap: "#c9962b",
  },
  {
    id: "reindeer",
    name: "Reindeer",
    price: 18_000,
    emoji: "🦌",
    blurb: "Fresh off Santa's sleigh team.",
    wrap: "#6b4a33",
  },
  {
    id: "tree",
    name: "Christmas Tree",
    price: 20_000,
    emoji: "🎄",
    blurb: "The whole tree, baubles and all.",
    wrap: "#1f6b45",
  },
];

const byId = new Map(GIFTS.map((gift) => [gift.id, gift]));

export function getGift(id: string): Gift | undefined {
  return byId.get(id);
}

/**
 * The gift Santa himself leaves when the draw can't pair someone. It's paid
 * from service fees, so it's the cheapest one.
 */
export const SANTA_GIFT_ID = "lollipop";

export function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString("en-NG")}`;
}
