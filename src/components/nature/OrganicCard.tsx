import type { ReactNode } from 'react';
import { LeafSilhouette } from './LeafShapes';

interface OrganicCardProps {
  children: ReactNode;
  className?: string;
  selected?: boolean;
  onClick?: () => void;
  showLeaf?: boolean;
}

export function OrganicCard({
  children,
  className = '',
  selected = false,
  onClick,
  showLeaf = true,
}: OrganicCardProps) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`group relative overflow-hidden rounded-3xl border transition-all duration-300 text-left ${
        selected
          ? 'border-[#65A765] bg-gradient-to-br from-[#F7F5EA] to-[#DCE8D5]/60 shadow-md scale-[0.995]'
          : 'border-[#DCE8D5] bg-white/95 hover:-translate-y-1 hover:shadow-lg hover:border-[#65A765]/70 hover:bg-gradient-to-br hover:from-white hover:to-[#DCE8D5]/25'
      } ${className}`}
    >
      {/* Subtle sunlight reflection sweep */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-10 -top-24 h-32 rotate-12 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"
      />
      {showLeaf && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-3 -right-3 w-12 h-12 opacity-15 group-hover:opacity-35 group-hover:rotate-12 transition-all duration-500"
        >
          <LeafSilhouette variant={0} color="#245A3B" className="w-full h-full" />
        </span>
      )}
      <div className="relative z-10">{children}</div>
    </Tag>
  );
}
