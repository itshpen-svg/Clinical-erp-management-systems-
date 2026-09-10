import { IBM_Plex_Sans } from 'next/font/google';
import './globals.css';
import { Providers } from './providers';

const plexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
});

export const metadata = {
  title: 'Clinic ERP',
  description: 'Medium clinic ERP system',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={plexSans.variable}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
