import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "Astra Local — App de Estudio",
  description:
    "Preparación de exámenes con rutas estructuradas, textos inteligentes, flashcards SM-2, quizzes y simulacros.",
};

export const viewport: Viewport = {
  themeColor: "#F5F5F7",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-[#F5F5F7] font-sans text-[#141416] antialiased selection:bg-[#2B4EFF]/15 selection:text-[#2B4EFF]">
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            className:
              "!rounded-2xl !border !border-black/[0.06] !bg-white/95 !text-[#141416] !shadow-lg !backdrop-blur-md",
          }}
        />
      </body>
    </html>
  );
}
