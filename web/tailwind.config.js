import uiPreset from '@config-studio/ui/tailwind-preset';

/** @type {import('tailwindcss').Config} */
export default {
  presets: [uiPreset],
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
    '../../config-studio-ui/src/**/*.{ts,tsx}',
    './node_modules/@config-studio/ui/dist/**/*.{js,mjs}',
  ],
  plugins: [],
};
