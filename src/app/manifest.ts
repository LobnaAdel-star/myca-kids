import type { MetadataRoute } from 'next';

// A manifest is what lets a phone install the site to the home screen with the right name,
// colours and icon instead of a browser shortcut.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'My Communication Academy',
    short_name: 'My Communication',
    description: 'دورات ومعسكرات في هندسة الاتصالات والشبكات، بشهادات معتمدة.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    lang: 'ar',
    dir: 'rtl',
    background_color: '#ffffff',
    theme_color: '#06132f',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  };
}
