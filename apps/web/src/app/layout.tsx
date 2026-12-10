import type { Metadata } from 'next';
import { DEFAULT_DESCRIPTION, OG_IMAGE, SITE, SITE_NAME } from '../seo';
import './globals.css';
import 'flag-icons/css/flag-icons.min.css';
import { LocaleProvider } from '../components/Locale';
import { AuthProvider } from '../components/AuthProvider';
import { PushPrompt } from '../components/PushPrompt';
import { I18nProvider } from '../components/I18n';
import { ChatProvider } from '../components/Chat';
import { CartProvider } from '../components/CartProvider';
import { WishlistProvider } from '../components/WishlistProvider';
import { MobileTabBar } from '../components/MobileTabBar';

export const metadata: Metadata = {
  title: 'Mwinda Market - La marketplace africaine',
  description: DEFAULT_DESCRIPTION,
  metadataBase: new URL(SITE),
  applicationName: SITE_NAME,
  // Vérification du domaine dans Meta Business.
  other: { 'facebook-domain-verification': '5riav490h1eiociwjk7yuewnumbl43' },
  openGraph: { type: 'website', siteName: SITE_NAME, locale: 'fr_FR', title: 'Mwinda Market - La marketplace africaine', description: DEFAULT_DESCRIPTION, images: [{ url: OG_IMAGE, alt: SITE_NAME }] },
  twitter: { card: 'summary_large_image', title: 'Mwinda Market - La marketplace africaine', description: DEFAULT_DESCRIPTION, images: [OG_IMAGE] },
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/images/brand/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/images/brand/favicon-16.png', sizes: '16x16', type: 'image/png' },
      { url: '/images/brand/favicon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: { url: '/images/brand/apple-touch-180.png', sizes: '180x180' },
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" translate="no" suppressHydrationWarning>
      <head>
        <meta name="google" content="notranslate" />
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" />
        <link
          href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700;800&family=DM+Mono:wght@400;500&family=DM+Sans:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body><I18nProvider><AuthProvider><PushPrompt /><LocaleProvider><ChatProvider><CartProvider><WishlistProvider>{children}<MobileTabBar /></WishlistProvider></CartProvider></ChatProvider></LocaleProvider></AuthProvider></I18nProvider></body>
    </html>
  );
}
