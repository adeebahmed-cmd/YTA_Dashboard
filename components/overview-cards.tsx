interface OverviewCardsProps {
  metrics: {
    totalLocations: number;
    overallScore: number;
    statesCovered: number;
    districtsCovered: number;
    bestType: string;
    weakestParameter: string;
  };
}

export function OverviewCards({ metrics }: OverviewCardsProps) {
  const cards = [
    { label: 'Total audited records', value: metrics.totalLocations },
    { label: 'Overall accessibility score', value: `${metrics.overallScore}%` },
    { label: 'States covered', value: metrics.statesCovered },
    { label: 'Districts covered', value: metrics.districtsCovered }
  ];

  return (
    <section className="overview-grid overview-grid-4" aria-label="Overview metrics">
      {cards.map((card) => (
        <article key={card.label} className="panel stat-card">
          <span>{card.label}</span>
          <strong>{card.value}</strong>
        </article>
      ))}
    </section>
  );
}
