import type { Metadata } from "next";
import { Fredoka } from "next/font/google";
import "./globals.css";
import ConvexClientProvider from "./ConvexClientProvider";
import GrainOverlay from "@/components/ui/GrainOverlay";

const fredoka = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Loopi — Visual Agentic AI Studio for Kids",
  description:
    "Snap together toy blocks and watch your AI buddy play on a 2D board.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${fredoka.variable} antialiased`}>
        <ConvexClientProvider>{children}</ConvexClientProvider>
        <GrainOverlay />
      </body>
    </html>
  );
}
