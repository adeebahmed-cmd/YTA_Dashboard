'use client';

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

interface ParameterStackedChartProps {
  data: Array<{ label: string; available: number; unavailable: number }>;
}

export function ParameterStackedChart({ data }: ParameterStackedChartProps) {
  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={data} margin={{ top: 12, right: 10, left: -20, bottom: 12 }}>
          <CartesianGrid vertical={false} stroke="#d7eafa" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} interval={0} angle={-12} textAnchor="end" height={56} />
          <YAxis tickLine={false} axisLine={false} />
          <Tooltip />
          <Legend />
          <Bar dataKey="available" stackId="availability" fill="#1687c9" radius={[6, 6, 0, 0]} />
          <Bar dataKey="unavailable" stackId="availability" fill="#ed3f96" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

