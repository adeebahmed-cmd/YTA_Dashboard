import { accessibilityColumns, allDatasetColumns } from '@/lib/dataset-schema';
import { isNegativeValue, isPositiveValue } from '@/lib/scoring';
import type { DashboardDetail } from '@/types/api';

interface DetailDrawerProps {
  location: DashboardDetail | null;
  onClose: () => void;
}

export function DetailDrawer({ location, onClose }: DetailDrawerProps) {
  if (!location) {
    return null;
  }

  return (
    <aside className="detail-drawer" aria-labelledby="detail-drawer-title" aria-modal="true" role="dialog">
      <div className="detail-scrim" onClick={onClose} aria-hidden="true" />
      <div className="detail-panel">
        <button type="button" className="close-button" onClick={onClose} aria-label="Close location details">Close</button>
        <span className="eyebrow">Location detail</span>
        <h2 id="detail-drawer-title">{location.row['Coupon Code'] || 'Selected record'}</h2>
        <p className="detail-meta">{location.row['Location Type']} | {location.row['City']}, {location.row['District']}, {location.row['State']}</p>

        <section className="detail-score-box">
          <div>
            <span>Overall score</span>
            <strong>{location.score.score}%</strong>
          </div>
          <div>
            <span>Missing features</span>
            <strong>{location.score.missingFeatures.length}</strong>
          </div>
        </section>

        <section>
          <h3>Journey stages</h3>
          <div className="detail-journey-list">
            {location.journeyStages.map((stage) => (
              <article key={stage.id} className="detail-journey-card">
                <strong>{stage.title}</strong>
                <span>{stage.score}%</span>
                <p>{stage.available} available and {stage.unavailable} not available</p>
              </article>
            ))}
          </div>
        </section>

        <section>
          <h3>All dataset columns</h3>
          <ul className="feature-list">
            {allDatasetColumns.map((column) => {
              const value = location.row[column];
              const isAccessibilityColumn = accessibilityColumns.includes(column as (typeof accessibilityColumns)[number]);
              const tone = isAccessibilityColumn
                ? isPositiveValue(value)
                  ? 'high'
                  : isNegativeValue(value)
                    ? 'poor'
                    : 'moderate'
                : 'moderate';

              return (
                <li key={column} className="feature-item">
                  <span>{column}</span>
                  <span className={`status-pill ${tone}`}>{value || 'Blank / Not Assessed'}</span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </aside>
  );
}
