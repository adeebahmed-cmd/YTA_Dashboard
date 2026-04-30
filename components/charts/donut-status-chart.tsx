'use client';

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

interface DonutStatusChartProps {
  data: {
    available: number;
    unavailable: number;
  };
}

export function DonutStatusChart({ data }: DonutStatusChartProps) {
  const chartData = [
    { name: 'Accessible', value: data.available, color: '#0f766e' },
    { name: 'Not Accessible', value: data.unavailable, color: '#dc2626' }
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

