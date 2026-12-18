import './globals.css';

export const metadata = { title: 'The Day You Were Born' };

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}