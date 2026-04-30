'use client';

import { Funnel, FunnelChart, LabelList, ResponsiveContainer, Tooltip } from 'recharts';

interface AccessibilityFunnelChartProps {
  data: Array<{
    id: string;
    label: string;
    score: number;
    accessible: number;
    notAccessible: number;
    assessed: number;
  }>;
}

export function AccessibilityFunnelChart({ data }: AccessibilityFunnelChartProps) {
  const chartData = data.map((item) => ({ ...item, value: item.score }));

  return (
    <div className="chart-wrap funnel-wrap">
      <ResponsiveContainer width="100%" height={320}>
        <FunnelChart>
          <Tooltip
            formatter={(value) => [`${value}%`, 'Stage score']}
            labelFormatter={(_label, payload) => {
              const item = payload?.[0]?.payload as AccessibilityFunnelChartProps['data'][number] | undefined;
              if (!item) return '';
              return `${item.label} · Assessed ${item.assessed} · Accessible ${item.accessible} · Not accessible ${item.notAccessible}`;
            }}
          />
          <Funnel dataKey="value" data={chartData} isAnimationActive fill="#0a9396">
            <LabelList position="right" fill="#001219" stroke="none" dataKey="label" />
          </Funnel>
        </FunnelChart>
      </ResponsiveContainer>
    </div>
  );
}
