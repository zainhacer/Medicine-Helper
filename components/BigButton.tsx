import React from 'react';

interface BigButtonProps {
  onClick?: () => void;
  label: string;
  icon?: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'danger' | 'fab';
  fullWidth?: boolean;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  className?: string;
}

const BigButton: React.FC<BigButtonProps> = ({ 
  onClick, 
  label, 
  icon, 
  variant = 'primary', 
  fullWidth = false,
  disabled = false,
  type = 'button',
  className = ''
}) => {
  
  // Base styles: Capsule shape (rounded-full), large text, smooth transitions
  const baseStyles = "flex items-center justify-center gap-4 py-6 px-10 rounded-full font-semibold text-xl md:text-2xl transition-all duration-300 active:scale-95 shadow-xl hover:shadow-2xl disabled:opacity-60 disabled:cursor-not-allowed";
  
  const variants = {
    // Soft Gold button with Indigo text (Primary Action)
    primary: "bg-gold-400 text-indigo-900 hover:bg-gold-500",
    
    // Transparent/Outline style for secondary actions
    secondary: "bg-white/10 text-white backdrop-blur-sm border border-white/20 hover:bg-white/20",
    
    // Red for Danger/Reset
    danger: "bg-red-500/90 text-white hover:bg-red-600",

    // Special FAB variant (Floating Action Button) - usually circle or large pill
    fab: "bg-gold-400 text-indigo-900 hover:bg-gold-500 fixed bottom-8 left-1/2 transform -translate-x-1/2 shadow-2xl z-50 py-6 px-12 md:px-16"
  };

  const widthClass = fullWidth ? 'w-full' : '';
  const finalVariant = variants[variant] || variants.primary;

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${baseStyles} ${finalVariant} ${widthClass} ${className}`}
      aria-label={label}
    >
      {icon && <div className="w-8 h-8 md:w-10 md:h-10">{icon}</div>}
      <span className="leading-none">{label}</span>
    </button>
  );
};

export default BigButton;