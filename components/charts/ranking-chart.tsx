'use client';

interface RankingChartProps {
  locationTypes: Array<{ name: string; score: number; locations: number }>;
  onSelectType?: (locationType: string) => void;
}

function scoreTier(score: number): { color: string; label: string } {
  if (score >= 75) return { color: '#174a78', label: 'High' };
  if (score >= 45) return { color: '#ee8323', label: 'Moderate' };
  return { color: '#ed3f96', label: '' };
}

export function RankingChart({ locationTypes, onSelectType }: RankingChartProps) {
  const sorted = [...locationTypes].sort((a, b) => b.score - a.score);

  return (
    <div className="ranking-tile-wrap">
      <p className="ranking-description">
        Each score reflects the average share of assessed accessibility features recorded for that type of place. Lower scores point to where gaps are most severe. Click a tile to filter the dashboard.
      </p>
      <div className="ranking-tile-grid">
        {sorted.map((item, index) => {
          const tier = scoreTier(item.score);
          return (
            <div
              key={item.name}
              className={`ranking-tile${onSelectType ? ' ranking-tile-clickable' : ''}`}
              style={{ borderLeftColor: tier.color } as React.CSSProperties}
              onClick={() => onSelectType?.(item.name)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectType?.(item.name);
                }
              }}
              tabIndex={onSelectType ? 0 : undefined}
              role={onSelectType ? 'button' : undefined}
              aria-label={onSelectType ? `Filter by ${item.name}` : undefined}
            >
              <span className="ranking-tile-rank">{index + 1}</span>
              <div className="ranking-tile-body">
                <strong className="ranking-tile-name">{item.name}</strong>
                <span className="ranking-tile-count">
                  {item.locations.toLocaleString()} location{item.locations !== 1 ? 's' : ''}
                </span>
              </div>
              <div className="ranking-tile-score" style={{ color: tier.color }}>
                <span className="ranking-tile-pct">{item.score}%</span>
                {tier.label && <span className="ranking-tile-tier">{tier.label}</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
