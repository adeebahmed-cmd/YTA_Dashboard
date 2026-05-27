'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';

import { EntranceRampValueChart } from '@/components/charts/entrance-ramp-value-chart';
import { GroupedParameterChart } from '@/components/charts/grouped-parameter-chart';
import { DetailDrawer } from '@/components/detail-drawer';
import { FilterBar } from '@/components/filter-bar';
import { API_BASE_URL, fetchJson } from '@/lib/api';
import { defaultFilters, type DashboardFilters } from '@/lib/filters';
import type { DashboardDetail, DashboardResponse } from '@/types/api';

const AccessibilityMap = dynamic(() => import('@/components/map/accessibility-map').then((mod) => mod.AccessibilityMap), {
  ssr: false,
  loading: () => <div className="panel map-loading">Preparing the location map...</div>
});

function buildDashboardUrl(
  filters: DashboardFilters,
  page: number,
  selectedRowId: string | null
) {
  const params = new URLSearchParams();
  if (filters.state !== 'all') params.set('state', filters.state);
  if (filters.district !== 'all') params.set('district', filters.district);
  if (filters.locationType !== 'all') params.set('locationType', filters.locationType);
  if (filters.couponCode.trim()) params.set('couponCode', filters.couponCode.trim());
  params.set('page', String(page));
  params.set('pageSize', '50');
  if (selectedRowId) params.set('selectedRowId', selectedRowId);
  return `/api/accessibility/dashboard?${params.toString()}`;
}

function useCounterRef(target: number, duration = 2000, delay = 400) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf: number;
    const timeout = setTimeout(() => {
      let startTime: number | null = null;
      const step = (ts: number) => {
        if (!startTime) startTime = ts;
        const t = Math.min((ts - startTime) / duration, 1);
        // easeOutQuart: fast roll, snaps cleanly to end without visible crawl
        const eased = 1 - Math.pow(1 - t, 4);
        el.textContent = Math.round(eased * target).toLocaleString();
        if (t < 1) raf = requestAnimationFrame(step);
        else el.textContent = target.toLocaleString();
      };
      raf = requestAnimationFrame(step);
    }, delay);
    return () => {
      clearTimeout(timeout);
      cancelAnimationFrame(raf);
    };
  }, [target, duration, delay]);
  return ref;
}

function useScrollReveal(enabled: boolean) {
  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const elements = Array.from(
      document.querySelectorAll<HTMLElement>(
        [
          '.dashboard-shell > .panel',
          '.overview-card',
          '.takeaway-panel',
          '.section-card',
          '.hero-counter',
          '.hero-engagement-stats > div',
          '.mini-donut-card',
        ].join(', ')
      )
    );

    elements.forEach((element, index) => {
      element.classList.add('scroll-reveal');
      element.style.setProperty('--reveal-delay', `${Math.min(index % 6, 5) * 70}ms`);
    });

    if (prefersReducedMotion) {
      elements.forEach((element) => element.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.16 }
    );

    elements.forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, [enabled]);
}

function buildMapHeading(filters: DashboardFilters): string {
  if (filters.district !== 'all') return `in ${filters.district}`;
  if (filters.state !== 'all') return `across ${filters.state}`;
  if (filters.locationType !== 'all') return `for ${filters.locationType} locations`;
  return 'with location coordinates';
}

type ParameterScore = DashboardResponse['charts']['parameterScores'][number];

function readableParameterLabel(label: string) {
  return label
    .replace(/^Internal Routes?\s+/i, '')
    .replace(/\s+Status$/i, '')
    .trim();
}

function cleanFindingLabel(label: string) {
  return label
    .replace(/\s+Status$/i, '')
    .replace(/^(\w+)\s+\1/i, '$1')
    .trim();
}

function buildSelectionLabel(filters: DashboardFilters) {
  const parts = [
    filters.state !== 'all' ? filters.state : null,
    filters.district !== 'all' ? filters.district : null,
    filters.locationType !== 'all' ? filters.locationType : null,
  ].filter(Boolean);

  return parts.length > 0 ? parts.join(' / ') : 'this full dataset';
}

function buildAverageComparison(score: number | null, average: number) {
  if (score === null) {
    return 'This place type is setting the pace in the current selection.';
  }

  const difference = Math.round(score - average);

  if (Math.abs(difference) <= 1) {
    return 'It is only slightly ahead, so the current selection still needs broad improvements across place types.';
  }

  if (difference > 0) {
    return 'People are more likely to find basic access here than in other place types in this selection.';
  }

  return 'It is the strongest option in this selection, but the overall access level still needs attention.';
}

function NarrativeTakeaway({ data, filters }: { data: DashboardResponse; filters: DashboardFilters }) {
  const weakest = cleanFindingLabel(data.metrics.weakestParameter || 'accessibility');
  const bestType = data.metrics.bestType || 'one place type';
  const selection = buildSelectionLabel(filters);
  const bestTypeScore = data.charts.locationTypeScores.find((item) => item.name === data.metrics.bestType)?.score;
  const bestTypeMessage = buildAverageComparison(bestTypeScore ?? null, data.metrics.overallScore);

  return (
    <section className="panel takeaway-panel" aria-label="Dashboard takeaway">
      <span className="takeaway-kicker">What this selection says</span>
      <div className="takeaway-grid">
        <article>
          <strong>{data.metrics.totalLocations.toLocaleString()}</strong>
          <span>checks in {selection}</span>
          <p>{data.metrics.statesCovered.toLocaleString()} states and {data.metrics.districtsCovered.toLocaleString()} districts are represented.</p>
        </article>
        <article>
          <strong>{bestType}</strong>
          <span>best performer</span>
          <p>{bestTypeMessage}</p>
        </article>
        <article>
          <strong>{weakest}</strong>
          <span>urgent barrier</span>
          <p>This updates with your filters and shows the feature most often failing in the current selection.</p>
        </article>
      </div>
    </section>
  );
}

function InternalRoutesDonuts({ rows }: { rows: ParameterScore[] }) {
  if (rows.length === 0) {
    return null;
  }

  const averageScore = Math.round(rows.reduce((sum, row) => sum + row.score, 0) / rows.length);
  const weakest = [...rows].sort((a, b) => a.score - b.score)[0];

  return (
    <aside className="internal-routes-donuts" aria-label="Internal routes parameter availability">
      <div className="mini-donut-heading">
        <h3>Can people move around independently?</h3>
        <p>Internal routes show whether visitors can find their way, use stairs safely, and follow tactile paths after entering.</p>
      </div>
      <div className="internal-route-summary">
        <strong>{averageScore}%</strong>
        <span>average internal route access</span>
      </div>
      <div className="mini-donut-grid">
        {rows.map((row) => (
          <article key={row.key} className="mini-donut-card">
            <div
              className="mini-donut"
              style={{ '--score': `${Math.max(0, Math.min(row.score, 100))}%` } as React.CSSProperties}
              aria-hidden="true"
            >
              <span>{Math.round(row.score)}%</span>
            </div>
            <div>
              <strong>{readableParameterLabel(row.label)}</strong>
              <small>{row.available.toLocaleString()} available</small>
            </div>
          </article>
        ))}
      </div>
      <p className="internal-route-gap">
        Biggest barrier: <strong>{readableParameterLabel(weakest.label)}</strong>
      </p>
    </aside>
  );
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
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'done' | 'error'>('idle');

  const counterRef = useCounterRef(dashboardData?.metrics.totalAuditedLocations ?? 0);
  const appUsersRef = useCounterRef(dashboardData ? 15000 : 0, 2000, 600);
  const mapClicksRef = useCounterRef(dashboardData ? 85000 : 0, 2200, 800);
  useScrollReveal(Boolean(dashboardData && !loadError));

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


  function handleSelectLocation(rowId: string) {
    setSelectedRowId(rowId);
    setIsDetailOpen(true);
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadStatus('uploading');
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/accessibility/upload', { method: 'POST', body: form });
      if (!res.ok) throw new Error();
      setUploadStatus('done');
      setTimeout(() => {
        setUploadStatus('idle');
        setFilters({ ...defaultFilters });
      }, 2000);
    } catch {
      setUploadStatus('error');
      setTimeout(() => setUploadStatus('idle'), 3000);
    }
    e.target.value = '';
  }

  const parameterScoreMap = new Map(dashboardData.charts.parameterScores.map((item) => [item.key, item]));
  const internalRoutesRows = dashboardData.schema.categories
    .find((category) => category.title === 'Internal Routes')
    ?.columns.map((column) => parameterScoreMap.get(column))
    .filter((item): item is ParameterScore => Boolean(item)) ?? [];
  const weakestCategory = dashboardData.schema.categories
    .map((category) => {
      const rows = category.columns
        .map((column) => parameterScoreMap.get(column))
        .filter((item): item is ParameterScore => Boolean(item));
      const score = rows.length ? Math.round(rows.reduce((sum, row) => sum + row.score, 0) / rows.length) : 0;
      return { title: category.title, score };
    })
    .sort((a, b) => a.score - b.score)[0];

  return (
    <main className="dashboard-shell">
      <section className="hero panel">
        <div>
          <div className="hero-logo-row" aria-label="Project partners">
            <span className="hero-logo-tile">
              <img src="/logos/apd-logo.png" alt="The Association of People with Disability" />
            </span>
            <span className="hero-logo-tile">
              <img src="/logos/yta-logo.jpg" alt="Yes To Access" />
            </span>
          </div>
          <span className="eyebrow">Yes to Access Dashboard</span>
          <h1>Turning accessibility checks into evidence for action.</h1>
          <p>
            Yes to Access was created to make accessibility visible, measurable, and actionable. This dashboard brings
            together citizen-led accessibility checks from public places across India, helping identify where people face
            barriers, which features are missing, and where urgent improvements are needed.
          </p>
        </div>
        <div className="hero-right-col">
          <div className="hero-counter" aria-label="Total accessibility checked records">
            <span className="hero-counter-eyebrow">locations audited</span>
            <strong ref={counterRef} aria-live="polite" suppressHydrationWarning>0</strong>
            <span className="hero-counter-label">accessibility checked records</span>
          </div>
          <div className="hero-engagement-stats" aria-label="App usage">
            <div>
              <strong>15,000+</strong>
              <span>app users</span>
            </div>
            <div>
              <strong>85,000+</strong>
              <span>map clicks</span>
            </div>
          </div>
        </div>
        <div className="dashboard-skyline" aria-hidden="true">
          <img src="/images/dashboard-skyline.png" alt="" />
        </div>
      </section>

      <FilterBar
        filters={filters}
        states={dashboardData.options.states}
        districts={dashboardData.options.districts}
        locationTypes={dashboardData.options.locationTypes}
        couponCodes={dashboardData.options.couponCodes}
        onChange={setFilters}
        onClear={() => setFilters({ ...defaultFilters })}
      />

      {emptyState ? (
        <section className="panel empty-state" aria-live="polite">
          <h2>No matching rows</h2>
          <p>This filter combination is too narrow. Clear one filter first, then tighten the view again from the broader result set.</p>
        </section>
      ) : (
        <>
          <NarrativeTakeaway data={dashboardData} filters={filters} />

          <section className="panel section-card map-highlight">
            <div className="section-heading map-highlight-header">
              <div>
                <h2>Audited places {buildMapHeading(filters)}</h2>
                <p className="section-note map-highlight-copy">
                  Each pin marks an accessibility check. Click a location to open its score, place type, and detailed barriers.
                </p>
              </div>
              <div className="map-highlight-stats" aria-label="Mapped location summary">
                <div>
                  <strong>{dashboardData.map.visibleCount.toLocaleString()}</strong>
                  <span>shown on map</span>
                </div>
                <div>
                  <strong>{dashboardData.map.totalMappable.toLocaleString()}</strong>
                  <span>with coordinates</span>
                </div>
              </div>
            </div>
            <AccessibilityMap
              points={dashboardData.map.points}
              totalMappable={dashboardData.map.totalMappable}
              visibleCount={dashboardData.map.visibleCount}
              onSelectLocation={handleSelectLocation}
              selectedLocationId={dashboardData.selectedRowId}
            />
          </section>

          <div className="ramp-internal-layout">
            <section className="panel section-card chart-card">
              <div className="section-heading compact">
                <div>
                  <h2>Ramps are present. But are they usable?</h2>
                </div>
                <p className="section-note">A ramp only helps when its slope supports independent movement. This view separates gentle, manageable, and too-steep ramp values.</p>
              </div>
              <EntranceRampValueChart data={dashboardData.charts.entranceRampValues} />
              <p className="chart-insight">
                Use this view to separate ramp presence from ramp quality; the most useful fix is the one that makes independent entry possible.
              </p>
            </section>

            <section className="panel section-card internal-routes-panel">
              <InternalRoutesDonuts rows={internalRoutesRows} />
            </section>
          </div>

          <section className="panel section-card parameter-highlight">
            <div className="section-heading compact">
              <div>
                <h2>Grouped accessibility parameters</h2>
              </div>
              <p className="section-note">Grouped by Parking, Approach, Entrance, Internal Routes, and Toilet so each category is easier to compare at a glance.</p>
            </div>
            <GroupedParameterChart data={dashboardData.charts.parameterScores} groups={dashboardData.schema.categories} />
            {weakestCategory && (
              <p className="chart-insight">
                The weakest journey area in this selection is {weakestCategory.title}, averaging {weakestCategory.score}% availability across its measured features.
              </p>
            )}
          </section>
        </>
      )}

      <DetailDrawer location={isDetailLoading ? null : detailData} onClose={() => setIsDetailOpen(false)} />

      <div className="upload-footer">
        <label className="upload-btn-subtle">
          <input type="file" accept=".csv" onChange={handleUpload} hidden />
          {uploadStatus === 'uploading' && 'Uploading...'}
          {uploadStatus === 'done' && 'Updated!'}
          {uploadStatus === 'error' && 'Upload failed'}
          {uploadStatus === 'idle' && 'Upload new CSV'}
        </label>
      </div>
    </main>
  );
}
