'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

import { DistrictLeaderboard } from '@/components/charts/district-leaderboard';
import { DonutStatusChart } from '@/components/charts/donut-status-chart';
import { GroupedParameterChart } from '@/components/charts/grouped-parameter-chart';
import { RankingChart } from '@/components/charts/ranking-chart';
import { DetailDrawer } from '@/components/detail-drawer';
import { FilterBar } from '@/components/filter-bar';
import { InsightCards } from '@/components/insight-cards';
import { OverviewCards } from '@/components/overview-cards';
import { API_BASE_URL, fetchJson } from '@/lib/api';
import { defaultFilters, type DashboardFilters } from '@/lib/filters';
import type { DashboardDetail, DashboardResponse } from '@/types/api';

const AccessibilityMap = dynamic(() => import('@/components/map/accessibility-map').then((mod) => mod.AccessibilityMap), {
  ssr: false,
  loading: () => <div className="panel map-loading">Loading map...</div>
});

function buildDashboardUrl(
  filters: DashboardFilters,
  page: number,
  selectedRowId: string | null
) {
  const params = new URLSearchParams();
  if (filters.state !== 'all') params.set('state', filters.state);
  if (filters.district !== 'all') params.set('district', filters.district);
  if (filters.city !== 'all') params.set('city', filters.city);
  if (filters.locationType !== 'all') params.set('locationType', filters.locationType);
  if (filters.couponCode.trim()) params.set('couponCode', filters.couponCode.trim());
  params.set('page', String(page));
  params.set('pageSize', '50');
  if (selectedRowId) params.set('selectedRowId', selectedRowId);
  return `/api/accessibility/dashboard?${params.toString()}`;
}

export function Dashboard() {
  const [filters, setFilters] = useState<DashboardFilters>(defaultFilters);
  const [page, setPage] = useState(1);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [dashboardData, setDashboardData] = useState<DashboardResponse | null>(null);
  const [detailData, setDetailData] = useState<DashboardDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState(false);

  useEffect(() => {
    setPage(1);
  }, [filters]);

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      try {
        setIsLoading(true);
        setLoadError(null);
        const nextData = await fetchJson<DashboardResponse>(buildDashboardUrl(filters, page, selectedRowId));
        if (cancelled) {
          return;
        }

        setDashboardData(nextData);
        setSelectedRowId(nextData.selectedRowId);
      } catch (error) {
        if (!cancelled) {
          setLoadError(error instanceof Error ? error.message : 'Unable to load dashboard data.');
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadDashboard();
    return () => {
      cancelled = true;
    };
  }, [filters, page, selectedRowId]);

  useEffect(() => {
    if (!isDetailOpen || !selectedRowId) {
      setDetailData(null);
      return;
    }

    let cancelled = false;

    async function loadDetail() {
      try {
        setIsDetailLoading(true);
        const detail = await fetchJson<DashboardDetail>(`/api/accessibility/rows/${selectedRowId}`);
        if (!cancelled) {
          setDetailData(detail);
        }
      } catch {
        if (!cancelled) {
          setDetailData(null);
        }
      } finally {
        if (!cancelled) {
          setIsDetailLoading(false);
        }
      }
    }

    loadDetail();
    return () => {
      cancelled = true;
    };
  }, [isDetailOpen, selectedRowId]);

  if (isLoading && !dashboardData) {
    return (
      <main className="dashboard-shell">
        <section className="panel empty-state">
          <h2>Loading backend dashboard</h2>
          <p>Reading server-side aggregates from {API_BASE_URL}.</p>
        </section>
      </main>
    );
  }

  if (loadError || !dashboardData) {
    return (
      <main className="dashboard-shell">
        <section className="panel empty-state">
          <h2>Backend data could not be loaded</h2>
          <p>{loadError ?? 'Unknown API error.'}</p>
          <p>Start the FastAPI server and ensure the proxy can reach it.</p>
        </section>
      </main>
    );
  }

  const emptyState = dashboardData.metrics.totalLocations === 0;

  return (
    <main className="dashboard-shell">
      <section className="hero panel">
        <div>
          <span className="eyebrow">Public accessibility dashboard</span>
          <h1>Explore access patterns, barriers, and standout findings across audited public places.</h1>
          <p>
            The page now leans into the map and rule-based insights as the primary storytelling layers, while still using server-side aggregation for fast filtering on a very large dataset.
          </p>
        </div>
        <div className="hero-meta" aria-label="Dashboard highlights">
          <div>
            <strong>{dashboardData.metrics.totalLocations}</strong>
            <span>audited records</span>
          </div>
          <div>
            <strong>{dashboardData.metrics.overallScore}%</strong>
            <span>overall accessibility score</span>
          </div>
          <div>
            <strong>{dashboardData.metrics.statesCovered}</strong>
            <span>states represented</span>
          </div>
        </div>
      </section>

      <FilterBar
        filters={filters}
        states={dashboardData.options.states}
        districts={dashboardData.options.districts}
        cities={dashboardData.options.cities}
        locationTypes={dashboardData.options.locationTypes}
        couponCodes={dashboardData.options.couponCodes}
        onChange={setFilters}
      />

      {emptyState ? (
        <section className="panel empty-state" aria-live="polite">
          <h2>No matching rows</h2>
          <p>Try clearing one of the State, District, City, Location Type, or Coupon Code filters.</p>
        </section>
      ) : (
        <>
          <OverviewCards metrics={dashboardData.metrics} />

          <section className="panel section-card map-highlight">
            <div className="section-heading map-highlight-header">
              <div>
                <span className="eyebrow">Map spotlight</span>
                <h2>Accessibility across places with location coordinates</h2>
              </div>
            </div>
            <AccessibilityMap
              points={dashboardData.map.points}
              totalMappable={dashboardData.map.totalMappable}
              visibleCount={dashboardData.map.visibleCount}
              onSelectLocation={(rowId) => {
                setSelectedRowId(rowId);
                setIsDetailOpen(true);
              }}
              selectedLocationId={dashboardData.selectedRowId}
            />
          </section>

          <section className="dashboard-grid highlight-split">
            <div className="panel section-card insight-highlight">
              <div className="section-heading compact">
                <div>
                  <span className="eyebrow">Insights</span>
                  <h2>Rule-based findings worth noticing</h2>
                </div>
              </div>
              <InsightCards insights={dashboardData.insights} />
            </div>

            <div className="panel section-card chart-card">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">Status mix</span>
                  <h2>Positive vs negative assessments</h2>
                </div>
              </div>
              <DonutStatusChart data={dashboardData.metrics.accessibleVsNot} />
            </div>
          </section>

          <section className="panel section-card parameter-highlight">
            <div className="section-heading compact">
              <div>
                <span className="eyebrow">Parameter availability</span>
                <h2>Grouped accessibility parameters</h2>
              </div>
              <p className="section-note">Grouped by Parking, Approach, Entrance, Internal Routes, and Toilet so each category is easier to compare at a glance.</p>
            </div>
            <GroupedParameterChart data={dashboardData.charts.parameterScores} />
          </section>

          <section className="dashboard-grid two-up">
            <div className="panel section-card chart-card">
              <div className="section-heading compact">
                <div>
                  <span className="eyebrow">Rankings</span>
                  <h2>Location type performance</h2>
                </div>
              </div>
              <RankingChart locationTypes={dashboardData.charts.locationTypeScores} />
            </div>

            <div className="panel section-card chart-card">
              <div className="section-heading compact">
                <div>
                  <span className="eyebrow">Districts</span>
                  <h2>District ranking leaderboard</h2>
                </div>
              </div>
              <DistrictLeaderboard districts={dashboardData.charts.districtScores} />
            </div>
          </section>
        </>
      )}

      <DetailDrawer location={isDetailLoading ? null : detailData} onClose={() => setIsDetailOpen(false)} />
    </main>
  );
}


