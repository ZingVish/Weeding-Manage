import type { Metadata, Viewport } from 'next';
import {
  Cormorant_Garamond,
  Great_Vibes,
  Plus_Jakarta_Sans,
} from 'next/font/google';
import { LanguageProvider } from '@/lib/i18n/LanguageContext';
import { createClient, hasSupabaseEnv } from '@/lib/supabase/server';
import './globals.css';

const greatVibes = Great_Vibes({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-script',
  display: 'swap',
});

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export async function generateMetadata(): Promise<Metadata> {
  let coupleNames = 'Wedding Celebration';
  let venueCity = '';

  if (hasSupabaseEnv()) {
    try {
      const supabase = await createClient();
      const { data } = await supabase
        .from('wedding_settings')
        .select('couple_names, venue_city')
        .eq('id', 1)
        .maybeSingle();

      if (data?.couple_names) coupleNames = data.couple_names;
      if (data?.venue_city) venueCity = data.venue_city;
    } catch {
      // Use neutral fallback
    }
  }

  return {
    title: `${coupleNames} | Wedding Celebration`,
    description: venueCity
      ? `Join us in celebrating the wedding of ${coupleNames} in ${venueCity}.`
      : `Join us in celebrating the wedding of ${coupleNames}.`,
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${greatVibes.variable} ${cormorant.variable} ${jakarta.variable} overflow-x-hidden scroll-smooth`}
    >
      <body className="min-h-screen w-full overflow-x-hidden bg-[#FDFBF4] text-[#3D3A34] antialiased selection:bg-[#183D32] selection:text-[#EFE4BE]">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
