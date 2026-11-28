import { Pause, Play } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';

export interface DroneShot {
  id: string;
  label: string;
  src: string;
  alt: string;
  motionClass: string;
  objectPosition: string;
}

export const HERO_DRONE_SHOTS: DroneShot[] = [
  {
    id: 'pool-sweep',
    label: 'Pool Sweep',
    src: '/src/assets/images/vibrant_drone_pool_sweep_1795841676920.jpg',
    alt: 'Vibrant sunlit aerial drone sweep over a Himalayan stone-and-timber ridge villa with a cantilevered turquoise infinity pool and golden mountain peaks',
    motionClass: 'drone-motion-terrace',
    objectPosition: '50% 52%',
  },
  {
    id: 'estate-orbit',
    label: 'Estate Orbit',
    src: '/src/assets/images/vibrant_drone_estate_orbit_1795841680520.jpg',
    alt: 'Sweeping elevated aerial drone orbit around a luxury hillside stone estate, glowing turquoise pool, firepit courtyard, and sunlit Himalayan ridges',
    motionClass: 'drone-motion-orbit',
    objectPosition: '50% 50%',
  },
  {
    id: 'ridge-reveal',
    label: 'Ridge Reveal',
    src: '/src/assets/images/vibrant_drone_ridge_reveal_1795841680275.jpg',
    alt: 'Soaring panoramic aerial drone reveal over a terraced Himalayan ridge estate surrounded by emerald cedar forests and snow-kissed peaks',
    motionClass: 'drone-motion-aerial',
    objectPosition: '50% 48%',
  },
];

const SHOT_DURATION_MS = 7800;

interface HeroDroneBackdropProps {
  activeIndex: number;
  isPlaying: boolean;
  tilt: { x: number; y: number };
}

export function HeroDroneBackdrop({ activeIndex, isPlaying, tilt }: HeroDroneBackdropProps) {
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden bg-[#0F1B15] select-none pointer-events-none"
    >
      {/* Interactive gimbal wrapper (smooth pointer parallax on desktop) */}
      <div
        className="absolute -inset-[3%] transition-transform duration-700 ease-out"
        style={{
          transform: `perspective(1800px) translate3d(${tilt.x * -1.15}%, ${tilt.y * -0.9}%, 0) rotateY(${tilt.x * 1.25}deg) rotateX(${tilt.y * -0.95}deg)`,
        }}
      >
        {HERO_DRONE_SHOTS.map((shot, idx) => {
          const isActive = idx === activeIndex;
          const hasFailed = failedSrcs[shot.src];

          return (
            <div
              key={shot.id}
              className={`absolute inset-0 transition-opacity duration-[1800ms] ease-in-out ${
                isActive ? 'opacity-100 z-10' : 'opacity-0 z-0'
              }`}
            >
              {hasFailed ? (
                <div className="w-full h-full bg-gradient-to-br from-[#0F3D2E] via-[#1C3A2C] to-[#141513]" />
              ) : (
                <img
                  src={shot.src}
                  alt={shot.alt}
                  referrerPolicy="no-referrer"
                  loading="eager"
                  decoding="async"
                  onError={() =>
                    setFailedSrcs((prev) => ({
                      ...prev,
                      [shot.src]: true,
                    }))
                  }
                  style={{ objectPosition: shot.objectPosition }}
                  className={`w-full h-full object-cover opacity-100 brightness-[1.03] saturate-[1.12] contrast-[1.03] ${shot.motionClass} ${
                    !isPlaying ? 'drone-paused' : ''
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Luminous warm golden-hour sunlight bloom (zero darkening wash) */}
      <div
        className={`absolute inset-0 z-20 mix-blend-screen drone-haze-drift ${!isPlaying ? 'drone-paused' : ''}`}
        style={{
          background:
            'radial-gradient(ellipse 55% 42% at 24% 18%, rgba(255, 214, 128, 0.24) 0%, rgba(255, 196, 92, 0.08) 46%, transparent 74%)',
        }}
      />

      {/* Feather-light top edge gradient solely for header separation; 100% vibrant center & property */}
      <div className="absolute inset-x-0 top-0 h-28 z-20 bg-gradient-to-b from-[#141513]/38 via-[#141513]/12 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-24 z-20 bg-gradient-to-t from-[#141513]/30 to-transparent" />
    </div>
  );
}

interface HeroDroneControlsProps {
  activeIndex: number;
  isPlaying: boolean;
  onSelectShot: (idx: number) => void;
  onTogglePlay: () => void;
}

/**
 * Ultra-minimal, text-free aerial progress bars & icon-only pause/play toggle
 * so the vibrant full-bleed drone footage remains completely unobstructed.
 */
export function HeroDroneControls({
  activeIndex,
  isPlaying,
  onSelectShot,
  onTogglePlay,
}: HeroDroneControlsProps) {
  return (
    <div
      role="region"
      aria-label="Aerial view controls"
      className="flex items-center justify-end gap-3"
    >
      <div className="flex items-center gap-2">
        {HERO_DRONE_SHOTS.map((shot, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={shot.id}
              type="button"
              onClick={() => onSelectShot(idx)}
              aria-label={`View aerial angle ${idx + 1}: ${shot.label}`}
              aria-pressed={isActive}
              className="group py-3 px-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C7A977]"
            >
              <span
                className={`block h-[3px] rounded-full overflow-hidden transition-all duration-300 ${
                  isActive ? 'w-12 sm:w-14 bg-white/35' : 'w-6 sm:w-8 bg-white/40 group-hover:bg-white/75'
                }`}
              >
                {isActive && (
                  <span
                    key={`${shot.id}-${activeIndex}`}
                    className={`block h-full w-full bg-[#FAF9F6] origin-left ${
                      !isPlaying ? 'drone-paused' : ''
                    }`}
                    style={
                      isPlaying
                        ? {
                            animation: `drone-progress-fill ${SHOT_DURATION_MS}ms linear forwards`,
                          }
                        : { transform: 'scaleX(1)' }
                    }
                  />
                )}
              </span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onTogglePlay}
        aria-label={isPlaying ? 'Pause aerial motion' : 'Play aerial motion'}
        aria-pressed={!isPlaying}
        className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-white/30 bg-[#141513]/35 hover:bg-[#141513]/65 backdrop-blur-md text-white transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C7A977]"
      >
        {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
      </button>
    </div>
  );
}

export function useHeroDroneCamera() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(() => {
    if (typeof window === 'undefined') return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const sectionRef = useRef<HTMLElement | null>(null);
  const rafRef = useRef<number | null>(null);

  // Advance seamlessly through the 3 aerial angles while playing
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_DRONE_SHOTS.length);
    }, SHOT_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [isPlaying, activeIndex]);

  // Respect OS reduced-motion preference dynamically
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setIsPlaying(false);
        setTilt({ x: 0, y: 0 });
      }
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!isPlaying || e.pointerType !== 'mouse' || !sectionRef.current) return;
    const rect = sectionRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2; // -1 to 1
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2; // -1 to 1
    if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    rafRef.current = window.requestAnimationFrame(() => {
      setTilt({
        x: Math.max(-1, Math.min(1, nx)),
        y: Math.max(-1, Math.min(1, ny)),
      });
    });
  };

  const handlePointerLeave = () => {
    if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    setTilt({ x: 0, y: 0 });
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return {
    sectionRef,
    activeIndex,
    isPlaying,
    tilt,
    selectShot: (idx: number) => setActiveIndex(idx),
    togglePlay: () => setIsPlaying((prev) => !prev),
    handlePointerMove,
    handlePointerLeave,
  };
}
