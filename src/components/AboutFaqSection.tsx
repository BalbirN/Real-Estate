import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const DEFAULT_FAQS: FaqItem[] = [
  {
    id: 'sales-only',
    question: 'Does Aaranya Realty specialize exclusively in property sales?',
    answer:
      'Yes. Aaranya Realty is dedicated solely to outright property acquisitions across curated Himalayan villas, mountain residences, verified hill land parcels, and select Delhi NCR residential and commercial estates. We do not offer rental or leasing services.',
  },
  {
    id: 'verification',
    question: 'How is each property verified before appearing on the platform?',
    answer:
      'Every listing passes an internal verification review covering owner or partner authorization, pricing accuracy, applicable RERA jurisdiction details (UKRERA, HRERA, UPRERA, or Delhi RERA), and land-use conversion records for Uttarakhand plots. Active listings are re-confirmed every 14 days for availability and pricing freshness.',
  },
  {
    id: 'nri-eligibility',
    question: 'Can buyers from outside Uttarakhand or NRIs purchase hill properties?',
    answer:
      'Residential properties within municipal limits and approved residential projects in Uttarakhand are generally accessible to Indian citizens and NRIs/OCIs under applicable state norms and FEMA regulations, while non-municipal agricultural land carries specific state ceilings. Our Advisory Desk coordinates with independent legal counsel to confirm eligibility for each specific parcel.',
  },
  {
    id: 'site-visits',
    question: 'How do I schedule a private site visit or request an architectural dossier?',
    answer:
      'You may request a private viewing, callback, or verified project dossier directly from any property page or upcoming launch showcase. Once submitted, a dedicated regional advisor for Uttarakhand or Delhi NCR is assigned automatically and responds through your preferred channel.',
  },
  {
    id: 'online-payments',
    question: 'Does Aaranya Realty accept online token amounts or booking deposits?',
    answer:
      'No. Aaranya Realty does not collect online token money, booking amounts, or escrow deposits through the website. All commercial terms, title due diligence, and statutory sale deed registrations are executed transparently offline with full documentation.',
  },
  {
    id: 'privacy-dpdp',
    question: 'How is my contact information handled under DPDP compliance?',
    answer:
      'All inquiries and launch briefing subscriptions follow India’s Digital Personal Data Protection (DPDP) Rules under Privacy Notice privacy-2026-01. Consent is captured explicitly for your chosen communication channels, marketing updates remain optional, and you may request consent withdrawal or Do Not Contact suppression at any time.',
  },
];

export function AboutFaqSection({ items = DEFAULT_FAQS }: { items?: FaqItem[] }) {
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);

  return (
    <section
      aria-labelledby="about-faq-heading"
      className="space-y-8 border-t border-[#E7E4DC] pt-10"
    >
      <div className="space-y-2.5">
        <div className="flex items-center gap-3">
          <span className="w-8 h-px bg-[#9A7B4F]" aria-hidden="true" />
          <span className="text-[11px] font-medium tracking-[0.14em] text-[#9A7B4F]">
            Client Inquiries
          </span>
        </div>
        <h2
          id="about-faq-heading"
          className="font-display text-2xl sm:text-3xl font-medium text-[#171916]"
        >
          Frequently Asked Questions
        </h2>
        <p className="text-sm text-[#64615A] max-w-2xl leading-relaxed">
          Clear answers on our verification standards, outright acquisition process, regional regulations, and client privacy.
        </p>
      </div>

      <div className="border-y border-[#E7E4DC] divide-y divide-[#E7E4DC]">
        {items.map((item, idx) => {
          const isOpen = openId === item.id;
          const panelId = `faq-panel-${item.id}`;
          const buttonId = `faq-trigger-${item.id}`;

          return (
            <div key={item.id} className="py-1">
              <h3>
                <button
                  id={buttonId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className="w-full py-5 flex items-start justify-between gap-6 text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0F3D2E]"
                >
                  <span className="flex items-baseline gap-4 min-w-0">
                    <span className="font-mono text-xs text-[#9A7B4F] tabular-nums shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span
                      className={`font-display text-xl sm:text-[22px] font-medium leading-snug transition-colors ${
                        isOpen
                          ? 'text-[#0F3D2E]'
                          : 'text-[#171916] group-hover:text-[#0F3D2E]'
                      }`}
                    >
                      {item.question}
                    </span>
                  </span>

                  <span
                    aria-hidden="true"
                    className={`mt-1.5 w-7 h-7 rounded-sm border flex items-center justify-center shrink-0 transition-colors ${
                      isOpen
                        ? 'border-[#0F3D2E] bg-[#0F3D2E] text-white'
                        : 'border-[#DED9CE] text-[#64615A] group-hover:border-[#9A7B4F] group-hover:text-[#171916]'
                    }`}
                  >
                    {isOpen ? (
                      <Minus className="w-3.5 h-3.5" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                  </span>
                </button>
              </h3>

              {isOpen && (
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  className="pb-6 pl-8 sm:pl-9 pr-4 sm:pr-12"
                >
                  <p className="text-sm sm:text-[15px] text-[#3E3C37] leading-relaxed max-w-2xl">
                    {item.answer}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
