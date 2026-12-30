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

export type PersonalGiftProps = {
  name: string;
};

export function personalGiftSubject(name: string) {
  return `${name}, Prudent Bird has a special gift for you`;
}

export default function PersonalGift({ name }: PersonalGiftProps) {
  return (
    <Shell
      title={personalGiftSubject(name)}
      preview="I picked it myself, and there’s a note with it."
    >
      <Heading
        className="mt-8 mb-0 text-[40px] leading-[43px] font-semibold tracking-[-1.4px]"
        style={{ fontFamily: DISPLAY }}
      >
        Prudent Bird has a special gift for you.
      </Heading>
      <Text className="mt-4 mb-0 text-[18px] leading-[28px] text-ink-2">
        Hi {name}. I made a little Christmas gift swap called Santa, and I’ve
        put something in it just for you. I picked it myself and wrote you a
        note to go with it.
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
              It’s wrapped until you open it. Sign in with the Google account
              this email was sent to.
            </Text>
          </Column>
        </Row>
      </Section>
    </Shell>
  );
}

PersonalGift.PreviewProps = {
  name: "Ada",
} satisfies PersonalGiftProps;
