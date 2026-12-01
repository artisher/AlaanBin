import type { Metadata, Viewport } from 'next'

// [device width (pt), device height (pt), pixel ratio, orientation, file]
const splash: [number, number, number, 'portrait' | 'landscape', string][] = [
  [440, 956, 3, 'portrait', 'apple-splash-1320x2868.png'], // iPhone 16 Pro Max, 17 Pro Max
  [440, 956, 3, 'landscape', 'apple-splash-2868x1320.png'], // iPhone 16 Pro Max, 17 Pro Max
  [420, 912, 3, 'portrait', 'apple-splash-1260x2736.png'], // iPhone Air
  [420, 912, 3, 'landscape', 'apple-splash-2736x1260.png'], // iPhone Air
  [402, 874, 3, 'portrait', 'apple-splash-1206x2622.png'], // iPhone 16 Pro, 17, 17 Pro
  [402, 874, 3, 'landscape', 'apple-splash-2622x1206.png'], // iPhone 16 Pro, 17, 17 Pro
  [430, 932, 3, 'portrait', 'apple-splash-1290x2796.png'], // iPhone 14 Pro Max, 15 Plus, 15 Pro Max, 16 Plus
  [430, 932, 3, 'landscape', 'apple-splash-2796x1290.png'], // iPhone 14 Pro Max, 15 Plus, 15 Pro Max, 16 Plus
  [393, 852, 3, 'portrait', 'apple-splash-1179x2556.png'], // iPhone 14 Pro, 15, 15 Pro, 16
  [393, 852, 3, 'landscape', 'apple-splash-2556x1179.png'], // iPhone 14 Pro, 15, 15 Pro, 16
  [428, 926, 3, 'portrait', 'apple-splash-1284x2778.png'], // iPhone 12 Pro Max, 13 Pro Max, 14 Plus
  [428, 926, 3, 'landscape', 'apple-splash-2778x1284.png'], // iPhone 12 Pro Max, 13 Pro Max, 14 Plus
  [390, 844, 3, 'portrait', 'apple-splash-1170x2532.png'], // iPhone 12, 12 Pro, 13, 13 Pro, 14, 16e
  [390, 844, 3, 'landscape', 'apple-splash-2532x1170.png'], // iPhone 12, 12 Pro, 13, 13 Pro, 14, 16e
  [375, 812, 3, 'portrait', 'apple-splash-1125x2436.png'], // iPhone X, XS, 11 Pro, 12 mini, 13 mini
  [375, 812, 3, 'landscape', 'apple-splash-2436x1125.png'], // iPhone X, XS, 11 Pro, 12 mini, 13 mini
  [414, 896, 3, 'portrait', 'apple-splash-1242x2688.png'], // iPhone XS Max, 11 Pro Max
  [414, 896, 3, 'landscape', 'apple-splash-2688x1242.png'], // iPhone XS Max, 11 Pro Max
  [414, 896, 2, 'portrait', 'apple-splash-828x1792.png'], // iPhone XR, 11
  [414, 896, 2, 'landscape', 'apple-splash-1792x828.png'], // iPhone XR, 11
  [414, 736, 3, 'portrait', 'apple-splash-1242x2208.png'], // iPhone 8 Plus
  [414, 736, 3, 'landscape', 'apple-splash-2208x1242.png'], // iPhone 8 Plus
  [375, 667, 2, 'portrait', 'apple-splash-750x1334.png'], // iPhone SE 2/3, 8
  [375, 667, 2, 'landscape', 'apple-splash-1334x750.png'], // iPhone SE 2/3, 8
  [1032, 1376, 2, 'portrait', 'apple-splash-2064x2752.png'], // iPad Pro 13 (M4)
  [1032, 1376, 2, 'landscape', 'apple-splash-2752x2064.png'], // iPad Pro 13 (M4)
  [1024, 1366, 2, 'portrait', 'apple-splash-2048x2732.png'], // iPad Pro 12.9, iPad Air 13
  [1024, 1366, 2, 'landscape', 'apple-splash-2732x2048.png'], // iPad Pro 12.9, iPad Air 13
  [834, 1210, 2, 'portrait', 'apple-splash-1668x2420.png'], // iPad Pro 11 (M4)
  [834, 1210, 2, 'landscape', 'apple-splash-2420x1668.png'], // iPad Pro 11 (M4)
  [834, 1194, 2, 'portrait', 'apple-splash-1668x2388.png'], // iPad Pro 11
  [834, 1194, 2, 'landscape', 'apple-splash-2388x1668.png'], // iPad Pro 11
  [820, 1180, 2, 'portrait', 'apple-splash-1640x2360.png'], // iPad Air 11, iPad 10/11
  [820, 1180, 2, 'landscape', 'apple-splash-2360x1640.png'], // iPad Air 11, iPad 10/11
  [834, 1112, 2, 'portrait', 'apple-splash-1668x2224.png'], // iPad Air 10.5
  [834, 1112, 2, 'landscape', 'apple-splash-2224x1668.png'], // iPad Air 10.5
  [810, 1080, 2, 'portrait', 'apple-splash-1620x2160.png'], // iPad 10.2
  [810, 1080, 2, 'landscape', 'apple-splash-2160x1620.png'], // iPad 10.2
  [768, 1024, 2, 'portrait', 'apple-splash-1536x2048.png'], // iPad mini 5, iPad 9.7
  [768, 1024, 2, 'landscape', 'apple-splash-2048x1536.png'], // iPad mini 5, iPad 9.7
  [744, 1133, 2, 'portrait', 'apple-splash-1488x2266.png'], // iPad mini 6/7
  [744, 1133, 2, 'landscape', 'apple-splash-2266x1488.png'], // iPad mini 6/7
]

export const pwaMetadata: Metadata = {
  applicationName: 'Alan Bin',
  appleWebApp: {
    capable: true,
    title: 'Alan Bin',
    statusBarStyle: 'black',
    startupImage: splash.map(([w, h, dpr, orientation, file]) => ({
      url: `/splash/${file}`,
      media: `screen and (device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${dpr}) and (orientation: ${orientation})`,
    })),
  },
  other: { 'apple-mobile-web-app-capable': 'yes' },
}

export const pwaViewport: Viewport = {
  themeColor: '#0b0f0d',
}
