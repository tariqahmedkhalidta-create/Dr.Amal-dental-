import type { Metadata } from "next";
import "./globals.css";
import { dictionaries, getLocale } from "@/lib/i18n";
import { I18nProvider } from "@/components/providers";

export const metadata: Metadata = {
  title: "عيادة الدكتورة أمل الأمير لطب الأسنان | Dr. Amal Al-Amir Dental Clinic",
  description:
    "Dental clinic management system and CRM — appointments, patient records, dental chart, billing and WhatsApp campaigns.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const dict = dictionaries[locale];
  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700;800&family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&family=Inter:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <meta name="theme-color" content="#0d9488" />
      </head>
      <body className="min-h-screen antialiased">
        <I18nProvider locale={locale} dict={dict}>
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
