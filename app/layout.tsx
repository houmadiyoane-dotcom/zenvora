import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ZENVORA — Le cinéma commence ici',
  description: 'Découvre des films, leurs fiches et leurs bandes-annonces. Gratuitement.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr"><body>{children}</body></html>;
}
