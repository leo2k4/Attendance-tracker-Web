export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#1E40AF',
        accent: '#10B981',
        surface: 'var(--surface)',
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        muted: 'var(--muted)',
        attendance: {
          present: '#10B981',
          absent: '#EF4444',
          late: '#F59E0B',
          pending: '#9CA3AF',
        },
      },
      fontFamily: { sans: ['Be Vietnam Pro', 'system-ui', 'sans-serif'] },
      borderRadius: { card: '8px', button: '6px', input: '4px' },
    },
  },
};
