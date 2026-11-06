import "./globals.css";

export const metadata = { title: "EduPulse", description: "Study pattern analyzer" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
