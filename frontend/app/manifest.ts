import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'الان بین',
    short_name: 'الان بین',
    description: 'فیلم، سریال و پخش زنده‌ی شبکه‌های ایرانی و خارجی',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#0b0f0d',
    theme_color: '#0b0f0d',
    lang: 'fa',
    dir: 'rtl',
    categories: ['entertainment'],
    icons: [
      ...[48, 72, 96, 128, 144, 152, 192, 256, 384, 512].map((size) => ({
        src: `/icons/icon-${size}.png`,
        sizes: `${size}x${size}`,
        type: 'image/png',
        purpose: 'any' as const,
      })),
      { src: '/icons/maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
