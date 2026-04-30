interface InsightCardsProps {
  insights: string[];
}

export function InsightCards({ insights }: InsightCardsProps) {
  return (
    <div className="insight-grid insight-grid-highlight">
      {insights.map((insight, index) => (
        <article key={`${insight}-${index}`} className="insight-card insight-card-vertical">
          <span className="insight-index">Insight {index + 1}</span>
          <p>{insight}</p>
        </article>
      ))}
    </div>
  );
}
