export default function Button({ children, className = '', type = 'button', ...props }) {
  return (
    <button type={type} className={`min-h-11 rounded-button bg-primary px-4 py-2 font-medium text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50 ${className}`} {...props}>
      {children}
    </button>
  );
}
