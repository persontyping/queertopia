import { Metadata, Viewport } from "next";
import GlobalHeader from "@/components/global-header";
import GlobalFooter from "@/components/global-footer";
import "./globals.css";

export const metadata: Metadata = {
  title: "community.dog",
  description: "meep, meep.",
  icons: {
    icon: "/ico/favicon.ico",
    apple: "/ico/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">

      <body className="flex min-h-screen flex-col">
   
          <GlobalHeader />
  
        <main className="flex-1">{children}</main>
        <GlobalFooter />
      </body>
    </html>
  );
}
