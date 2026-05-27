import { AlertTriangle, Map, MapPin, Trophy } from 'lucide-react';

function cleanParameterName(raw: string): string {
  return raw
    .replace(/\s+Status$/i, '')
    .replace(/^(\w+)\s+\1/i, '$1')
    .trim();
}

interface OverviewCardsProps {
  metrics: {
    districtsCovered: number;
    statesCovered: number;
    bestType: string;
    weakestParameter: string;
  };
}

export function OverviewCards({ metrics }: OverviewCardsProps) {
  const weakest = cleanParameterName(metrics.weakestParameter || '');

  const cards = [
    {
      icon: <Map size={20} />,
      value: metrics.statesCovered,
      label: 'reach across states',
      sub: `The evidence starts across ${metrics.statesCovered} states, showing how accessibility changes from place to place.`,
      accent: 'var(--ocean)',
    },
    {
      icon: <MapPin size={20} />,
      value: metrics.districtsCovered,
      label: 'districts in focus',
      sub: `${metrics.districtsCovered} districts turn that reach into local patterns, making the gaps easier to locate and act on.`,
      accent: 'var(--teal)',
    },
    {
      icon: <Trophy size={20} />,
      value: metrics.bestType || 'No data',
      label: 'where access works best',
      sub: `${metrics.bestType || 'This category'} locations are currently leading the way, offering clues that other places can learn from.`,
      accent: 'var(--amber)',
    },
    {
      icon: <AlertTriangle size={20} />,
      value: weakest || 'No data',
      label: 'where action is urgent',
      sub: `${weakest || 'This feature'} is the sharpest barrier in the data, pointing to the improvement that can change the experience fastest.`,
      accent: 'var(--amber)',
    },
  ];

  return (
    <section className="overview-grid overview-grid-4" aria-label="Key findings">
      {cards.map((card, index) => (
        <article key={card.label} className="panel stat-card overview-card">
          <div className="overview-card-topline">
            <span className="overview-card-step">0{index + 1}</span>
            <div className="overview-card-icon" style={{ color: card.accent }}>
              {card.icon}
            </div>
          </div>
          <strong>{card.value}</strong>
          <span className="overview-card-label">{card.label}</span>
          <p className="overview-card-sub">{card.sub}</p>
        </article>
      ))}
    </section>
  );
}
