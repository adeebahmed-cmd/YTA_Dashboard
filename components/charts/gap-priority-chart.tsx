'use client';

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

interface GapPriorityChartProps {
  data: Array<{
    category: string;
    notAccessiblePercent: number;
    notAccessible: number;
    assessed: number;
  }>;
  onSelectCategory: (category: string | null) => void;
}

export function GapPriorityChart({ data, onSelectCategory }: GapPriorityChartProps) {
  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={data} layout="vertical" margin={{ top: 12, right: 10, left: 20, bottom: 12 }}>
          <CartesianGrid horizontal={false} stroke="#d9e6e2" />
          <XAxis type="number" tickLine={false} axisLine={false} domain={[0, 100]} />
          <YAxis type="category" dataKey="category" width={110} tickLine={false} axisLine={false} />
          <Tooltip
            formatter={(value) => [`${value}%`, 'Not accessible']}
            labelFormatter={(label, payload) => {
              const item = payload?.[0]?.payload as GapPriorityChartProps['data'][number] | undefined;
              return `${label}${item ? ` · ${item.notAccessible} issues across ${item.assessed} assessed values` : ''}`;
            }}
          />
          <Bar dataKey="notAccessiblePercent" fill="#ae2012" radius={[0, 10, 10, 0]} onClick={(payload) => onSelectCategory(payload.category)} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
