import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Аудит эффективности бизнеса | AI Automation Agency",
  description: "Диагностика бизнес-процессов, выявление потерь и точек автоматизации",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" className="dark">
      <body className="min-h-screen bg-background font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
