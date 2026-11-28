import { useEffect } from 'react';
import { formatINR } from '../shared/formatters';
import type { PublicProperty } from '../shared/types';
import type { AppSection } from './Navbar';
import type { SearchFilters } from './PublicWebsite';

export interface MetaTagsProps {
  section: AppSection;
  filters?: SearchFilters;
  property?: PublicProperty | null;
  selectedSlug?: string | null;
}

interface ResolvedMeta {
  title: string;
  description: string;
  ogType: 'website' | 'article';
  image: string;
  robots: string;
  jsonLd: Record<string, unknown>;
}

const BRAND_NAME = 'Aaranya Realty';
const DEFAULT_OG_IMAGE = '/assets/aistudio/Aaranya_Realty_Mountain_Emblem_a5081884.png';

function truncateMeta(text: string, maxLength: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;
  const sliced = clean.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  const safeSlice = lastSpace > maxLength * 0.6 ? sliced.slice(0, lastSpace) : sliced;
  return `${safeSlice.replace(/[.,;:\-–—]+$/, '')}…`;
}

function humanizeSlug(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function resolveAbsoluteUrl(pathOrUrl: string, origin: string): string {
  try {
    return new URL(pathOrUrl, origin).href;
  } catch {
    return `${origin}${DEFAULT_OG_IMAGE}`;
  }
}

function upsertMetaTag(
  attribute: 'name' | 'property',
  key: string,
  content: string
): void {
  let tag = document.head.querySelector<HTMLMetaElement>(
    `meta[${attribute}="${key}"]`
  );
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attribute, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function upsertCanonicalLink(href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function upsertJsonLd(data: Record<string, unknown>): void {
  const scriptId = 'aaranya-seo-jsonld';
  let script = document.getElementById(scriptId) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

function buildSearchMeta(filters?: SearchFilters): {
  title: string;
  description: string;
} {
  const city = filters?.city && filters.city !== 'all' ? filters.city : null;
  const market = filters?.market && filters.market !== 'all' ? filters.market : null;
  const category =
    filters?.category && filters.category !== 'all' ? filters.category : null;
  const query = filters?.q?.trim() || null;

  if (query) {
    return {
      title: truncateMeta(`"${query}" Properties for Sale | ${BRAND_NAME}`, 60),
      description: truncateMeta(
        `Browse verified properties matching "${query}" across Uttarakhand and Delhi NCR. Inspect RERA details, pricing, and book a private viewing with ${BRAND_NAME}.`,
        160
      ),
    };
  }

  if (city && category) {
    return {
      title: truncateMeta(`${category} in ${city} | ${BRAND_NAME}`, 60),
      description: truncateMeta(
        `Explore verified ${category.toLowerCase()} properties for sale in ${city}. Review RERA credentials, pricing, and schedule a guided visit with ${BRAND_NAME}.`,
        160
      ),
    };
  }

  if (city) {
    return {
      title: truncateMeta(`Verified Properties in ${city} | ${BRAND_NAME}`, 60),
      description: truncateMeta(
        `Discover verified luxury homes, villas, plots, and commercial assets for sale in ${city}. Request verified dossiers and private tours via ${BRAND_NAME}.`,
        160
      ),
    };
  }

  if (market && category) {
    return {
      title: truncateMeta(`${category} in ${market} | ${BRAND_NAME}`, 60),
      description: truncateMeta(
        `Browse RERA-reviewed ${category.toLowerCase()} listings for sale across ${market}. Compare verified estates and connect with ${BRAND_NAME} advisors.`,
        160
      ),
    };
  }

  if (market) {
    return {
      title: truncateMeta(`Verified Properties in ${market} | ${BRAND_NAME}`, 60),
      description: truncateMeta(
        `Explore curated residences, hillside estates, plots, and investment assets for sale across ${market} with ${BRAND_NAME}'s senior sales advisory desk.`,
        160
      ),
    };
  }

  if (category) {
    return {
      title: truncateMeta(`${category} Properties for Sale | ${BRAND_NAME}`, 60),
      description: truncateMeta(
        `Explore verified ${category.toLowerCase()} opportunities for sale across Uttarakhand and Delhi NCR. Compare vetted inventory directly on ${BRAND_NAME}.`,
        160
      ),
    };
  }

  return {
    title: `Verified Properties for Sale | ${BRAND_NAME}`,
    description:
      'Search verified luxury villas, mountain homes, freehold plots, and commercial estates for sale across Dehradun, Mussoorie, Rishikesh, Gurugram, and Noida.',
  };
}

function resolveMetadata(
  section: AppSection,
  filters: SearchFilters | undefined,
  property: PublicProperty | null | undefined,
  selectedSlug: string | null | undefined,
  origin: string,
  canonicalUrl: string
): ResolvedMeta {
  const defaultImageAbs = resolveAbsoluteUrl(DEFAULT_OG_IMAGE, origin);

  if (section === 'property') {
    if (property) {
      const coverUrl =
        property.media.find((m) => m.isCover)?.url ||
        property.media[0]?.url ||
        DEFAULT_OG_IMAGE;
      const imageAbs = resolveAbsoluteUrl(coverUrl, origin);
      const priceLabel = formatINR(property.priceAmount, property.priceOnRequest);
      const configParts = [
        property.bedrooms ? `${property.bedrooms} BHK` : null,
        property.subtype || property.category,
        `${property.areaValue} ${property.areaUnit}`,
      ].filter(Boolean);

      const leadSentence = `${configParts.join(' · ')} for sale in ${property.locality}, ${property.city} (${priceLabel}).`;
      const summaryBody = property.description
        ? `${leadSentence} ${property.description}`
        : `${leadSentence} Verified listing by ${BRAND_NAME}.`;

      const availabilityMap: Record<PublicProperty['availabilityStatus'], string> = {
        available: 'https://schema.org/InStock',
        under_offer: 'https://schema.org/LimitedAvailability',
        sold: 'https://schema.org/SoldOut',
        unavailable: 'https://schema.org/OutOfStock',
      };

      const listingJsonLd: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'RealEstateListing',
        name: property.title,
        description: truncateMeta(summaryBody, 300),
        url: canonicalUrl,
        image: property.media.map((m) => resolveAbsoluteUrl(m.url, origin)),
        datePosted: property.publishedAt || property.createdAt,
        offers: {
          '@type': 'Offer',
          priceCurrency: 'INR',
          ...(property.priceOnRequest || !property.priceAmount
            ? {}
            : { price: property.priceAmount }),
          availability: availabilityMap[property.availabilityStatus],
          url: canonicalUrl,
          seller: {
            '@type': 'RealEstateAgent',
            name: BRAND_NAME,
          },
        },
        address: {
          '@type': 'PostalAddress',
          addressLocality: property.city,
          addressRegion: property.state,
          postalCode: property.pincode,
          streetAddress: property.publicAddressLabel || property.locality,
          addressCountry: 'IN',
        },
        ...(property.publicLocationPrecision === 'exact'
          ? {
              geo: {
                '@type': 'GeoCoordinates',
                latitude: property.latitude,
                longitude: property.longitude,
              },
            }
          : {}),
      };

      return {
        title: truncateMeta(`${property.title} in ${property.city} | ${BRAND_NAME}`, 64),
        description: truncateMeta(summaryBody, 160),
        ogType: 'article',
        image: imageAbs,
        robots: 'index, follow',
        jsonLd: listingJsonLd,
      };
    }

    const fallbackTitle = selectedSlug
      ? truncateMeta(`${humanizeSlug(selectedSlug)} | ${BRAND_NAME}`, 60)
      : `Property Details | ${BRAND_NAME}`;

    return {
      title: fallbackTitle,
      description:
        'View verified property details, RERA registration, area highlights, and private site-visit scheduling on Aaranya Realty.',
      ogType: 'article',
      image: defaultImageAbs,
      robots: 'index, follow',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: fallbackTitle,
        url: canonicalUrl,
      },
    };
  }

  if (section === 'search') {
    const searchMeta = buildSearchMeta(filters);
    return {
      ...searchMeta,
      ogType: 'website',
      image: defaultImageAbs,
      robots: 'index, follow',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: searchMeta.title,
        description: searchMeta.description,
        url: canonicalUrl,
        isPartOf: {
          '@type': 'WebSite',
          name: BRAND_NAME,
          url: origin,
        },
      },
    };
  }

  if (section === 'locations') {
    const title = `Prime Locations — Uttarakhand & Delhi NCR | ${BRAND_NAME}`;
    const description =
      'Explore high-conviction residential and land corridors across Dehradun, Mussoorie, Rishikesh, Haridwar, Gurugram, and Noida with Aaranya Realty.';
    return {
      title,
      description,
      ogType: 'website',
      image: defaultImageAbs,
      robots: 'index, follow',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: title,
        description,
        url: canonicalUrl,
      },
    };
  }

  if (section === 'advisory') {
    const title = `Buyer Advisory & Investment Tools | ${BRAND_NAME}`;
    const description =
      'Use Aaranya Realty EMI, stamp duty, and RERA due-diligence tools to evaluate verified freehold properties across Uttarakhand and Delhi NCR.';
    return {
      title,
      description,
      ogType: 'website',
      image: defaultImageAbs,
      robots: 'index, follow',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: title,
        description,
        url: canonicalUrl,
      },
    };
  }

  if (section === 'partner-apply' || section === 'partner-portal') {
    const isPortal = section === 'partner-portal';
    const title = isPortal
      ? `Channel Partner Portal | ${BRAND_NAME}`
      : `Channel Partner Program | ${BRAND_NAME}`;
    const description =
      'Collaborate with Aaranya Realty to register RERA-verified listings, protect buyer registrations, and grow mandates across Uttarakhand and Delhi NCR.';
    return {
      title,
      description,
      ogType: 'website',
      image: defaultImageAbs,
      robots: isPortal ? 'noindex, nofollow' : 'index, follow',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: title,
        description,
        url: canonicalUrl,
      },
    };
  }

  if (section === 'about') {
    const title = `About & DPDP Privacy Standards | ${BRAND_NAME}`;
    const description =
      'Learn about Aaranya Realty’s sales-only luxury brokerage, RERA documentation review, and DPDP privacy commitments across Uttarakhand and Delhi NCR.';
    return {
      title,
      description,
      ogType: 'website',
      image: defaultImageAbs,
      robots: 'index, follow',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'AboutPage',
        name: title,
        description,
        url: canonicalUrl,
      },
    };
  }

  if (section === 'crm') {
    const title = `Advisory Workspace | ${BRAND_NAME}`;
    const description =
      'Internal sales and inventory operations workspace for Aaranya Realty advisors.';
    return {
      title,
      description,
      ogType: 'website',
      image: defaultImageAbs,
      robots: 'noindex, nofollow',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: `${BRAND_NAME} Advisory Workspace`,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'All',
        url: canonicalUrl,
      },
    };
  }

  // Default: Home
  const homeTitle = `${BRAND_NAME} — Luxury Real Estate Uttarakhand & Delhi NCR`;
  const homeDescription =
    'Explore verified luxury villas, hillside estates, freehold plots, and prime residences for sale across Dehradun, Mussoorie, Rishikesh, Gurugram, and Noida.';
  return {
    title: homeTitle,
    description: homeDescription,
    ogType: 'website',
    image: defaultImageAbs,
    robots: 'index, follow',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'RealEstateAgent',
      name: BRAND_NAME,
      description: homeDescription,
      url: origin,
      logo: defaultImageAbs,
      areaServed: [
        { '@type': 'AdministrativeArea', name: 'Uttarakhand' },
        { '@type': 'AdministrativeArea', name: 'Delhi NCR' },
      ],
    },
  };
}

export function MetaTags({
  section,
  filters,
  property = null,
  selectedSlug = null,
}: MetaTagsProps) {
  useEffect(() => {
    const origin = window.location.origin;
    const canonicalUrl = `${origin}${window.location.pathname}`;
    const matchedProperty =
      property && (!selectedSlug || property.slug === selectedSlug) ? property : null;
    const resolved = resolveMetadata(
      section,
      filters,
      matchedProperty,
      selectedSlug,
      origin,
      canonicalUrl
    );

    document.title = resolved.title;

    upsertMetaTag('name', 'description', resolved.description);
    upsertMetaTag('name', 'robots', resolved.robots);

    upsertMetaTag('property', 'og:site_name', BRAND_NAME);
    upsertMetaTag('property', 'og:type', resolved.ogType);
    upsertMetaTag('property', 'og:title', resolved.title);
    upsertMetaTag('property', 'og:description', resolved.description);
    upsertMetaTag('property', 'og:url', canonicalUrl);
    upsertMetaTag('property', 'og:image', resolved.image);

    upsertMetaTag('name', 'twitter:card', 'summary_large_image');
    upsertMetaTag('name', 'twitter:title', resolved.title);
    upsertMetaTag('name', 'twitter:description', resolved.description);
    upsertMetaTag('name', 'twitter:image', resolved.image);

    upsertCanonicalLink(canonicalUrl);
    upsertJsonLd(resolved.jsonLd);
  }, [section, filters, property, selectedSlug]);

  return null;
}
