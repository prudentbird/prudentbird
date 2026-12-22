export type Gift = {
  id: string;
  name: string;
  /** One line shown on the card and inside the unwrapped gift. */
  blurb: string;
  /** Shown under the hero present when it opens on this gift. */
  peek: string;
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
    peek: "A lollipop! No licking. Tap to wrap it.",
    wrap: "#e2465b",
  },
  {
    id: "candy-cane",
    name: "Candy Cane",
    blurb: "Peppermint stripes, hooked on joy.",
    peek: "A candy cane! Tap to hook it back in.",
    wrap: "#d63b3b",
  },
  {
    id: "gingerbread",
    name: "Gingerbread Man",
    blurb: "Run, run, as fast as you can.",
    peek: "A gingerbread man! Tap before he runs.",
    wrap: "#b8733a",
  },
  {
    id: "hot-cocoa",
    name: "Hot Cocoa",
    blurb: "Warm hands, warmer heart.",
    peek: "Hot cocoa! Tap to keep it warm.",
    wrap: "#7a4a2e",
  },
  {
    id: "mittens",
    name: "Woolly Mittens",
    blurb: "For harmattan mornings.",
    peek: "Woolly mittens! Tap to tuck them in.",
    wrap: "#2f7d5b",
  },
  {
    id: "umbrella",
    name: "Umbrella",
    blurb: "Rain or shine, someone's got you covered.",
    peek: "An umbrella! Tap to fold it away.",
    wrap: "#3a5fb8",
  },
  {
    id: "snow-globe",
    name: "Snow Globe",
    blurb: "A little Lagos snow, finally.",
    peek: "A snow globe! Tap gently, it’s glass.",
    wrap: "#5b8fd6",
  },
  {
    id: "jumper",
    name: "Christmas Jumper",
    blurb: "Gloriously ugly, worn with pride.",
    peek: "A Christmas jumper! Tap to unsee it.",
    wrap: "#a2324a",
  },
  {
    id: "fairy-lights",
    name: "Fairy Lights",
    blurb: "Twinkle for the whole season.",
    peek: "Fairy lights! Tap to switch them off.",
    wrap: "#d4a32a",
  },
  {
    id: "bells",
    name: "Golden Bells",
    blurb: "Jingle all the way.",
    peek: "Golden bells! Tap to hush them.",
    wrap: "#c9962b",
  },
  {
    id: "reindeer",
    name: "Reindeer",
    blurb: "Fresh off Santa's sleigh team.",
    peek: "A reindeer! Tap before Santa notices.",
    wrap: "#6b4a33",
  },
  {
    id: "tree",
    name: "Christmas Tree",
    blurb: "The whole tree, baubles and all.",
    peek: "A whole tree! Tap to squeeze it back in.",
    wrap: "#1f6b45",
  },
];

const byId = new Map(GIFTS.map((gift) => [gift.id, gift]));

export function getGift(id: string): Gift | undefined {
  return byId.get(id);
}

/** The gift Santa himself leaves when the draw can't pair someone. */
export const SANTA_GIFT_ID = "lollipop";
