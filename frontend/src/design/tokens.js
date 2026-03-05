/**
 * Scholar OS Design Tokens
 * Extracted from design_guidelines.json — source of truth for theming.
 * Use these tokens in JS when Tailwind classes aren't sufficient.
 */

export const tokens = {
    colors: {
        background: '#F4F0E4',
        card: '#F9F7F2',
        primary: '#44A194',       // teal
        secondary: '#537D96',     // steel blue
        accent: '#EC8F8D',        // coral
        ink: '#132A2F',           // primary text — NEVER pure black
        muted: '#64748B',         // secondary text
        mutedBg: '#EBE7DB',       // muted background
        border: 'rgba(83, 125, 150, 0.2)',
        white: '#FFFFFF',
    },
    radius: {
        card: '16px',
        button: '10px',
        default: '12px',
    },
    spacing: {
        sidebarWidth: '248px',
        containerPadding: { sm: '16px', md: '32px', lg: '48px' },
        sectionGap: { sm: '24px', md: '32px' },
        itemGap: { sm: '12px', md: '16px' },
    },
    typography: {
        fontFamily: {
            sans: 'Inter, -apple-system, SF Pro Display, sans-serif',
            mono: 'JetBrains Mono, Menlo, monospace',
        },
    },
    motion: {
        fast: '150ms',
        normal: '300ms',
        slow: '500ms',
        easing: 'ease-out',
    },
    priority: {
        high: '#EC8F8D',    // coral
        medium: '#537D96',  // steel blue
        low: '#44A194',     // teal
    },
};

export default tokens;
