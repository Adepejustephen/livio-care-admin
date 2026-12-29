import type { Metadata } from "next";
import { sfPro } from './fonts'
import { API_BASE_URL } from "@/lib/apiUrl";
import ClientLayout from "./client-layout";
import "./globals.css";

export const metadata: Metadata = {
  title: "Livio Care ",
  description: "",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${sfPro.variable} font-sans antialiased`}
    >
      <head>
        {/* Connect while the page loads, so the first request does not wait for it */}
        <link rel="preconnect" href={new URL(API_BASE_URL).origin} crossOrigin="anonymous" />
      </head>
      <body className="font-sans">
        <ClientLayout>{children}</ClientLayout>
      </body>
    </html>
  );
}
