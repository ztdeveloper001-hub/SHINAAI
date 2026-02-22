import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
});

export const metadata: Metadata = {
  title: 'SHINAAI - Shina Language OCR & Knowledge Platform',
  description: 'Production-ready multilingual OCR + AI knowledge platform for Shina language.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable}`}>
      <body className="font-sans antialiased bg-[#050505]" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
