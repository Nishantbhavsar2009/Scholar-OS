/** @type {import('tailwindcss').Config} */
export default {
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
                    DEFAULT: '#F4F0E4',
                    light: '#F9F7F2',
                    dark: '#EBE7DB',
                },
                teal: {
                    DEFAULT: '#44A194',
                    foreground: '#FFFFFF',
                },
                steel: {
                    DEFAULT: '#537D96',
                    foreground: '#FFFFFF',
                },
                coral: {
                    DEFAULT: '#EC8F8D',
                    foreground: '#FFFFFF',
                },
                ink: '#132A2F',
                muted: '#64748B',
                border: 'rgba(83, 125, 150, 0.2)',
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
