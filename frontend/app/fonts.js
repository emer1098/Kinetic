import localFont from 'next/font/local'

export const poppins = localFont({
  src: [
    { path: './fonts/poppins-400.woff2', weight: '400' },
    { path: './fonts/poppins-500.woff2', weight: '500' },
    { path: './fonts/poppins-600.woff2', weight: '600' },
    { path: './fonts/poppins-700.woff2', weight: '700' },
  ],
  display: 'swap',
  variable: '--font-poppins',
})

export const sourceSerif4 = localFont({
  src: './fonts/source-serif-4-italic.woff2',
  weight: '200 900',
  style: 'italic',
  display: 'swap',
  preload: false,
  adjustFontFallback: 'Times New Roman',
  variable: '--font-source-serif',
})
