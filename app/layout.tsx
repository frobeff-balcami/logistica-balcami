import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Logística Balcami',
  description: 'App operativa para tareas, desvíos y faltantes',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
