'use client';

import 'leaflet/dist/leaflet.css';

import { useMemo } from 'react';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import L from 'leaflet';

import type { DashboardMapPoint } from '@/types/api';

interface AccessibilityMapProps {
  points: DashboardMapPoint[];
  totalMappable: number;
  visibleCount: number;
  onSelectLocation: (rowId: string) => void;
  selectedLocationId?: string | null;
}

function buildMarker(isSelected: boolean) {
  const color = '#0a9396';
  const border = isSelected ? '#001219' : '#e9d8a6';

  return L.divIcon({
    className: 'map-pin-wrap',
    html: `<span class="map-pin" style="background:${color}; border-color:${border}"></span>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12]
  });
}

export function AccessibilityMap({ points, totalMappable, visibleCount, onSelectLocation, selectedLocationId }: AccessibilityMapProps) {
  const center = useMemo(() => {
    if (points.length === 0) {
      return [22.9734, 78.6569] as [number, number];
    }

    const latitude = points.reduce((sum, item) => sum + item.latitude, 0) / points.length;
    const longitude = points.reduce((sum, item) => sum + item.longitude, 0) / points.length;
    return [latitude, longitude] as [number, number];
  }, [points]);

  if (points.length === 0) {
    return <div className="map-empty">No valid Latitude and Longitude values are available for the current selection.</div>;
  }

  return (
    <div className="map-wrap">
      <div className="map-note">Showing {visibleCount.toLocaleString()} of {totalMappable.toLocaleString()} mappable rows from the backend.</div>
      <MapContainer center={center} zoom={5} scrollWheelZoom className="leaflet-map">
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {points.map((point) => (
          <Marker
            key={point.rowId}
            position={[point.latitude, point.longitude]}
            icon={buildMarker(selectedLocationId === point.rowId)}
            eventHandlers={{ click: () => onSelectLocation(point.rowId) }}
          >
            <Popup>
              <strong>{point.couponCode || 'Blank Coupon Code'}</strong>
              <br />
              {point.city}, {point.district}, {point.state}
              <br />
              {point.locationType}
              <br />
              Score: {point.score}%
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
