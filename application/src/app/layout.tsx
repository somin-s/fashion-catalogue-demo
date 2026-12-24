import type { Metadata } from "next";
import "./globals.css";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Providers from "@/components/layout/Providers";
import CoPilotPanelLoader from "@/components/copilot/CoPilotPanelLoader";

export const metadata: Metadata = {
  title: "Solène — Tell us where you're going.",
  description:
    "An editorial fashion brand with an AI stylist. Tell us the occasion, drop a look you love, and we'll dress you.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        <Providers>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <CoPilotPanelLoader />
        </Providers>
      </body>
    </html>
  );
}
