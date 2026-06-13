export const metadata = {
  title: "JiakBeng — turn any kitchen into a storefront in 60s",
  description: "Snap your menu. Get a live food storefront. No hardware, no setup.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        {/* Tailwind Play CDN — zero-config styling for the hackathon demo */}
        <script src="https://cdn.tailwindcss.com" />
      </head>
      <body className="bg-neutral-50 text-neutral-900 antialiased">{children}</body>
    </html>
  );
}
