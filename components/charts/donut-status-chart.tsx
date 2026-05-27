'use client';

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

interface DonutStatusChartProps {
  data: {
    full: number;
    partial: number;
    none: number;
  };
}

export function DonutStatusChart({ data }: DonutStatusChartProps) {
  if (!data) return null;
  const chartData = [
    { name: 'Fully Accessible', value: data.full, color: '#1687c9' },
    { name: 'Partially Accessible', value: data.partial, color: '#ee8323' },
    { name: 'Not Accessible', value: data.none, color: '#ed3f96' }
  ];

  return (
    <div className="chart-wrap donut-wrap">
      <ResponsiveContainer width="100%" height={280}>
        <PieChart>
          <Pie data={chartData} dataKey="value" innerRadius={70} outerRadius={100} paddingAngle={4}>
            {chartData.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip />
        </PieChart>
      </ResponsiveContainer>
      <div className="chart-legend-list">
        {chartData.map((item) => (
          <span key={item.name}><i className="legend-dot" style={{ backgroundColor: item.color }} />{item.name}: {item.value}</span>
        ))}
      </div>
    </div>
  );
}
