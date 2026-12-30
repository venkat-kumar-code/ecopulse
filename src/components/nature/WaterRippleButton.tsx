import { useState, type ButtonHTMLAttributes, type MouseEvent, type ReactNode } from 'react';
import { useReducedMotion } from '../../config/animations';

interface Ripple {
  id: number;
  x: number;
  y: number;
  size: number;
}

interface WaterRippleButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  rippleColor?: string;
}

export function WaterRippleButton({
  children,
  className = '',
  variant = 'primary',
  rippleColor = 'rgba(184, 220, 232, 0.55)',
  onClick,
  disabled,
  ...props
}: WaterRippleButtonProps) {
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const reduced = useReducedMotion();

  const variantClasses: Record<string, string> = {
    primary: 'bg-[#245A3B] text-white hover:bg-[#163D2B] shadow-sm hover:shadow-md',
    secondary: 'bg-[#B9D9A8] text-[#163D2B] hover:bg-[#DCE8D5] shadow-sm',
    outline: 'border border-[#DCE8D5] bg-white/80 text-[#163D2B] hover:border-[#65A765] hover:bg-[#F7F5EA]',
    ghost: 'bg-transparent text-[#163D2B] hover:bg-[#DCE8D5]/50',
  };

  function handleClick(e: MouseEvent<HTMLButtonElement>) {
    if (!disabled && !reduced) {
      const rect = e.currentTarget.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const x = e.clientX ? e.clientX - rect.left : rect.width / 2;
      const y = e.clientY ? e.clientY - rect.top : rect.height / 2;
      const id = Date.now() + Math.random();
      setRipples((prev) => [...prev.slice(-3), { id, x, y, size }]);
      setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 680);
    }
    // Never delay the actual button action
    onClick?.(e);
  }

  return (
    <button
      {...props}
      disabled={disabled}
      onClick={handleClick}
      className={`relative overflow-hidden transition-all duration-200 active:scale-[0.98] disabled:opacity-55 disabled:cursor-not-allowed ${variantClasses[variant]} ${className}`}
    >
      <span className="relative z-10 inline-flex items-center justify-center gap-2">{children}</span>
      {ripples.map((r) => (
        <span
          key={r.id}
          aria-hidden="true"
          className="water-ripple-circle pointer-events-none absolute rounded-full"
          style={{
            left: r.x,
            top: r.y,
            width: r.size,
            height: r.size,
            background: `radial-gradient(circle, ${rippleColor} 0%, transparent 72%)`,
          }}
        />
      ))}
    </button>
  );
}
