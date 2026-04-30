'use client';

import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip
} from 'recharts';

interface CategorySummary {
  category: string;
  accessible: number;
  notAccessible: number;
  assessed: number;
  score: number;
  notAccessiblePercent: number;
}

interface RadarSeries {
  key: string;
  label: string;
  categories: Array<{ category: string; score: number }>;
}

interface SystemRadarChartProps {
  categories: CategorySummary[];
  comparison: RadarSeries[];
  activeCategory: string | null;
  onSelectCategory: (category: string | null) => void;
}

const seriesColors = [
  { stroke: '#0a9396', fill: 'rgba(10, 147, 150, 0.2)' },
  { stroke: '#ca6702', fill: 'rgba(202, 103, 2, 0.18)' },
  { stroke: '#9b2226', fill: 'rgba(155, 34, 38, 0.14)' }
] as const;

export function SystemRadarChart({ categories, comparison, activeCategory, onSelectCategory }: SystemRadarChartProps) {
  const comparisonMaps = comparison.map((item) => ({
    ...item,
    map: new Map(item.categories.map((entry) => [entry.category, entry.score]))
  }));

  const data = categories.map((item) => {
    const row: Record<string, number | string> = {
      category: item.category,
      current: item.score,
      assessed: item.assessed,
      accessible: item.accessible,
      notAccessible: item.notAccessible
    };
    comparisonMaps.forEach((series, index) => {
      row[`comparison_${index}`] = series.map.get(item.category) ?? 0;
    });
    return row;
  });

  return (
    <div className="chart-wrap system-radar-wrap">
      <div className="category-chip-row" role="group" aria-label="Accessibility categories">
        <button
          type="button"
          className={`category-chip ${activeCategory === null ? 'active' : ''}`}
          onClick={() => onSelectCategory(null)}
        >
          All categories
        </button>
        {categories.map((category) => (
          <button
            key={category.category}
            type="button"
            className={`category-chip ${activeCategory === category.category ? 'active' : ''}`}
            onClick={() => onSelectCategory(activeCategory === category.category ? null : category.category)}
          >
            {category.category}
          </button>
        ))}
      </div>

      <ResponsiveContainer width="100%" height={420}>
        <RadarChart data={data} outerRadius="68%">
          <PolarGrid stroke="#b8cfc8" />
          <PolarAngleAxis
            dataKey="category"
            tick={({ payload, x, y, textAnchor }) => (
              <text
                x={x}
                y={y}
                textAnchor={textAnchor}
                fill={activeCategory === null || payload.value === activeCategory ? '#001219' : '#67858a'}
                fontSize={12}
                fontWeight={activeCategory === payload.value ? 700 : 500}
                style={{ cursor: 'pointer' }}
                onClick={() => onSelectCategory(activeCategory === payload.value ? null : payload.value)}
              >
                {payload.value}
              </text>
            )}
          />
          <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
          <Tooltip
            formatter={(value: number) => {
              return [`${value}%`, 'Category score'];
            }}
            labelFormatter={(label, payload: any[]) => {
              const item = payload?.[0]?.payload as { assessed: number; accessible: number; notAccessible: number } | undefined;
              if (!item) return label;
              return `${label} · Assessed ${item.assessed} · Accessible ${item.accessible} · Not accessible ${item.notAccessible}`;
            }}
            contentStyle={{ borderRadius: 18, border: '1px solid rgba(0, 95, 115, 0.18)', background: '#fffaf0' }}
          />
          <Radar name="Current selection" dataKey="current" stroke={seriesColors[0].stroke} fill={seriesColors[0].fill} fillOpacity={1} />
          {comparisonMaps.map((series, index) => (
            <Radar
              key={series.key}
              name={series.label}
              dataKey={`comparison_${index}`}
              stroke={seriesColors[(index + 1) % seriesColors.length].stroke}
              fill={seriesColors[(index + 1) % seriesColors.length].fill}
              fillOpacity={0.45}
            />
          ))}
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
