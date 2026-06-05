import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BoxBrain — Pre-CAD Hardware Design Review",
  description:
    "Know if your hardware build works before opening CAD. Fit, power, PoE, battery, and thermal review for off-the-shelf assemblies.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
