export type Gift = {
  id: string;
  name: string;
  /** One line shown on the card and inside the unwrapped gift. */
  blurb: string;
  /** Wrapping paper colour, as a CSS colour. */
  wrap: string;
};

/** Each gift sent is also one to receive, so this caps both. */
export const MAX_PER_PERSON = 3;

export const GIFTS: readonly Gift[] = [
  {
    id: "lollipop",
    name: "Lollipop",
    blurb: "A swirl of sugar for a sweet Christmas.",
    wrap: "#e2465b",
  },
  {
    id: "candy-cane",
    name: "Candy Cane",
    blurb: "Peppermint stripes, hooked on joy.",
    wrap: "#d63b3b",
  },
  {
    id: "gingerbread",
    name: "Gingerbread Man",
    blurb: "Run, run, as fast as you can.",
    wrap: "#b8733a",
  },
  {
    id: "hot-cocoa",
    name: "Hot Cocoa",
    blurb: "Warm hands, warmer heart.",
    wrap: "#7a4a2e",
  },
  {
    id: "mittens",
    name: "Woolly Mittens",
    blurb: "For harmattan mornings.",
    wrap: "#2f7d5b",
  },
  {
    id: "umbrella",
    name: "Umbrella",
    blurb: "Rain or shine, someone's got you covered.",
    wrap: "#3a5fb8",
  },
  {
    id: "snow-globe",
    name: "Snow Globe",
    blurb: "A little Lagos snow, finally.",
    wrap: "#5b8fd6",
  },
  {
    id: "jumper",
    name: "Christmas Jumper",
    blurb: "Gloriously ugly, worn with pride.",
    wrap: "#a2324a",
  },
  {
    id: "fairy-lights",
    name: "Fairy Lights",
    blurb: "Twinkle for the whole season.",
    wrap: "#d4a32a",
  },
  {
    id: "bells",
    name: "Golden Bells",
    blurb: "Jingle all the way.",
    wrap: "#c9962b",
  },
  {
    id: "reindeer",
    name: "Reindeer",
    blurb: "Fresh off Santa's sleigh team.",
    wrap: "#6b4a33",
  },
  {
    id: "tree",
    name: "Christmas Tree",
    blurb: "The whole tree, baubles and all.",
    wrap: "#1f6b45",
  },
];

const byId = new Map(GIFTS.map((gift) => [gift.id, gift]));

export function getGift(id: string): Gift | undefined {
  return byId.get(id);
}

/** The gift Santa himself leaves when the draw can't pair someone. */
export const SANTA_GIFT_ID = "lollipop";
