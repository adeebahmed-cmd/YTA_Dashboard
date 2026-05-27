'use client';

interface DistrictLeaderboardProps {
  districts: Array<{ name: string; score: number; locations: number }>;
  onSelectDistrict?: (district: string) => void;
}

export function DistrictLeaderboard({ districts, onSelectDistrict }: DistrictLeaderboardProps) {
  const topDistricts = districts.slice(0, 5);
  const bottomDistricts = [...districts].slice(-5).reverse();

  function handleKey(event: React.KeyboardEvent, name: string) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelectDistrict?.(name);
    }
  }

  return (
    <div className="district-leaderboard">
      {onSelectDistrict && <p className="chart-hint">Click a district to filter</p>}

      <section className="leaderboard-card leaderboard-card-top">
        <div className="leaderboard-header">
          <div>
            <span className="eyebrow">Top 5 districts</span>
            <h3>Best performing districts</h3>
          </div>
          <span className="leaderboard-badge leaderboard-badge-top">Leaders</span>
        </div>
        <ol className="leaderboard-list">
          {topDistricts.map((district, index) => (
            <li
              key={`${district.name}-top`}
              className={`leaderboard-item leaderboard-item-top${onSelectDistrict ? ' leaderboard-item-clickable' : ''}`}
              onClick={() => onSelectDistrict?.(district.name)}
              onKeyDown={(e) => handleKey(e, district.name)}
              tabIndex={onSelectDistrict ? 0 : undefined}
              role={onSelectDistrict ? 'button' : undefined}
              aria-label={onSelectDistrict ? `Filter by ${district.name}` : undefined}
            >
              <div>
                <span className="leaderboard-rank leaderboard-rank-top">{index + 1}</span>
                <div className="leaderboard-name-wrap">
                  <strong>{district.name}</strong>
                  <span className="leaderboard-label">High access signal</span>
                </div>
              </div>
              <div className="leaderboard-meta">
                <span className="leaderboard-score">{district.score}%</span>
                <span>{district.locations} locations</span>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="leaderboard-card leaderboard-card-bottom">
        <div className="leaderboard-header">
          <div>
            <span className="eyebrow">Bottom 5 districts</span>
            <h3>Districts needing attention</h3>
          </div>
          <span className="leaderboard-badge leaderboard-badge-bottom">Priority</span>
        </div>
        <ol className="leaderboard-list">
          {bottomDistricts.map((district, index) => (
            <li
              key={`${district.name}-bottom`}
              className={`leaderboard-item leaderboard-item-bottom${onSelectDistrict ? ' leaderboard-item-clickable' : ''}`}
              onClick={() => onSelectDistrict?.(district.name)}
              onKeyDown={(e) => handleKey(e, district.name)}
              tabIndex={onSelectDistrict ? 0 : undefined}
              role={onSelectDistrict ? 'button' : undefined}
              aria-label={onSelectDistrict ? `Filter by ${district.name}` : undefined}
            >
              <div>
                <span className="leaderboard-rank leaderboard-rank-bottom">{index + 1}</span>
                <div className="leaderboard-name-wrap">
                  <strong>{district.name}</strong>
                  <span className="leaderboard-label">Lower access signal</span>
                </div>
              </div>
              <div className="leaderboard-meta">
                <span className="leaderboard-score">{district.score}%</span>
                <span>{district.locations} locations</span>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
