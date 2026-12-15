import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Plus_Jakarta_Sans } from 'next/font/google';
import { createClient, hasSupabaseEnv } from '@/lib/supabase/server';
import './globals.css';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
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
      className={`${cormorant.variable} ${jakarta.variable} overflow-x-hidden`}
    >
      <body className="min-h-screen w-full overflow-x-hidden bg-[#FAF5EC] text-[#2B1810] antialiased royal-mandala-bg selection:bg-[#6B0F1A] selection:text-[#F3E5AB]">
        {children}
      </body>
    </html>
  );
}
