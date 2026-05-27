'use client';

import 'leaflet/dist/leaflet.css';

import { useEffect, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';

import type { DashboardMapPoint } from '@/types/api';

interface AccessibilityMapProps {
  points: DashboardMapPoint[];
  totalMappable: number;
  visibleCount: number;
  onSelectLocation: (rowId: string) => void;
  selectedLocationId?: string | null;
}

function escapeHtml(value: string | number) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildPopupHtml(point: DashboardMapPoint) {
  return `
    <strong>${escapeHtml(point.locationType)}</strong><br />
    ${escapeHtml(point.city)}, ${escapeHtml(point.district)}, ${escapeHtml(point.state)}<br />
    Missing features: ${escapeHtml(point.missingFeaturesCount)}
  `;
}

function CanvasPointLayer({
  points,
  selectedLocationId,
  onSelectLocation
}: {
  points: DashboardMapPoint[];
  selectedLocationId?: string | null;
  onSelectLocation: (rowId: string) => void;
}) {
  const map = useMap();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameRef = useRef<number | null>(null);
  const pointsRef = useRef(points);
  const selectedLocationIdRef = useRef(selectedLocationId);
  const onSelectLocationRef = useRef(onSelectLocation);

  useEffect(() => {
    pointsRef.current = points;
    selectedLocationIdRef.current = selectedLocationId;
    onSelectLocationRef.current = onSelectLocation;
  }, [points, selectedLocationId, onSelectLocation]);

  useEffect(() => {
    const canvas = L.DomUtil.create('canvas', 'map-point-canvas') as HTMLCanvasElement;
    const pane = map.getPanes().overlayPane;
    const ctx = canvas.getContext('2d');
    canvasRef.current = canvas;
    canvas.style.pointerEvents = 'none';
    pane.appendChild(canvas);

    const draw = () => {
      if (!ctx) return;

      const size = map.getSize();
      const topLeft = map.containerPointToLayerPoint([0, 0]);
      const dpr = window.devicePixelRatio || 1;

      canvas.width = size.x * dpr;
      canvas.height = size.y * dpr;
      canvas.style.width = `${size.x}px`;
      canvas.style.height = `${size.y}px`;
      L.DomUtil.setPosition(canvas, topLeft);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size.x, size.y);

      const bounds = map.getBounds().pad(0.08);
      const selectedId = selectedLocationIdRef.current;

      ctx.fillStyle = 'rgba(22, 135, 201, 0.72)';
      for (const point of pointsRef.current) {
        if (!bounds.contains([point.latitude, point.longitude])) continue;
        const containerPoint = map.latLngToContainerPoint([point.latitude, point.longitude]);
        ctx.beginPath();
        ctx.arc(containerPoint.x, containerPoint.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      if (selectedId) {
        const selected = pointsRef.current.find((point) => point.rowId === selectedId);
        if (selected && bounds.contains([selected.latitude, selected.longitude])) {
          const containerPoint = map.latLngToContainerPoint([selected.latitude, selected.longitude]);
          ctx.beginPath();
          ctx.arc(containerPoint.x, containerPoint.y, 6, 0, Math.PI * 2);
          ctx.fillStyle = '#1a1026';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(containerPoint.x, containerPoint.y, 3.5, 0, Math.PI * 2);
          ctx.fillStyle = '#ffe3c7';
          ctx.fill();
        }
      }
    };

    const scheduleDraw = () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }
      frameRef.current = requestAnimationFrame(() => {
        frameRef.current = null;
        draw();
      });
    };

    const handleClick = (event: L.LeafletMouseEvent) => {
      const clickPoint = map.latLngToContainerPoint(event.latlng);
      const bounds = map.getBounds().pad(0.08);
      let closest: DashboardMapPoint | null = null;
      let closestDistance = Number.POSITIVE_INFINITY;

      for (const point of pointsRef.current) {
        if (!bounds.contains([point.latitude, point.longitude])) continue;
        const containerPoint = map.latLngToContainerPoint([point.latitude, point.longitude]);
        const distance = clickPoint.distanceTo(containerPoint);
        if (distance < closestDistance) {
          closest = point;
          closestDistance = distance;
        }
      }

      if (!closest || closestDistance > 10) return;

      L.popup({ closeButton: true, autoPan: true })
        .setLatLng([closest.latitude, closest.longitude])
        .setContent(buildPopupHtml(closest))
        .openOn(map);
      onSelectLocationRef.current(closest.rowId);
    };

    map.on('move zoom resize zoomend moveend', scheduleDraw);
    map.on('click', handleClick);
    scheduleDraw();

    return () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }
      map.off('move zoom resize zoomend moveend', scheduleDraw);
      map.off('click', handleClick);
      pane.removeChild(canvas);
      canvasRef.current = null;
    };
  }, [map]);

  useEffect(() => {
    if (canvasRef.current) {
      map.fire('resize');
    }
  }, [map, points, selectedLocationId]);

  return null;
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
    return <div className="map-empty">No mapped locations match these filters yet. Try widening the selection or checking rows with Latitude and Longitude values.</div>;
  }

  return (
    <div className="map-wrap">
      <MapContainer
        center={center}
        zoom={5}
        minZoom={4}
        maxBounds={[[5, 58], [42, 102]]}
        maxBoundsViscosity={1.0}
        scrollWheelZoom
        className="leaflet-map"
      >
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <CanvasPointLayer points={points} selectedLocationId={selectedLocationId} onSelectLocation={onSelectLocation} />
      </MapContainer>
    </div>
  );
}
