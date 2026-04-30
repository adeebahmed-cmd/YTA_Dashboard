'use client';

import type { Dispatch, SetStateAction } from 'react';

import type { DashboardFilters } from '@/lib/filters';

interface FilterBarProps {
  filters: DashboardFilters;
  states: string[];
  districts: string[];
  cities: string[];
  locationTypes: string[];
  couponCodes: string[];
  onChange: Dispatch<SetStateAction<DashboardFilters>>;
}

export function FilterBar({ filters, states, districts, cities, locationTypes, couponCodes, onChange }: FilterBarProps) {
  return (
    <section className="filter-bar panel" aria-label="Dashboard filters">
      <div className="filter-grid filter-grid-5">
        <label>
          <span>State</span>
          <select value={filters.state} onChange={(event) => onChange((current) => ({ ...current, state: event.target.value, district: 'all', city: 'all', couponCode: '' }))}>
            <option value="all">All states</option>
            {states.map((state) => (
              <option key={state} value={state}>{state}</option>
            ))}
          </select>
        </label>

        <label>
          <span>District</span>
          <select value={filters.district} onChange={(event) => onChange((current) => ({ ...current, district: event.target.value, city: 'all', couponCode: '' }))}>
            <option value="all">All districts</option>
            {districts.map((district) => (
              <option key={district} value={district}>{district}</option>
            ))}
          </select>
        </label>

        <label>
          <span>City</span>
          <select value={filters.city} onChange={(event) => onChange((current) => ({ ...current, city: event.target.value, couponCode: '' }))}>
            <option value="all">All cities</option>
            {cities.map((city) => (
              <option key={city} value={city}>{city}</option>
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
