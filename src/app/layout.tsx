import type { Metadata, Viewport } from 'next';
import { Analytics } from "@vercel/analytics/next";
import './globals.css';

const productionHost = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL;
const normalizedProductionUrl = productionHost
  ? productionHost.startsWith('http')
    ? productionHost
    : `https://${productionHost}`
  : 'https://localhost:3000';
const productionUrl = new URL(normalizedProductionUrl);
const description = "A little universe made just for Shriya, filled with stars, surprises and a few things worth discovering.";

export const metadata: Metadata = {
  title: "Shriya's Little Universe",
  description,
  metadataBase: productionUrl,
  openGraph: {
    title: "Shriya's Little Universe",
    description,
    type: 'website',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: "Shriya's Little Universe — a tiny universe of stars and wonder" }],
  },
  twitter: {
    card: 'summary_large_image',
    title: "Shriya's Little Universe",
    description,
    images: [{ url: '/opengraph-image', alt: "Shriya's Little Universe — a tiny universe of stars and wonder" }],
  },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#070812' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}<Analytics /></body></html>;
}
