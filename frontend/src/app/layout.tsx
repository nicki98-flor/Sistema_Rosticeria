import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Broaster Express | Sistema de Gestión',
  description: 'Sistema web para punto de venta, inventario y gestión comercial de Broaster Express.',
  icons: { icon: '/logo-broaster.png', shortcut: '/logo-broaster.png', apple: '/logo-broaster.png' },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className="h-full bg-[#FFF1DF]">
      <body className="h-full text-[#4B2118] antialiased flex flex-col font-sans selection:bg-[#E21B19] selection:text-[#C91019]">
        {children}
      </body>
    </html>
  );
}
