import type { JourneyStageScore } from '@/types/accessibility';

interface JourneyOverviewProps {
  stages: JourneyStageScore[];
}

export function JourneyOverview({ stages }: JourneyOverviewProps) {
  return (
    <div className="journey-list">
      {stages.map((stage) => (
        <article key={stage.id} className={`journey-card status-${stage.status.toLowerCase()}`}>
          <div>
            <h3>{stage.title}</h3>
            <p>{stage.available} available / {stage.unavailable} not available</p>
          </div>
          <div className="journey-score-wrap">
            <span className="journey-score">{stage.score}%</span>
            <span className="journey-status">{stage.status}</span>
          </div>
        </article>
      ))}
    </div>
  );
}
