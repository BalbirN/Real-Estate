import {
  Compass,
  Maximize2,
  Minimize2,
  Move,
  Pause,
  Play,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PublicProperty } from '../shared/types';

import imgTourLiving from '../assets/images/tour_360_villa_living_1795842722276.jpg';
import imgTourTerrace from '../assets/images/tour_360_infinity_terrace_1795842725514.jpg';
import imgTourMaster from '../assets/images/tour_360_master_suite_1795842724142.jpg';
import imgAerialEstate from '../assets/images/vibrant_drone_estate_orbit_1795841680520.jpg';
import imgAerialRidge from '../assets/images/vibrant_drone_ridge_reveal_1795841680275.jpg';

const IMG_TOUR_LIVING = imgTourLiving;
const IMG_TOUR_TERRACE = imgTourTerrace;
const IMG_TOUR_MASTER = imgTourMaster;
const IMG_AERIAL_ESTATE = imgAerialEstate;
const IMG_AERIAL_RIDGE = imgAerialRidge;

export interface TourScene {
  id: string;
  label: string;
  caption: string;
  imageUrl: string;
  initialYaw: number;
  hotspots: {
    targetSceneId: string;
    label: string;
    /** Normalized horizontal position in [0, 1] across the primary panorama */
    u: number;
    /** Vertical offset from horizon in [-0.3, 0.3] */
    v: number;
  }[];
}

function buildPropertyTourScenes(property: PublicProperty): TourScene[] {
  const coverUrl = property.media.find((m) => m.isCover)?.url || property.media[0]?.url;

  if (property.category === 'Land / Plots') {
    return [
      {
        id: 'ridge-overview',
        label: 'Ridge Panorama',
        caption: `${property.locality}, ${property.city} — Elevated 360° mountain & valley aspect`,
        imageUrl: coverUrl || IMG_AERIAL_RIDGE,
        initialYaw: 0,
        hotspots: [{ targetSceneId: 'valley-aspect', label: 'Explore Sunset Crest', u: 0.68, v: 0.04 }],
      },
      {
        id: 'valley-aspect',
        label: 'Sunset Crest',
        caption: 'Panoramic ridge boundary & surrounding cedar slopes',
        imageUrl: IMG_AERIAL_ESTATE,
        initialYaw: 25,
        hotspots: [{ targetSceneId: 'ridge-overview', label: 'Return to Parcel Overview', u: 0.28, v: 0.06 }],
      },
    ];
  }

  if (property.category === 'Commercial' || property.category === 'Investment') {
    return [
      {
        id: 'exterior-plaza',
        label: 'Architectural Plaza',
        caption: `${property.title} — Primary commercial frontage & approach`,
        imageUrl: coverUrl || IMG_TOUR_LIVING,
        initialYaw: 0,
        hotspots: [{ targetSceneId: 'interior-lounge', label: 'Step Inside Pavilion', u: 0.56, v: 0.04 }],
      },
      {
        id: 'interior-lounge',
        label: 'Executive Interior',
        caption: 'Warm natural stone, double-height glass & natural daylighting',
        imageUrl: IMG_TOUR_LIVING,
        initialYaw: -15,
        hotspots: [{ targetSceneId: 'exterior-plaza', label: 'Return to Plaza View', u: 0.24, v: 0.04 }],
      },
    ];
  }

  // Luxury Villas, Mountain Homes, Hospitality & Residential Estates
  const scenes: TourScene[] = [
    {
      id: 'great-room',
      label: 'Great Room',
      caption: 'Vaulted cedar pavilion, hearth lounge & panoramic valley glazing',
      imageUrl: IMG_TOUR_LIVING,
      initialYaw: 0,
      hotspots: [
        { targetSceneId: 'infinity-terrace', label: 'Step onto Infinity Terrace', u: 0.24, v: 0.06 },
        { targetSceneId: 'master-suite', label: 'Enter Master Suite', u: 0.74, v: 0.02 },
      ],
    },
    {
      id: 'infinity-terrace',
      label: 'Infinity Terrace',
      caption: 'Cantilevered stone veranda, pergola lounge & mountain horizon',
      imageUrl: IMG_TOUR_TERRACE,
      initialYaw: 12,
      hotspots: [
        { targetSceneId: 'great-room', label: 'Enter Great Room', u: 0.28, v: 0.04 },
        { targetSceneId: 'master-suite', label: 'Visit Master Suite', u: 0.76, v: 0.06 },
      ],
    },
    {
      id: 'master-suite',
      label: 'Master Suite',
      caption: 'Corner mountain-view sanctuary, soaking tub alcove & private hearth',
      imageUrl: IMG_TOUR_MASTER,
      initialYaw: -8,
      hotspots: [
        { targetSceneId: 'great-room', label: 'Back to Great Room', u: 0.78, v: 0.05 },
        { targetSceneId: 'infinity-terrace', label: 'View Infinity Terrace', u: 0.34, v: 0.04 },
      ],
    },
  ];

  if (coverUrl) {
    scenes.push({
      id: 'property-exterior',
      label: 'Estate Exterior',
      caption: `${property.locality}, ${property.city} — Signature residence elevation`,
      imageUrl: coverUrl,
      initialYaw: 0,
      hotspots: [{ targetSceneId: 'great-room', label: 'Step Inside Great Room', u: 0.5, v: 0.05 }],
    });
  }

  return scenes;
}

function isSafeHttpsUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function compassLabel(deg: number): string {
  const normalized = ((deg % 360) + 360) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round(normalized / 45) % 8;
  return `${dirs[idx]} · ${String(Math.round(normalized)).padStart(3, '0')}°`;
}

interface VirtualTour360ViewerProps {
  property: PublicProperty;
}

export function VirtualTour360Viewer({ property }: VirtualTour360ViewerProps) {
  const scenes = useMemo(() => buildPropertyTourScenes(property), [property]);
  const [activeSceneId, setActiveSceneId] = useState<string>(scenes[0].id);
  const [autoRotate, setAutoRotate] = useState(true);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [headingDeg, setHeadingDeg] = useState(0);
  const [zoomLevel, setZoomLevel] = useState(1.18); // 1.0 (wide) -> 1.85 (zoomed in)

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  // Camera state stored in refs for silky 60fps rAF loop without React re-render overhead
  const yawRef = useRef<number>(0); // degrees, continuous 0..360+
  const pitchRef = useRef<number>(0); // normalized -1..1 vertical tilt
  const velYawRef = useRef<number>(0);
  const velPitchRef = useRef<number>(0);
  const zoomRef = useRef<number>(1.18);
  const targetZoomRef = useRef<number>(1.18);
  const draggingRef = useRef<boolean>(false);
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const autoRotateRef = useRef<boolean>(true);
  const hotspotOverlayRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const activeScene = useMemo(
    () => scenes.find((s) => s.id === activeSceneId) || scenes[0],
    [scenes, activeSceneId]
  );

  // Reset scene when property changes
  useEffect(() => {
    setActiveSceneId(scenes[0].id);
    yawRef.current = scenes[0].initialYaw;
    pitchRef.current = 0;
    velYawRef.current = 0;
    velPitchRef.current = 0;
    targetZoomRef.current = 1.18;
    zoomRef.current = 1.18;
    setZoomLevel(1.18);
  }, [scenes]);

  // Keep autoRotateRef synced
  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  // Load current scene panorama image
  useEffect(() => {
    setImageLoaded(false);
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      imgRef.current = img;
      setImageLoaded(true);
    };
    img.onerror = () => {
      // Fallback to living room panorama if cover image fails
      if (activeScene.imageUrl !== IMG_TOUR_LIVING) {
        img.src = IMG_TOUR_LIVING;
      }
    };
    img.src = activeScene.imageUrl;
  }, [activeScene.imageUrl]);

  // Sync fullscreen change listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Main 60fps seamless 360° cylindrical panorama render loop (mirrored-wrap for zero seam!)
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let headingThrottle = 0;

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // Smooth inertial camera physics
      if (!draggingRef.current) {
        if (Math.abs(velYawRef.current) > 0.002 || Math.abs(velPitchRef.current) > 0.0005) {
          yawRef.current += velYawRef.current;
          pitchRef.current = Math.max(-1, Math.min(1, pitchRef.current + velPitchRef.current));
          velYawRef.current *= 0.92;
          velPitchRef.current *= 0.9;
        } else if (autoRotateRef.current) {
          yawRef.current += 6.2 * dt; // Gentle luxury showroom orbit
        }
      }

      // Smooth zoom interpolation
      zoomRef.current += (targetZoomRef.current - zoomRef.current) * 0.14;

      const canvas = canvasRef.current;
      const img = imgRef.current;

      if (canvas && img && img.complete && img.naturalWidth > 0) {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const targetW = Math.max(1, Math.round(rect.width * dpr));
        const targetH = Math.max(1, Math.round(rect.height * dpr));
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          const cw = canvas.width;
          const ch = canvas.height;

          // Scale panorama height generously so vertical tilt & zoom never reveal edges
          const baseScale = Math.max((ch * 1.24) / img.naturalHeight, (cw * 1.55) / img.naturalWidth);
          const scale = baseScale * zoomRef.current;
          const drawW = img.naturalWidth * scale;
          const drawH = img.naturalHeight * scale;

          // Map yaw (0..360 deg) across a seamless mirrored 2-tile cycle (2 * drawW)
          const cycleW = drawW * 2;
          const normalizedYaw = (((yawRef.current % 360) + 360) % 360) / 360;
          const scrollX = normalizedYaw * cycleW;

          // Vertical pitch offset within safe image height margin
          const maxVertPan = Math.max(0, (drawH - ch) * 0.48);
          const drawY = (ch - drawH) * 0.5 - pitchRef.current * maxVertPan;

          ctx.clearRect(0, 0, cw, ch);

          // Draw enough alternating normal + mirrored tiles to cover full viewport width cleanly
          const startTile = Math.floor((scrollX - cw * 0.5) / drawW) - 1;
          const endTile = Math.ceil((scrollX + cw * 1.5) / drawW) + 1;

          for (let tile = startTile; tile <= endTile; tile++) {
            const tileX = tile * drawW - scrollX + cw * 0.5;
            if (tileX + drawW < -2 || tileX > cw + 2) continue;

            const isMirrored = ((tile % 2) + 2) % 2 === 1;
            ctx.save();
            if (isMirrored) {
              ctx.translate(tileX + drawW, drawY);
              ctx.scale(-1, 1);
              ctx.drawImage(img, 0, 0, drawW + 1, drawH);
            } else {
              ctx.drawImage(img, tileX, drawY, drawW + 1, drawH);
            }
            ctx.restore();
          }

          // Project in-scene spatial hotspots onto primary non-mirrored panorama coordinates
          const cssW = rect.width;
          const cssH = rect.height;
          const drawWCss = drawW / dpr;
          const drawHCss = drawH / dpr;
          const scrollXCss = scrollX / dpr;
          const cycleWCss = drawWCss * 2;
          const drawYCss = drawY / dpr;

          activeScene.hotspots.forEach((hs) => {
            const btn = hotspotOverlayRefs.current[hs.targetSceneId];
            if (!btn) return;
            const worldX = hs.u * drawWCss;
            // Shortest wrapped screen delta across the 2*drawW cycle
            let dx = worldX - scrollXCss;
            dx = ((((dx + cycleWCss * 0.5) % cycleWCss) + cycleWCss) % cycleWCss) - cycleWCss * 0.5;
            const screenX = cssW * 0.5 + dx;
            const screenY = drawYCss + drawHCss * (0.5 + hs.v);

            const visible = screenX > 48 && screenX < cssW - 48 && screenY > 56 && screenY < cssH - 64;
            btn.style.opacity = visible ? '1' : '0';
            btn.style.pointerEvents = visible ? 'auto' : 'none';
            btn.style.transform = `translate3d(${screenX}px, ${screenY}px, 0) translate(-50%, -50%)`;
          });
        }
      }

      // Throttled compass readout update (~10Hz)
      if (now - headingThrottle > 100) {
        headingThrottle = now;
        setHeadingDeg(((yawRef.current % 360) + 360) % 360);
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeScene]);

  const handleSelectScene = useCallback(
    (sceneId: string) => {
      const next = scenes.find((s) => s.id === sceneId);
      if (!next) return;
      setActiveSceneId(next.id);
      yawRef.current = next.initialYaw;
      pitchRef.current = 0;
      velYawRef.current = 0;
      velPitchRef.current = 0;
    },
    [scenes]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    setIsDragging(true);
    setHasInteracted(true);
    setAutoRotate(false);
    velYawRef.current = 0;
    velPitchRef.current = 0;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastPointerRef.current.x;
    const dy = e.clientY - lastPointerRef.current.y;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };

    const yawDelta = -dx * (0.24 / zoomRef.current);
    const pitchDelta = -dy * (0.0045 / zoomRef.current);

    yawRef.current += yawDelta;
    pitchRef.current = Math.max(-1, Math.min(1, pitchRef.current + pitchDelta));
    velYawRef.current = yawDelta * 0.65;
    velPitchRef.current = pitchDelta * 0.5;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setIsDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    setHasInteracted(true);
    const next = Math.max(1.0, Math.min(1.85, targetZoomRef.current - e.deltaY * 0.0008));
    targetZoomRef.current = next;
    setZoomLevel(next);
  };

  const adjustZoom = (delta: number) => {
    setHasInteracted(true);
    const next = Math.max(1.0, Math.min(1.85, targetZoomRef.current + delta));
    targetZoomRef.current = next;
    setZoomLevel(next);
  };

  const handleResetView = () => {
    yawRef.current = activeScene.initialYaw;
    pitchRef.current = 0;
    velYawRef.current = 0;
    velPitchRef.current = 0;
    targetZoomRef.current = 1.18;
    setZoomLevel(1.18);
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be restricted in embedded preview iframes; gracefully ignore
    }
  };

  // Optional external Matterport / 360° embed URL support when provided on a property
  if (isSafeHttpsUrl(property.virtualTourUrl)) {
    return (
      <div className="space-y-3">
        <div className="relative aspect-[4/3] w-full rounded-sm overflow-hidden border border-[#E7E4DC] bg-[#141513]">
          <iframe
            src={property.virtualTourUrl}
            title={`360° Virtual Tour — ${property.title}`}
            className="w-full h-full border-0"
            allow="xr-spatial-tracking; fullscreen"
            loading="lazy"
          />
        </div>
        <p className="text-[11px] text-[#64615A]">
          Interactive 360° virtual walkthrough for {property.title}.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Interactive 360° Panorama Stage */}
      <div
        ref={containerRef}
        className={`relative w-full overflow-hidden border border-[#E7E4DC] bg-[#141513] select-none ${
          isFullscreen ? 'h-screen rounded-none' : 'aspect-[4/3] rounded-sm'
        }`}
      >
        {/* Drag / Wheel Interactive Surface */}
        <div
          role="application"
          aria-label={`Interactive 360-degree virtual tour of ${activeScene.label}. Click and drag to look around.`}
          tabIndex={0}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') {
              setAutoRotate(false);
              yawRef.current -= 14;
            } else if (e.key === 'ArrowRight') {
              setAutoRotate(false);
              yawRef.current += 14;
            } else if (e.key === 'ArrowUp') {
              pitchRef.current = Math.max(-1, pitchRef.current - 0.15);
            } else if (e.key === 'ArrowDown') {
              pitchRef.current = Math.min(1, pitchRef.current + 0.15);
            }
          }}
          className={`relative w-full h-full touch-none focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C7A977] ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <canvas ref={canvasRef} className="block w-full h-full" />

          {!imageLoaded && (
            <div className="absolute inset-0 bg-[#141513] flex items-center justify-center">
              <div className="text-xs font-mono text-[#C7A977] tracking-widest animate-pulse">
                LOADING 360° VIEW…
              </div>
            </div>
          )}

          {/* Spatial In-Scene Navigation Hotspots */}
          {imageLoaded &&
            activeScene.hotspots.map((hs) => (
              <button
                key={hs.targetSceneId}
                ref={(el) => {
                  hotspotOverlayRefs.current[hs.targetSceneId] = el;
                }}
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  handleSelectScene(hs.targetSceneId);
                }}
                style={{ opacity: 0, pointerEvents: 'none' }}
                className="absolute top-0 left-0 z-20 inline-flex items-center gap-2 px-3 py-1.5 rounded-sm bg-[#141513]/80 hover:bg-[#0F3D2E] border border-[#C7A977]/60 backdrop-blur-md text-[11px] font-medium text-[#FAF9F6] shadow-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <span className="w-2 h-2 rounded-full bg-[#C7A977] ring-4 ring-[#C7A977]/25 shrink-0" />
                <span>{hs.label}</span>
              </button>
            ))}
        </div>

        {/* Top-Left: Live Compass Azimuth & 360° Tag */}
        <div className="pointer-events-none absolute top-3 left-3 z-30 flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-[#141513]/75 backdrop-blur-md border border-white/15 text-[11px] font-mono text-[#E7D7BA] tabular-nums">
            <Compass className="w-3.5 h-3.5 text-[#C7A977]" />
            <span>360° · {compassLabel(headingDeg)}</span>
          </div>
        </div>

        {/* Top-Right: Discreet Architectural Tour Controls */}
        <div className="absolute top-3 right-3 z-30 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => adjustZoom(0.18)}
            disabled={zoomLevel >= 1.84}
            aria-label="Zoom in"
            title="Zoom in"
            className="w-8 h-8 rounded-sm bg-[#141513]/75 hover:bg-[#141513] disabled:opacity-40 backdrop-blur-md border border-white/15 text-[#FAF9F6] inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => adjustZoom(-0.18)}
            disabled={zoomLevel <= 1.01}
            aria-label="Zoom out"
            title="Zoom out"
            className="w-8 h-8 rounded-sm bg-[#141513]/75 hover:bg-[#141513] disabled:opacity-40 backdrop-blur-md border border-white/15 text-[#FAF9F6] inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setAutoRotate((prev) => !prev)}
            aria-label={autoRotate ? 'Pause 360° orbit' : 'Resume 360° orbit'}
            title={autoRotate ? 'Pause orbit' : 'Auto-orbit'}
            className="w-8 h-8 rounded-sm bg-[#141513]/75 hover:bg-[#141513] backdrop-blur-md border border-white/15 text-[#C7A977] inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
          </button>
          <button
            type="button"
            onClick={handleResetView}
            aria-label="Reset camera angle"
            title="Reset view"
            className="w-8 h-8 rounded-sm bg-[#141513]/75 hover:bg-[#141513] backdrop-blur-md border border-white/15 text-[#FAF9F6] inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen tour' : 'Fullscreen 360° tour'}
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            className="w-8 h-8 rounded-sm bg-[#141513]/75 hover:bg-[#141513] backdrop-blur-md border border-white/15 text-[#FAF9F6] inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Bottom Caption & Gentle Drag Cue */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#141513]/85 via-[#141513]/35 to-transparent px-4 pt-8 pb-3 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-[#E7D7BA] tracking-wide">
              {activeScene.label}
            </div>
            <div className="text-xs text-stone-200 truncate">{activeScene.caption}</div>
          </div>

          {!hasInteracted && (
            <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-[#141513]/70 border border-white/15 text-[11px] text-stone-200 whitespace-nowrap shrink-0">
              <Move className="w-3 h-3 text-[#C7A977]" />
              <span>Drag to look 360°</span>
            </div>
          )}
        </div>
      </div>

      {/* Room / Vantage Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Virtual tour spaces">
          {scenes.map((scene) => {
            const isActive = scene.id === activeScene.id;
            return (
              <button
                key={scene.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectScene(scene.id)}
                className={`min-h-[34px] px-3 py-1 rounded-sm text-xs font-medium border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#141513] border-[#141513] text-[#FAF9F6]'
                    : 'bg-[#FAF9F6] border-[#E7E4DC] text-[#64615A] hover:border-[#C7A977] hover:text-[#171916]'
                }`}
              >
                {scene.label}
              </button>
            );
          })}
        </div>
        <span className="text-[11px] text-[#64615A]">
          Drag or use arrow keys to pan
        </span>
      </div>
    </div>
  );
}
