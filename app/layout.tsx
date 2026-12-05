// Placeholder shell – Yasith owns the frontend and will replace this.
export const metadata = { title: "Parcel.exe", description: "Every parcel, pre-cleared." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
