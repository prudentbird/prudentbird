import {
  Body,
  Button,
  Column,
  Container,
  Font,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  pixelBasedPreset,
  Row,
  Section,
  Tailwind,
  Text,
} from "react-email";

const SITE = "https://santa.prudentbird.com";
const STOCKING = `${SITE}/stocking`;
const ASSETS =
  process.env.NODE_ENV === "development" ? "/static" : `${SITE}/email`;

const DISPLAY =
  "'Funnel Display', 'Helvetica Neue', Helvetica, Arial, sans-serif";
const SANS = "'Funnel Sans', 'Helvetica Neue', Helvetica, Arial, sans-serif";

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
    <Html lang="en">
      <Tailwind
        config={{
          presets: [pixelBasedPreset],
          theme: {
            extend: {
              colors: {
                canvas: "#f4f5f2",
                tile: "#e9ece6",
                line: "#dde1da",
                ink: "#17211c",
                "ink-2": "#56625b",
                red: "#d61f33",
              },
            },
          },
        }}
      >
        <Head>
          <title>{giftsSwappedSubject(giftCount)}</title>
          <meta name="color-scheme" content="light" />
          <meta name="supported-color-schemes" content="light" />
          <Font
            fontFamily="Funnel Sans"
            fallbackFontFamily={["Helvetica", "Arial", "sans-serif"]}
            webFont={{
              url: "https://fonts.gstatic.com/s/funnelsans/v3/OpNfno8Dg9bX6Bsp3Wq69RB-VukSVv3aISFAlXm0eWVMvjmb7q3Z.woff2",
              format: "woff2",
            }}
          />
          <style>{`@font-face{font-family:'Funnel Display';font-style:normal;font-weight:600;mso-font-alt:'Arial';src:url(https://fonts.gstatic.com/s/funneldisplay/v3/B50bF7FGv37QNVWgE0ga--4PbZSRJXrOHcLHLoAYRGTnX89xA5XaFWru.woff2) format('woff2')}`}</style>
        </Head>
        <Body className="m-0 bg-canvas text-ink" style={{ fontFamily: SANS }}>
          <div
            style={{
              display: "none",
              overflow: "hidden",
              maxHeight: 0,
              maxWidth: 0,
              opacity: 0,
            }}
            data-skip-in-text
          >
            {one
              ? "It’s in your stocking, with the gift they picked."
              : "They’re in your stocking, with the gifts they picked."}
          </div>
          <Container className="mx-auto w-full max-w-[600px] px-5 pt-6 pb-10">
            <Text className="m-0">
              <Link
                href={SITE}
                className="text-[22px] leading-[32px] font-semibold tracking-[-0.5px] text-ink no-underline"
                style={{ fontFamily: DISPLAY }}
              >
                Santa
              </Link>
            </Text>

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
                : `You sent gifts on santa.prudentbird.com before Christmas. The swap has happened, and ${giftCount} from strangers are in your stocking, each with a note.`}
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
                    src={`${ASSETS}/present.png`}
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

            <Hr className="mt-8 mb-6 border-line" />

            <Text className="m-0 text-[13px] leading-[21px] text-ink-2">
              Sent by Prudent Bird, who makes Santa.
              <br />
              <Link href={`${SITE}/privacy`} className="text-ink-2 underline">
                Privacy
              </Link>
            </Text>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
}

GiftsSwapped.PreviewProps = {
  firstName: "Ada",
  giftCount: 1,
} satisfies GiftsSwappedProps;
