import type { Metadata } from "next";
import { Albert_Sans, Bricolage_Grotesque } from "next/font/google";
import "./globals.css";

const body = Albert_Sans({
  variable: "--font-body",
  subsets: ["latin"],
});

const display = Bricolage_Grotesque({ variable: "--font-display", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "CRM Autônomo",
  description: "CRM com WhatsApp, IA e tabela de preços.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${body.variable} ${display.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
