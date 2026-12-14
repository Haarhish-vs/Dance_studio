import { Inter, Playfair_Display } from "next/font/google";
import InteractionLoadingIndicator from "@/components/shared/InteractionLoadingIndicator";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${playfairDisplay.variable}`}>
        <InteractionLoadingIndicator />
        {children}
      </body>
    </html>
  );
}