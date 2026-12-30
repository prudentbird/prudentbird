import {
  Body,
  Container,
  Font,
  Head,
  Hr,
  Html,
  Link,
  pixelBasedPreset,
  Tailwind,
  Text,
} from "react-email";
import type { ReactNode } from "react";

const SITE = "https://santa.prudentbird.com";
const SANS = "'Funnel Sans', 'Helvetica Neue', Helvetica, Arial, sans-serif";

export const DISPLAY =
  "'Funnel Display', 'Helvetica Neue', Helvetica, Arial, sans-serif";
export const STOCKING = `${SITE}/stocking`;
export const PRESENT =
  process.env.NODE_ENV === "development"
    ? "/static/present.png"
    : `${SITE}/email/present.png`;

export function Shell({
  title,
  preview,
  children,
}: {
  title: string;
  preview: string;
  children: ReactNode;
}) {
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
          <title>{title}</title>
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
            {preview}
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

            {children}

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
