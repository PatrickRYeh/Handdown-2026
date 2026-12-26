import type { MetadataRoute } from 'next';

// PWA manifest (PRD §9, plan Phase 7e). This is the whole v1 distribution
// story: no app store, just Add to Home Screen.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Handdown — Campus Marketplace',
    short_name: 'Handdown',
    description:
      'Buy, sell, and move second-hand goods safely within your campus community.',
    // Opening straight to the feed, not "/", so the installed app never shows
    // the redirect hop.
    start_url: '/campus',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#ffffff',
    theme_color: '#6222b1',
    categories: ['shopping', 'social'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
