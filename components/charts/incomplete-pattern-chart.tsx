'use client';

interface IncompletePatternChartProps {
  data: Array<{
    label: string;
    count: number;
    percentage: number;
  }>;
  activeCategory: string | null;
}

export function IncompletePatternChart({ data, activeCategory }: IncompletePatternChartProps) {
  const visibleData = activeCategory
    ? data.filter((item) => item.label.toLowerCase().includes(activeCategory.toLowerCase().replace('internal routes', 'internal routes')))
    : data;

  return (
    <div className="incomplete-pattern-list">
      {visibleData.map((item, index) => (
        <article key={`${item.label}-${index}`} className="incomplete-pattern-card">
          <div className="incomplete-pattern-top">
            <strong>{item.label}</strong>
            <span>{item.percentage}%</span>
          </div>
          <div className="incomplete-pattern-bar" aria-hidden="true">
            <span style={{ width: `${Math.min(item.percentage, 100)}%` }} />
          </div>
          <p>{item.count} locations match this partial accessibility pattern.</p>
        </article>
      ))}
      {visibleData.length === 0 ? <p className="helper-text">No partial pattern currently matches the selected category.</p> : null}
    </div>
  );
}
