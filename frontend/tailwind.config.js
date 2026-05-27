/** @type {import('tailwindcss').Config} */
export default {
    darkMode: 'class',
    content: [
        "./index.html",
        "./src/**/*.{js,jsx,ts,tsx}",
    ],
    theme: {
        extend: {
            fontFamily: {
                sans: ['Inter', '-apple-system', 'SF Pro Display', 'sans-serif'],
                mono: ['JetBrains Mono', 'Menlo', 'monospace'],
            },
            colors: {
                cream: {
                    DEFAULT: 'var(--c-bg)',
                    light: 'var(--c-card)',
                    dark: 'color-mix(in srgb, var(--c-bg) 85%, #000 15%)',
                },
                teal: {
                    DEFAULT: 'var(--c-teal)',
                    foreground: '#FFFFFF',
                },
                steel: {
                    DEFAULT: 'var(--c-blue)',
                    foreground: '#FFFFFF',
                },
                coral: {
                    DEFAULT: 'var(--c-coral)',
                    foreground: '#FFFFFF',
                },
                ink: 'var(--c-ink)',
                muted: 'var(--c-muted)',
                border: 'var(--c-border)',
            },
            borderRadius: {
                card: '16px',
                btn: '10px',
            },
            spacing: {
                sidebar: '248px',
            },
            keyframes: {
                'fade-in': {
                    '0%': { opacity: '0', transform: 'translateY(8px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                },
                'slide-up': {
                    '0%': { opacity: '0', transform: 'translateY(16px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                },
                'timer-glow': {
                    '0%, 100%': { filter: 'drop-shadow(0 0 6px rgba(68,161,148,0.3))' },
                    '50%': { filter: 'drop-shadow(0 0 12px rgba(68,161,148,0.6))' },
                },
                'pulse-dot': {
                    '0%, 100%': { opacity: '1', transform: 'scale(1)' },
                    '50%': { opacity: '0.6', transform: 'scale(1.2)' },
                },
            },
            animation: {
                'fade-in': 'fade-in 0.3s ease-out',
                'slide-up': 'slide-up 0.3s ease-out',
                'timer-glow': 'timer-glow 3s ease-in-out infinite',
                'pulse-dot': 'pulse-dot 1.8s ease-in-out infinite',
            },
        },
    },
    plugins: [],
};
