'use client';

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

interface ComparisonChartProps {
  data: Array<{ name: string; score: number; locations: number }>;
}

export function ComparisonChart({ data }: ComparisonChartProps) {
  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={data} margin={{ top: 12, right: 10, left: -20, bottom: 12 }}>
          <CartesianGrid vertical={false} stroke="#d9e6e2" />
          <XAxis dataKey="name" tickLine={false} axisLine={false} interval={0} />
          <YAxis tickLine={false} axisLine={false} domain={[0, 100]} />
          <Tooltip formatter={(value, name) => [value, name === 'score' ? 'Score' : 'Locations']} />
          <Bar dataKey="score" fill="#b45309" radius={[10, 10, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
      <div className="comparison-summary">
        {data.map((item) => (
          <div key={item.name}>
            <strong>{item.score}%</strong>
            <span>{item.name} · {item.locations} locations</span>
          </div>
        ))}
      </div>
    </div>
  );
}

