import type { Metadata } from 'next';
import { Cormorant_Garamond, Plus_Jakarta_Sans } from 'next/font/google';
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

export const metadata: Metadata = {
  title: 'Aarav & Ananya | Royal Wedding Celebration',
  description:
    'Join us in celebrating the wedding of Aarav & Ananya on January 31, 2027 in Udaipur, Rajasthan.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${cormorant.variable} ${jakarta.variable}`}>
      <body className="min-h-screen bg-[#FAF5EC] text-[#2B1810] antialiased royal-mandala-bg selection:bg-[#6B0F1A] selection:text-[#F3E5AB]">
        {children}
      </body>
    </html>
  );
}
