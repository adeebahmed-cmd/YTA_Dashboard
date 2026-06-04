import type { DashboardDetail } from '@/types/api';

interface DetailDrawerProps {
  location: DashboardDetail | null;
  onClose: () => void;
}

const placeDetailFields = [
  { label: 'Location Type', column: 'Location Type' },
  { label: 'Latitude', column: 'Latitude' },
  { label: 'Longitude', column: 'Longitude' },
  { label: 'City', column: 'City' },
  { label: 'State', column: 'State' },
  { label: 'District', column: 'District' },
  { label: 'Accessibility checked on', column: 'Created on' }
] as const;

function readableFeatureName(feature: string) {
  return feature
    .replace(/\s+Availability$/i, '')
    .replace(/Accessible Parking space/i, 'Accessible parking space')
    .replace(/Tactile paths/i, 'Tactile paths')
    .trim();
}

export function DetailDrawer({ location, onClose }: DetailDrawerProps) {
  if (!location) {
    return null;
  }

  const missingFeatures = location.score.missingFeatures;
  const presentFeatures = location.score.presentFeatures ?? [];

  return (
    <aside className="detail-drawer" aria-labelledby="detail-drawer-title" aria-modal="true" role="dialog">
      <div className="detail-scrim" onClick={onClose} aria-hidden="true" />
      <div className="detail-panel">
        <button type="button" className="close-button" onClick={onClose} aria-label="Close location details">Close</button>
        <span className="eyebrow">Selected record details</span>
        <h2 id="detail-drawer-title">{location.row['Coupon Code'] || 'Selected record'}</h2>
        <p className="detail-meta">{location.row['Location Type']} | {location.row['City']}, {location.row['District']}, {location.row['State']}</p>
        <p className="detail-disclaimer">
          Accessibility details are based on volunteer-led accessibility checks and may not up to date.
        </p>

        <section className="detail-missing-summary">
          <div>
            <span>Present features</span>
            <strong>{presentFeatures.length}</strong>
          </div>
          <div>
            <span>Missing features</span>
            <strong>{missingFeatures.length}</strong>
          </div>
        </section>

        <section>
          <h3>What is present</h3>
          {presentFeatures.length > 0 ? (
            <ul className="feature-list">
              {presentFeatures.map((feature) => (
                <li key={feature} className="feature-item present-feature-item">
                  <span>{readableFeatureName(feature)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="helper-text">No present accessibility features were recorded for this location.</p>
          )}
        </section>

        <section>
          <h3>What is missing</h3>
          {missingFeatures.length > 0 ? (
            <ul className="feature-list">
              {missingFeatures.map((feature) => (
                <li key={feature} className="feature-item missing-feature-item">
                  <span>{readableFeatureName(feature)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="helper-text">No missing accessibility features were recorded for this location.</p>
          )}
        </section>

        <section>
          <h3>Place details</h3>
          <ul className="feature-list">
            {placeDetailFields.map(({ label, column }) => (
              <li key={column} className="feature-item">
                <span>{label}</span>
                <span>{location.row[column] || 'Not available'}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </aside>
  );
}
