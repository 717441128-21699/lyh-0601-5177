import { cn } from '@/lib/utils';

interface ProgressBarProps {
  value: number;
  max?: number;
  color?: string;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

export default function ProgressBar({ 
  value, 
  max = 100, 
  color = 'from-stellar-cyan to-stellar-blue',
  size = 'md',
  showLabel = false,
  className 
}: ProgressBarProps) {
  const percentage = Math.min(100, Math.max(0, (value / max) * 100));
  
  const heightClass = {
    sm: 'h-1',
    md: 'h-1.5',
    lg: 'h-2.5',
  }[size];

  return (
    <div className={cn('w-full', className)}>
      <div className={cn('progress-bar', heightClass)}>
        <div 
          className={cn('progress-fill bg-gradient-to-r', color)}
          style={{ width: `${percentage}%` }}
        />
      </div>
      {showLabel && (
        <span className="text-xs text-gray-500 mt-1 block">
          {percentage.toFixed(1)}%
        </span>
      )}
    </div>
  );
}
