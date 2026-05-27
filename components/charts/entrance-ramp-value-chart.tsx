'use client';

type RampTone = 'good' | 'warning' | 'poor' | 'muted';

interface EntranceRampValueChartProps {
  data: {
    total: number;
    recorded: number;
    missing: number;
    accessible: number;
    moderate: number;
    notAccessible: number;
    items: Array<{ label: string; count: number; percentage: number; tone: RampTone }>;
  };
}

const toneColors: Record<RampTone, string> = {
  good: '#1687c9',
  warning: '#ee8323',
  poor: '#ed3f96',
  muted: '#6b7280'
};

function buildRampTakeaway(data: EntranceRampValueChartProps['data']): string {
  if (!data.total) {
    return 'No ramp records match the current filters.';
  }

  const usable = data.accessible + data.moderate;
  const usablePercent = data.recorded ? Math.round((usable / data.recorded) * 100) : 0;
  const notAccessiblePercent = data.recorded ? Math.round((data.notAccessible / data.recorded) * 100) : 0;

  if (!data.recorded) {
    return 'Ramp slope values are not recorded for the current selection, so presence cannot be judged against accessibility quality.';
  }

  return `${usablePercent}% of recorded ramp values are accessible or moderately accessible, while ${notAccessiblePercent}% are too steep for independent use.`;
}

export function EntranceRampValueChart({ data }: EntranceRampValueChartProps) {
  const visibleItems = data.items.filter((item) => item.label !== 'No ramp value recorded');
  const maxCount = Math.max(...visibleItems.map((item) => item.count), 1);

  return (
    <div className="ramp-value-chart">
      <div className="ramp-value-bars" aria-label="Entrance ramp value distribution">
        {visibleItems.map((item) => (
          <article key={item.label} className="ramp-value-row">
            <div className="ramp-value-row-top">
              <strong>{item.label}</strong>
              <span>{item.count.toLocaleString()}</span>
            </div>
            <div className="ramp-value-track" aria-hidden="true">
              <span
                className="ramp-value-fill"
                style={{
                  width: `${Math.max((item.count / maxCount) * 100, item.count > 0 ? 2 : 0)}%`,
                  background: toneColors[item.tone]
                }}
              />
            </div>
            <small>{item.percentage}% of all matching locations</small>
          </article>
        ))}
      </div>

      <p className="ramp-value-takeaway">{buildRampTakeaway(data)}</p>
    </div>
  );
}
