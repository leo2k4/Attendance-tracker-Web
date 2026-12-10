export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#1E40AF',
        accent: '#10B981',
        surface: '#FFFFFF',
        background: '#F5F7FA',
        foreground: '#1F2937',
        muted: '#6B7280',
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
