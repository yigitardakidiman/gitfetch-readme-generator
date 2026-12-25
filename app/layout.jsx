import './globals.css';
import SmoothScroll from '@/components/SmoothScroll';

const title = 'GitFetch - Terminal Neofetch Profile Cards for GitHub READMEs';
const description =
  'Create pixel-perfect Neofetch terminal profile cards for GitHub READMEs with live SVG API';

// The link preview image is app/opengraph-image.png.
export const metadata = {
  metadataBase: new URL('https://gitfetch.kidiman.com'),
  title,
  description,
  openGraph: { title, description, siteName: 'GitFetch', type: 'website' },
  twitter: { card: 'summary_large_image', title, description },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="antialiased font-mono bg-[#0d1117] text-[#c9d1d9] min-h-screen">
        <SmoothScroll>
          {children}
        </SmoothScroll>
      </body>
    </html>
  );
}
