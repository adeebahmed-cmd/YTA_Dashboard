'use client';

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

interface CategoryBreakdownChartProps {
  data: Array<{
    category: string;
    accessible: number;
    notAccessible: number;
    assessed: number;
  }>;
  onSelectCategory: (category: string | null) => void;
}

export function CategoryBreakdownChart({ data, onSelectCategory }: CategoryBreakdownChartProps) {
  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={data} margin={{ top: 12, right: 10, left: -18, bottom: 12 }}>
          <CartesianGrid vertical={false} stroke="#d9e6e2" />
          <XAxis dataKey="category" tickLine={false} axisLine={false} interval={0} />
          <YAxis tickLine={false} axisLine={false} />
          <Tooltip
            formatter={(value, name) => [value, name === 'accessible' ? 'Accessible' : 'Not accessible']}
            labelFormatter={(label, payload) => {
              const item = payload?.[0]?.payload as { assessed: number } | undefined;
              return `${label}${item ? ` · Assessed ${item.assessed}` : ''}`;
            }}
          />
          <Legend />
          <Bar dataKey="accessible" stackId="availability" fill="#0a9396" radius={[8, 8, 0, 0]} onClick={(payload) => onSelectCategory(payload.category)} />
          <Bar dataKey="notAccessible" stackId="availability" fill="#9b2226" radius={[8, 8, 0, 0]} onClick={(payload) => onSelectCategory(payload.category)} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
