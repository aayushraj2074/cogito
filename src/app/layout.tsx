import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { Toaster } from '@/components/ui/toaster';
import { GradientBackground } from '@/components/gradient-background';
import { FirebaseClientProvider } from '@/firebase';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'Cogito Diary',
  description: 'Your modern, privacy-first diary.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className={`${inter.variable} font-sans antialiased h-full`}>
        <FirebaseClientProvider>
          <GradientBackground />
          {children}
          <Toaster />
        </FirebaseClientProvider>
      </body>
    </html>
  );
}
