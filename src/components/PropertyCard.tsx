import { Bookmark, Building2, Check, MapPin, Scale } from 'lucide-react';
import { useState } from 'react';
import { formatINR } from '../shared/formatters';
import type { PublicProperty } from '../shared/types';

interface PropertyCardProps {
  property: PublicProperty;
  onSelect: (slug: string) => void;
  isCompared?: boolean;
  compareDisabled?: boolean;
  onToggleCompare?: (property: PublicProperty) => void;
  isSaved?: boolean;
  onToggleSave?: (propertyId: string) => void;
}

export function PropertyCard({
  property,
  onSelect,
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
      className={`group bg-white border rounded-xl overflow-hidden flex flex-col transition-colors ${
        isCompared ? 'border-[#0F4C3A] ring-1 ring-[#0F4C3A]/15' : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      <button
        type="button"
        onClick={() => onSelect(property.slug)}
        className="text-left flex flex-col flex-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F4C3A]"
      >
        <div className="relative aspect-4/3 w-full bg-slate-100 overflow-hidden">
          {cover && !imgError ? (
            <img
              src={cover.url}
              alt={cover.caption || property.title}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-500 p-6 text-center">
              <Building2 className="w-8 h-8 mb-2 text-slate-400" />
              <span className="text-xs font-medium text-slate-600">{property.title}</span>
            </div>
          )}

          {isUnavailable && (
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/50 to-transparent px-4 py-3">
              <span className="text-xs font-medium text-white tracking-wide">
                Status: {property.availabilityStatus.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
              </span>
            </div>
          )}
        </div>

        <div className="px-5 pt-5 pb-4 flex-1 flex flex-col gap-2">
          {/* Clean unboxed inline metadata — zero pill badges */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
            <span className="font-medium text-[#0F4C3A]">{property.category}</span>
            <span aria-hidden="true">·</span>
            <span>{property.transactionType === 'buy' ? 'For Sale' : property.transactionType === 'lease' ? 'For Lease' : 'For Rent'}</span>
            <span aria-hidden="true">·</span>
            <span>{property.sourceLabel}</span>
          </div>

          <h3 className="font-display text-lg font-semibold text-slate-900 leading-snug group-hover:text-[#0F4C3A] transition-colors">
            {property.title}
          </h3>

          <div className="flex items-start gap-1.5 text-xs text-slate-600">
            <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-400" />
            <span>
              {property.locality}, {property.city}, {property.state}
            </span>
          </div>
        </div>
      </button>

      <div className="px-5 pb-5 pt-4 border-t border-slate-100 flex flex-col gap-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <div className="font-mono text-base font-medium text-slate-900 tabular-nums">
              {formatINR(property.priceAmount, property.priceOnRequest)}
              {!property.priceOnRequest && property.transactionType !== 'buy' && (
                <span className="text-xs text-slate-500 font-sans"> / mo</span>
              )}
            </div>
            <div className="text-xs text-slate-500 tabular-nums mt-0.5">
              {property.bedrooms ? `${property.bedrooms} BHK · ` : ''}
              {property.areaValue.toLocaleString('en-IN')} {property.areaUnit} · {property.possessionStatus}
            </div>
          </div>

          {!onToggleCompare && !onToggleSave && (
            <button
              type="button"
              onClick={() => onSelect(property.slug)}
              className="text-xs font-medium text-[#0F4C3A] whitespace-nowrap shrink-0 hover:underline cursor-pointer"
            >
              View Details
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
                  className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                    isCompared
                      ? 'bg-[#0F4C3A] border-[#0F4C3A] text-white hover:bg-[#0B3B2D] cursor-pointer'
                      : compareDisabled
                        ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                        : 'bg-white border-slate-300 text-slate-700 hover:border-slate-400 hover:bg-slate-50 cursor-pointer'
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
                  className={`inline-flex items-center justify-center gap-1 min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                    isSaved
                      ? 'bg-emerald-50 border-[#0F4C3A] text-[#0F4C3A] hover:bg-emerald-100/70'
                      : 'bg-white border-slate-300 text-slate-700 hover:border-slate-400 hover:bg-slate-50'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-[#0F4C3A]' : ''}`} />
                  <span>{isSaved ? 'Saved' : 'Save'}</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => onSelect(property.slug)}
              className="inline-flex items-center justify-center min-h-[40px] px-2 text-xs font-medium text-[#0F4C3A] whitespace-nowrap shrink-0 hover:underline cursor-pointer"
            >
              View Details
            </button>
          </div>
        )}
      </div>
    </article>
  );
}


