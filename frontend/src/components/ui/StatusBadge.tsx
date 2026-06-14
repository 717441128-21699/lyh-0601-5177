import { cn } from '@/lib/utils';
import { TaskStatus, TASK_STATUS_LABELS, TASK_STATUS_COLORS } from '@/types';

interface StatusBadgeProps {
  status: TaskStatus | string;
  showPulse?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

export default function StatusBadge({ status, showPulse = false, size = 'md', className }: StatusBadgeProps) {
  const label = TASK_STATUS_LABELS[status as TaskStatus] || status;
  const colorClass = TASK_STATUS_COLORS[status as TaskStatus] || 'bg-gray-500/20 text-gray-400';
  
  const isActive = [
    TaskStatus.MODEL_BUILDING,
    TaskStatus.FREQUENCY_CALCULATION,
    TaskStatus.PATTERN_RECOGNITION,
    TaskStatus.STRUCTURE_INVERSION,
  ].includes(status as TaskStatus);

  return (
    <span className={cn(
      'status-badge',
      colorClass,
      size === 'sm' && 'text-xs px-2 py-0.5',
      showPulse && isActive && 'status-pulse',
      className
    )}>
      {isActive && showPulse && (
        <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5 animate-pulse"></span>
      )}
      {label}
    </span>
  );
}
