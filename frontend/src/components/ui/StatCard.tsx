import { cn } from '@/lib/utils';
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  unit?: string;
  icon: LucideIcon;
  trend?: number;
  trendLabel?: string;
  color?: 'cyan' | 'purple' | 'orange' | 'green';
  delay?: number;
  className?: string;
}

const colorClasses = {
  cyan: 'from-stellar-cyan/20 to-stellar-blue/20 border-stellar-cyan/30',
  purple: 'from-stellar-purple/20 to-pink-500/20 border-stellar-purple/30',
  orange: 'from-stellar-orange/20 to-red-500/20 border-stellar-orange/30',
  green: 'from-stellar-green/20 to-emerald-500/20 border-stellar-green/30',
};

const iconColorClasses = {
  cyan: 'text-stellar-cyan',
  purple: 'text-stellar-purple',
  orange: 'text-stellar-orange',
  green: 'text-stellar-green',
};

export default function StatCard({
  title,
  value,
  unit,
  icon: Icon,
  trend,
  trendLabel,
  color = 'cyan',
  delay = 0,
  className,
}: StatCardProps) {
  return (
    <div 
      className={cn(
        'glass-card glass-card-hover p-6 animate-slide-up',
        colorClasses[color],
        className
      )}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-400 mb-2">{title}</p>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-bold text-white font-mono counter-animate">
              {value}
            </span>
            {unit && <span className="text-sm text-gray-500">{unit}</span>}
          </div>
        </div>
        <div className={cn(
          'w-12 h-12 rounded-xl bg-gradient-to-br flex items-center justify-center',
          colorClasses[color]
        )}>
          <Icon className={cn('w-6 h-6', iconColorClasses[color])} />
        </div>
      </div>

      {trend !== undefined && (
        <div className="mt-4 flex items-center gap-2">
          {trend >= 0 ? (
            <TrendingUp className="w-4 h-4 text-stellar-green" />
          ) : (
            <TrendingDown className="w-4 h-4 text-stellar-red" />
          )}
          <span className={cn(
            'text-sm font-medium',
            trend >= 0 ? 'text-stellar-green' : 'text-stellar-red'
          )}>
            {trend >= 0 ? '+' : ''}{trend.toFixed(2)}%
          </span>
          {trendLabel && <span className="text-xs text-gray-500">{trendLabel}</span>}
        </div>
      )}
    </div>
  );
}
