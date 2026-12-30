import {
  Button,
  Column,
  Heading,
  Hr,
  Img,
  Row,
  Section,
  Text,
} from "react-email";
import { DISPLAY, PRESENT, Shell, STOCKING } from "./_components/shell";

export type GiftsSwappedProps = {
  firstName?: string;
  giftCount?: number;
};

export function giftsSwappedSubject(giftCount = 1) {
  return giftCount === 1
    ? "The Santa swap is done: a stranger sent you a note"
    : "The Santa swap is done: strangers sent you notes";
}

export default function GiftsSwapped({
  firstName,
  giftCount = 1,
}: GiftsSwappedProps) {
  const one = giftCount === 1;
  const greeting = firstName ? `Hi ${firstName}.` : "Hi.";

  return (
    <Shell
      title={giftsSwappedSubject(giftCount)}
      preview={
        one
          ? "It’s in your stocking, with the gift they picked."
          : "They’re in your stocking, with the gifts they picked."
      }
    >
      <Heading
        className="mt-8 mb-0 text-[44px] leading-[46px] font-semibold tracking-[-1.5px]"
        style={{ fontFamily: DISPLAY }}
      >
        Your stocking is full.
      </Heading>
      <Text className="mt-4 mb-0 text-[18px] leading-[28px] text-ink-2">
        {greeting}{" "}
        {one
          ? "You sent a gift on santa.prudentbird.com before Christmas. The swap has happened, and a stranger’s gift is in your stocking, with the note they wrote you."
          : `You sent gifts on santa.prudentbird.com before Christmas. The swap has happened, and ${giftCount} gifts from strangers are in your stocking, each with a note.`}
      </Text>
      <Button
        href={STOCKING}
        className="mt-7 rounded-full bg-red px-7 py-4 text-[16px] leading-[20px] font-medium text-white"
      >
        See your stocking
      </Button>

      <Hr className="mt-10 mb-8 border-line" />

      <Section>
        <Row>
          <Column className="w-[88px] align-middle">
            <Img
              src={PRESENT}
              width="88"
              height="88"
              alt=""
              className="rounded-[20px] bg-tile"
            />
          </Column>
          <Column className="pl-5 align-middle">
            <Text className="m-0 text-[16px] leading-[25px]">
              {one
                ? "Wondering about the gift you sent? Your stocking shows whether it’s been opened yet."
                : "Wondering about the gifts you sent? Your stocking shows which ones have been opened."}
            </Text>
          </Column>
        </Row>
      </Section>
    </Shell>
  );
}

GiftsSwapped.PreviewProps = {
  firstName: "Ada",
  giftCount: 1,
} satisfies GiftsSwappedProps;
