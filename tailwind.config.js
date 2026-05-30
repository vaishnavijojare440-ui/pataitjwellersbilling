/** @type {import('tailwindcss').Config} */
export default {
    content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
    darkMode: 'class',
    theme: {
        extend: {
            colors: {
                gold: {
                    50: '#fff9e6',
                    100: '#fff3cc',
                    200: '#ffe799',
                    300: '#ffdb66',
                    400: '#ffcf33',
                    500: '#d4a017',
                    600: '#b8860b',
                    700: '#8b6914',
                    800: '#6b4f0a',
                    900: '#4a3607',
                    950: '#2c1f04',
                },
                luxury: {
                    black: '#0a0a0a',
                    dark: '#1a1a1a',
                    card: '#1e1e1e',
                    border: '#2a2a2a',
                    surface: '#252525',
                    muted: '#888888',
                },
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', 'sans-serif'],
                display: ['Playfair Display', 'Georgia', 'serif'],
            },
            backgroundImage: {
                'gold-gradient': 'linear-gradient(135deg, #b8860b, #d4a017, #8b6914)',
                'luxury-gradient': 'linear-gradient(180deg, #0a0a0a, #1a1a1a)',
                'card-gradient': 'linear-gradient(145deg, rgba(184,134,11,0.1), rgba(26,26,26,0.8))',
            },
            boxShadow: {
                'gold': '0 4px 20px rgba(184,134,11,0.3)',
                'gold-lg': '0 8px 40px rgba(184,134,11,0.2)',
                'luxury': '0 4px 20px rgba(0,0,0,0.5)',
                'card': '0 2px 10px rgba(0,0,0,0.3)',
            },
            animation: {
                'pulse-gold': 'pulseGold 2s infinite',
                'slide-up': 'slideUp 0.3s ease-out',
                'fade-in': 'fadeIn 0.4s ease-out',
                'shimmer': 'shimmer 2s infinite',
            },
            keyframes: {
                pulseGold: {
                    '0%, 100%': { opacity: 1 },
                    '50%': { opacity: 0.6 },
                },
                slideUp: {
                    '0%': { transform: 'translateY(10px)', opacity: 0 },
                    '100%': { transform: 'translateY(0)', opacity: 1 },
                },
                fadeIn: {
                    '0%': { opacity: 0 },
                    '100%': { opacity: 1 },
                },
                shimmer: {
                    '0%': { backgroundPosition: '-200% 0' },
                    '100%': { backgroundPosition: '200% 0' },
                },
            },
        },
    },
    plugins: [],
};