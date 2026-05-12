import type { Metadata } from 'next';
import { Montserrat, Montserrat_Alternates } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import { KudosQueryProvider } from '@/lib/kudos-board/query-client';
import { ToastProvider } from '@/components/ui/toast';
import './globals.css';

const montserrat = Montserrat({
  variable: '--font-montserrat',
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '700'],
});

const montserratAlt = Montserrat_Alternates({
  variable: '--font-montserrat-alt',
  subsets: ['latin'],
  weight: ['700'],
});

export const metadata: Metadata = {
  title: 'Sun* Annual Awards 2025',
  description: 'Sign in to start your journey with Sun Annual Awards 2025.',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html
      lang={locale}
      className={`${montserrat.variable} ${montserratAlt.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <NextIntlClientProvider locale={locale} messages={messages}>
          <KudosQueryProvider>
            <ToastProvider>{children}</ToastProvider>
          </KudosQueryProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
