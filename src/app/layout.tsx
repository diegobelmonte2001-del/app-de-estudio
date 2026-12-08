import type { ReactNode } from "react";
import "./globals.css";

export const metadata = {
  title: "Starter Web Fullstack",
  description: "Base limpia Next.js 15 + React 19 + Tailwind CSS v4 + Supabase SSR",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-zinc-50 font-sans text-zinc-900 antialiased">
        {children}
      </body>
    </html>
  );
}
