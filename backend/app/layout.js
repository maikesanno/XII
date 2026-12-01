export const metadata = {
  title: 'BeatVault',
  description: 'BeatVault backend & admin',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ru">
      <body style={{ margin: 0, background: '#0A0A10' }}>{children}</body>
    </html>
  );
}
