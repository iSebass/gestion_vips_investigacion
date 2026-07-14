import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';

interface MetricCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: string;
  trendUp?: boolean;
}

export function MetricCard({ title, value, icon, trend, trendUp }: MetricCardProps) {
  return (
    <Card className="overflow-hidden group hover:border-primary/50 transition-colors duration-300">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-slate-500 dark:text-slate-300">
          {title}
        </CardTitle>
        <div className="text-xl opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all duration-300">
          {icon}
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold text-[var(--color-foreground)]">{value}</div>
        {trend && (
          <p className={`text-xs mt-2 font-medium flex items-center gap-1 ${
            trendUp ? 'text-emerald-500 dark:text-emerald-400' : trendUp === false ? 'text-rose-500 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'
          }`}>
            {trendUp !== undefined && (
              <span>{trendUp ? '↑' : '↓'}</span>
            )}
            {trend}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
