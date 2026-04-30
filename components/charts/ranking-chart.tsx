'use client';

import { ResponsiveContainer, Tooltip, Treemap } from 'recharts';

interface RankingChartProps {
  locationTypes: Array<{ name: string; score: number }>;
}

export function RankingChart({ locationTypes }: RankingChartProps) {
  const topLocationTypes = locationTypes.slice(0, 5).map((item) => ({ ...item, size: item.score, group: 'Top location types' }));
  const lowerLocationTypes = [...locationTypes].slice(-5).map((item) => ({ ...item, size: item.score, group: 'Lower location types' }));
  const data = [...topLocationTypes, ...lowerLocationTypes];

  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height={320}>
        <Treemap data={data} dataKey="size" stroke="#f8fafc" fill="#0f766e" content={<CustomizedContent />}>
          <Tooltip />
        </Treemap>
      </ResponsiveContainer>
    </div>
  );
}

function CustomizedContent(props: any) {
  const { x, y, width, height, name, score, group } = props;
  if (width < 60 || height < 48) {
    return null;
  }

  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx={16} fill={group === 'Top location types' ? '#123b64' : '#7f1d1d'} />
      <text x={x + 12} y={y + 24} fill="#fff" fontSize={13}>{name}</text>
      <text x={x + 12} y={y + 44} fill="#e5eef7" fontSize={12}>{score}%</text>
    </g>
  );
}
