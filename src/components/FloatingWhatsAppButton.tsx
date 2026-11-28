import type { PublicProperty } from '../shared/types';

interface FloatingWhatsAppButtonProps {
  activeProperty?: PublicProperty | null;
  marketFilter?: string;
  cityFilter?: string;
  hasCompareBar?: boolean;
}

export function FloatingWhatsAppButton({
  activeProperty = null,
  marketFilter,
  cityFilter,
  hasCompareBar = false,
}: FloatingWhatsAppButtonProps) {
  const configuredPhone = (
    import.meta.env.VITE_WHATSAPP_ADVISORY_NUMBER as string | undefined
  )?.replace(/\D/g, '');

  const isUttarakhandContext =
    activeProperty?.market === 'Uttarakhand' || marketFilter === 'Uttarakhand';

  const whatsappPhone =
    configuredPhone && configuredPhone.length >= 10
      ? configuredPhone
      : isUttarakhandContext
        ? '919837044551'
        : '919810011223';

  let prefilledMessage: string;
  let ariaLabel: string;

  if (activeProperty) {
    const isUnavailable = activeProperty.availabilityStatus !== 'available';
    prefilledMessage = isUnavailable
      ? `Hello Aaranya Realty Advisory Desk, I am enquiring about "${activeProperty.title}" (Code: ${activeProperty.propertyCode}) in ${activeProperty.locality}, ${activeProperty.city}. Could you please share its current availability or similar verified options?`
      : `Hello Aaranya Realty Advisory Desk, I would like to inquire about "${activeProperty.title}" (Code: ${activeProperty.propertyCode}) in ${activeProperty.locality}, ${activeProperty.city}. Could you please share the verified details and available slots for a site visit?`;
    ariaLabel = `Chat on WhatsApp about ${activeProperty.title} (${activeProperty.propertyCode})`;
  } else if (cityFilter && cityFilter !== 'all') {
    prefilledMessage = `Hello Aaranya Realty Advisory Desk, I am exploring verified properties for sale in ${cityFilter} and would like to speak with an advisor.`;
    ariaLabel = `Chat on WhatsApp with Aaranya Realty regarding ${cityFilter} properties`;
  } else if (marketFilter && marketFilter !== 'all') {
    prefilledMessage = `Hello Aaranya Realty Advisory Desk, I am exploring verified properties for sale in ${marketFilter} and would like to speak with an advisor.`;
    ariaLabel = `Chat on WhatsApp with Aaranya Realty regarding ${marketFilter} properties`;
  } else {
    prefilledMessage =
      'Hello Aaranya Realty Advisory Desk, I would like to connect with an advisor regarding your verified properties for sale.';
    ariaLabel = 'Chat with Aaranya Realty on WhatsApp';
  }

  const whatsappHref = `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(prefilledMessage)}`;

  return (
    <a
      href={whatsappHref}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={ariaLabel}
      title="Chat with Aaranya Realty on WhatsApp"
      className={`fixed right-4 sm:right-6 z-40 group inline-flex items-center gap-2.5 min-h-[48px] pl-2.5 pr-4 sm:pr-5 py-2 rounded-full bg-[#141513]/92 hover:bg-[#0F3D2E] text-[#FAF9F6] text-xs sm:text-sm font-medium tracking-wide shadow-xl border border-[#C7A977]/35 hover:border-[#C7A977]/70 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25D366] ${
        hasCompareBar ? 'bottom-20' : 'bottom-5 sm:bottom-6'
      }`}
    >
      <span className="w-8 h-8 rounded-full bg-[#25D366] text-white inline-flex items-center justify-center shrink-0 shadow-sm transition-transform duration-200 group-hover:scale-105">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-4 h-4"
          aria-hidden="true"
        >
          <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
          <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" />
        </svg>
      </span>
      <span>WhatsApp</span>
    </a>
  );
}
