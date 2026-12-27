import localFont from 'next/font/local';

export const cairo = localFont({
  src: './fonts/Cairo.woff2',
  weight: '200 1000',
  style: 'normal',
  variable: '--font-cairo',
  display: 'swap',
});

export const inter = localFont({
  src: './fonts/Inter.woff2',
  weight: '100 900',
  style: 'normal',
  variable: '--font-inter',
  display: 'swap',
  preload: false,
});
