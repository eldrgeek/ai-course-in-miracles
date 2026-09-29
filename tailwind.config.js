/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Swap these three for your app's own brand tokens when you fork this
        // template. Every UI-standard component (Tooltip, Toast, HostPair,
        // AdminFeedbackQueue) reads these instead of hardcoded hex, so a
        // rebrand is a one-file edit.
        'soma-ink': '#0f1222',
        'soma-panel': '#171b2e',
        'soma-accent': '#7c5cff',
      },
    },
  },
  plugins: [],
};
