'use client';

import type { Dispatch, SetStateAction } from 'react';

import type { DashboardFilters } from '@/lib/filters';

interface FilterBarProps {
  filters: DashboardFilters;
  states: string[];
  districts: string[];
  locationTypes: string[];
  couponCodes: string[];
  onChange: Dispatch<SetStateAction<DashboardFilters>>;
  onClear: () => void;
}

function getActiveFilters(filters: DashboardFilters) {
  return [
    filters.state !== 'all' ? `State: ${filters.state}` : null,
    filters.district !== 'all' ? `District: ${filters.district}` : null,
    filters.locationType !== 'all' ? `Type: ${filters.locationType}` : null,
    filters.couponCode.trim() ? `Coupon: ${filters.couponCode}` : null,
  ].filter((item): item is string => Boolean(item));
}

export function FilterBar({ filters, states, districts, locationTypes, couponCodes, onChange, onClear }: FilterBarProps) {
  const activeFilters = getActiveFilters(filters);

  return (
    <section className="filter-bar panel" aria-label="Dashboard filters">
      <div className="filter-status-row">
        <div>
          <span className="filter-status-label">Viewing</span>
          <div className="filter-chip-row" aria-label="Active filters">
            {activeFilters.length > 0 ? (
              activeFilters.map((filter) => <span key={filter} className="filter-chip">{filter}</span>)
            ) : (
              <span className="filter-chip">Full dataset</span>
            )}
          </div>
        </div>
        {activeFilters.length > 0 && (
          <button type="button" className="clear-filters-button" onClick={onClear}>
            Clear all
          </button>
        )}
      </div>

      <div className="filter-grid filter-grid-4">
        <label>
          <span>State</span>
          <select value={filters.state} onChange={(event) => onChange((current) => ({ ...current, state: event.target.value, district: 'all', couponCode: '' }))}>
            <option value="all">All states</option>
            {states.map((state) => (
              <option key={state} value={state}>{state}</option>
            ))}
          </select>
        </label>

        <label>
          <span>District</span>
          <select value={filters.district} onChange={(event) => onChange((current) => ({ ...current, district: event.target.value, couponCode: '' }))}>
            <option value="all">All districts</option>
            {districts.map((district) => (
              <option key={district} value={district}>{district}</option>
            ))}
          </select>
        </label>

        <label>
          <span>Location Type</span>
          <select value={filters.locationType} onChange={(event) => onChange((current) => ({ ...current, locationType: event.target.value, couponCode: '' }))}>
            <option value="all">All location types</option>
            {locationTypes.map((locationType) => (
              <option key={locationType} value={locationType}>{locationType}</option>
            ))}
          </select>
        </label>

        <label>
          <span>Coupon Code</span>
          <select value={filters.couponCode} onChange={(event) => onChange((current) => ({ ...current, couponCode: event.target.value }))}>
            <option value="">All coupon codes</option>
            {couponCodes.map((couponCode) => (
              <option key={couponCode} value={couponCode}>{couponCode}</option>
            ))}
          </select>
        </label>
      </div>
    </section>
  );
}
