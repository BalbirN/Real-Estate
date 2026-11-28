import { Bookmark, Building2, Check, Eye, MapPin, Orbit, Scale } from 'lucide-react';
import { useState } from 'react';
import { formatINR } from '../shared/formatters';
import type { PublicProperty } from '../shared/types';
import type { QuickViewMediaTab } from './PropertyQuickViewModal';

interface PropertyCardProps {
  property: PublicProperty;
  onSelect: (slug: string) => void;
  onQuickView?: (property: PublicProperty, initialTab?: QuickViewMediaTab) => void;
  isCompared?: boolean;
  compareDisabled?: boolean;
  onToggleCompare?: (property: PublicProperty) => void;
  isSaved?: boolean;
  onToggleSave?: (propertyId: string) => void;
}

export function PropertyCard({
  property,
  onSelect,
  onQuickView,
  isCompared = false,
  compareDisabled = false,
  onToggleCompare,
  isSaved = false,
  onToggleSave,
}: PropertyCardProps) {
  const [imgError, setImgError] = useState(false);
  const cover = property.media.find((m) => m.isCover) || property.media[0];
  const isUnavailable = property.availabilityStatus !== 'available';

  return (
    <article
      className={`group relative bg-white border rounded-md overflow-hidden flex flex-col shadow-[0_1px_2px_rgba(20,21,19,0.04)] hover:scale-[1.015] hover:shadow-[0_16px_36px_-12px_rgba(20,21,19,0.16)] transition-[transform,box-shadow,border-color] duration-300 ease-out will-change-transform motion-reduce:transition-none motion-reduce:hover:scale-100 ${
        isCompared
          ? 'border-[#0F3D2E] ring-1 ring-[#0F3D2E]/20'
          : 'border-[#E7E4DC] hover:border-[#C7A977]'
      }`}
    >
      {onQuickView && (
        <div className="absolute top-3.5 right-3.5 z-10 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onQuickView(property, 'tour360')}
            aria-label={`Launch 360-degree virtual tour for ${property.title}`}
            title="360° Virtual Tour"
            className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1.5 rounded-sm bg-[#141513]/75 hover:bg-[#9A7B4F] backdrop-blur-md border border-white/20 text-[#FAF9F6] text-xs font-medium tracking-wide transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C7A977]"
          >
            <Orbit className="w-3.5 h-3.5 text-[#E7D7BA]" />
            <span>360°</span>
          </button>
          <button
            type="button"
            onClick={() => onQuickView(property, 'photos')}
            aria-label={`Quick view ${property.title}`}
            className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-sm bg-[#141513]/75 hover:bg-[#141513] backdrop-blur-md border border-white/20 text-[#FAF9F6] text-xs font-medium tracking-wide transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C7A977]"
          >
            <Eye className="w-3.5 h-3.5 text-[#C7A977]" />
            <span>Quick View</span>
          </button>
        </div>
      )}
      <button
        type="button"
        onClick={() => onSelect(property.slug)}
        className="text-left flex flex-col flex-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D2E]"
      >
        <div className="relative aspect-4/3 w-full bg-[#F4F1EA] overflow-hidden">
          {cover && !imgError ? (
            <img
              src={cover.url}
              alt={cover.caption || property.title}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#F4F1EA] to-[#E7E4DC] text-[#64615A] p-6 text-center">
              <Building2 className="w-8 h-8 mb-2 text-[#9A7B4F]" />
              <span className="text-xs font-medium text-[#171916]">{property.title}</span>
            </div>
          )}

          {isUnavailable && (
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#141513]/85 via-[#141513]/50 to-transparent px-4 py-3">
              <span className="text-xs font-medium text-white tracking-wide">
                Status: {property.availabilityStatus.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
              </span>
            </div>
          )}
        </div>

        <div className="px-5 pt-5 pb-4 flex-1 flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#64615A]">
            <span className="font-medium text-[#9A7B4F]">{property.category}</span>
            <span aria-hidden="true">·</span>
            <span>For Sale</span>
            <span aria-hidden="true">·</span>
            <span>{property.sourceLabel}</span>
          </div>

          <h3 className="font-display text-2xl font-medium text-[#171916] leading-snug group-hover:text-[#0F3D2E] transition-colors">
            {property.title}
          </h3>

          <div className="flex items-start gap-1.5 text-xs text-[#64615A]">
            <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#9A7B4F]" />
            <span>
              {property.locality}, {property.city}, {property.state}
            </span>
          </div>
        </div>
      </button>

      <div className="px-5 pb-5 pt-4 border-t border-[#F0EDE5] flex flex-col gap-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <div className="font-mono text-base font-medium text-[#171916] tabular-nums">
              {formatINR(property.priceAmount, property.priceOnRequest)}
            </div>
            <div className="text-xs text-[#64615A] tabular-nums mt-0.5">
              {property.bedrooms ? `${property.bedrooms} BHK · ` : ''}
              {property.areaValue.toLocaleString('en-IN')} {property.areaUnit} · {property.possessionStatus}
            </div>
          </div>

          {!onToggleCompare && !onToggleSave && (
            <button
              type="button"
              onClick={() => onSelect(property.slug)}
              className="text-xs font-medium text-[#0F3D2E] whitespace-nowrap shrink-0 hover:underline cursor-pointer"
            >
              View Residence
            </button>
          )}
        </div>

        {(onToggleCompare || onToggleSave) && (
          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1.5">
              {onToggleCompare && (
                <button
                  type="button"
                  onClick={() => onToggleCompare(property)}
                  disabled={compareDisabled && !isCompared}
                  aria-pressed={isCompared}
                  title={
                    compareDisabled && !isCompared
                      ? 'Maximum 3 properties selected for comparison'
                      : isCompared
                        ? 'Remove from side-by-side comparison'
                        : 'Add to side-by-side comparison'
                  }
                  className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-sm text-xs font-medium border transition-colors whitespace-nowrap ${
                    isCompared
                      ? 'bg-[#0F3D2E] border-[#0F3D2E] text-white hover:bg-[#0A2E22] cursor-pointer'
                      : compareDisabled
                        ? 'bg-[#FAF9F6] border-[#E7E4DC] text-[#A4A096] cursor-not-allowed'
                        : 'bg-white border-[#DED9CE] text-[#3F3D37] hover:border-[#9A7B4F] hover:text-[#171916] cursor-pointer'
                  }`}
                >
                  {isCompared ? <Check className="w-3.5 h-3.5" /> : <Scale className="w-3.5 h-3.5" />}
                  <span>{isCompared ? 'In Compare' : 'Compare'}</span>
                </button>
              )}

              {onToggleSave && (
                <button
                  type="button"
                  onClick={() => onToggleSave(property.id)}
                  aria-pressed={isSaved}
                  aria-label={isSaved ? `Remove ${property.title} from shortlist` : `Save ${property.title} to shortlist`}
                  title={isSaved ? 'Saved in shortlist' : 'Save to shortlist'}
                  className={`inline-flex items-center justify-center gap-1 min-h-[40px] px-2.5 py-1.5 rounded-sm text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                    isSaved
                      ? 'bg-[#F4F1EA] border-[#0F3D2E] text-[#0F3D2E]'
                      : 'bg-white border-[#DED9CE] text-[#3F3D37] hover:border-[#9A7B4F] hover:text-[#171916]'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-[#0F3D2E]' : ''}`} />
                  <span>{isSaved ? 'Saved' : 'Save'}</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => onSelect(property.slug)}
              className="inline-flex items-center justify-center min-h-[40px] px-2 text-xs font-medium text-[#0F3D2E] whitespace-nowrap shrink-0 hover:underline cursor-pointer"
            >
              View Details
            </button>
          </div>
        )}
      </div>
    </article>
  );
}


