import {
  ArrowRight,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  Globe,
  Landmark,
  Scale,
  ShieldCheck,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { ApiError, apiRequest } from '../lib/api';
import type { MarketRegion } from '../shared/types';
import { EmiAndYieldCalculator } from './FinancialCalculators';

export interface MarketInsightArticle {
  id: string;
  category: string;
  market: string;
  readTime: string;
  title: string;
  summary: string;
  keyTakeaways: string[];
  sections: { heading: string; body: string }[];
}

export const MARKET_INSIGHTS: MarketInsightArticle[] = [
  {
    id: 'uk-section-143-checklist',
    category: 'Land & Regulatory Guide',
    market: 'Uttarakhand',
    readTime: '4 min read',
    title: 'Uttarakhand Section 143 Residential Land Conversion Checklist',
    summary:
      'What out-of-state buyers and second-home investors must verify before acquiring residential plots or hillside villas in Dehradun, Rishikesh, and Mussoorie.',
    keyTakeaways: [
      'Confirm Section 143 (non-agricultural residential declaration) order and updated Khatauni entry prior to token transfer.',
      'Verify municipal vs rural development authority jurisdiction (MDDA / HRDA) and permissible FAR / road width norms.',
      'Cross-check out-of-state buyer land ceiling exemptions when purchasing within approved municipal or gated RERA layouts.',
    ],
    sections: [
      {
        heading: '1. Agricultural vs. Section 143 Converted Land',
        body: 'In Uttarakhand, purchasing agricultural land carries strict statutory caps for buyers without domicile agricultural status. Verifying an active Section 143 conversion order (reclassifying the parcel for residential or commercial use) ensures clear buildability and smoother bank financing.',
      },
      {
        heading: '2. Layout Sanction & Approach Road Width',
        body: 'Hill and foothill corridors such as Rajpur Road, Sahastradhara, Tapovan, and Mussoorie Road require explicit confirmation of MDDA/HRDA layout sanction, setback norms, and legal right-of-way road width.',
      },
      {
        heading: '3. Independent Legal Due Diligence',
        body: 'Pair platform operational verification with a 30-year chain-of-title search report, encumbrance certificate, and physical boundary demarcation by a licensed local advocate prior to agreement execution.',
      },
    ],
  },
  {
    id: 'ncr-micro-market-yield',
    category: 'Investment Intelligence',
    market: 'Delhi NCR',
    readTime: '5 min read',
    title: 'Delhi NCR Capital Growth: Dwarka Exp., Golf Course Ext. & Noida',
    summary:
      'Comparing residential absorption, Grade-A commercial ownership, and RERA delivery track records across North India’s top expressway corridors.',
    keyTakeaways: [
      'Grade-A commercial suites and corner high-street retail on Noida Expressway offer institutional-grade freehold ownership.',
      'Dwarka Expressway and Golf Course Extension Road remain primary end-user luxury magnets with strong resale liquidity.',
      'Always verify state-specific RERA registration (HRERA / UPRERA / Delhi RERA) and occupancy certificate (OC) status.',
    ],
    sections: [
      {
        heading: '1. Residential End-User vs. Commercial Ownership',
        body: 'Luxury 3 & 4 BHK residences along Golf Course Extension Road and Dwarka Expressway optimize capital appreciation and family livability, while freehold commercial suites along Noida–Greater Noida Expressway offer long-term commercial ownership in high-growth business corridors.',
      },
      {
        heading: '2. Multi-State RERA Verification',
        body: 'Because Delhi NCR spans three regulatory jurisdictions (Delhi RERA, HRERA Gurugram, and UPRERA Noida/Greater Noida), buyers should review quarterly construction progress filings, escrow compliance, and sanctioned carpet-area disclosures directly on the respective RERA portal.',
      },
      {
        heading: '3. All-In Acquisition Budgeting',
        body: 'Factor in state stamp duty differentials (including female buyer rebates in Delhi, Haryana, and UP), GST applicability on under-construction projects, and society corpus deposits when comparing net investment returns.',
      },
    ],
  },
  {
    id: 'nri-property-fema-guide',
    category: 'NRI Advisory Desk',
    market: 'Uttarakhand & NCR',
    readTime: '4 min read',
    title: 'NRI Property Investment Guide: FEMA Rules, NRE/NRO Payments & POA',
    summary:
      'A practical operational roadmap for Non-Resident Indians and OCI holders investing in verified Indian residential and commercial real estate.',
    keyTakeaways: [
      'NRIs and OCI holders can freely acquire residential and commercial properties (agricultural land and farmhouses remain restricted under FEMA).',
      'Route all purchase consideration through banking channels via NRE, NRO, or FCNR accounts to preserve future repatriation eligibility.',
      'Execute an embassy-attested Special Power of Attorney (POA) if completing registration remotely without traveling to India.',
    ],
    sections: [
      {
        heading: '1. Permissible Asset Classes under FEMA',
        body: 'Under RBI FEMA regulations, NRIs and OCI cardholders may purchase any number of residential or commercial properties in India. Agricultural land, plantation property, and farmhouses cannot be acquired by purchase without specific RBI approval.',
      },
      {
        heading: '2. Banking Channels & Taxation Clarity',
        body: 'Payments must flow through inward remittance or NRE/NRO/FCNR accounts. When selling in the future, buyers deduct TDS under Section 195; securing a Lower Deduction Certificate (LDC) from the Income Tax Department can prevent excess withholding.',
      },
      {
        heading: '3. Remote Walkthroughs & POA Registration',
        body: 'Our NRI Desk coordinates live video walkthroughs, RERA document sharing, and embassy-attested Power of Attorney checklists so overseas buyers can evaluate and close verified assets transparently.',
      },
    ],
  },
];

export function MarketInsightModal({
  article,
  onClose,
  onBookAdvisory,
}: {
  article: MarketInsightArticle | null;
  onClose: () => void;
  onBookAdvisory?: (topic: string) => void;
}) {
  useEffect(() => {
    if (!article) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [article, onClose]);

  if (!article) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/60 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="insight-modal-title"
        className="w-full max-w-2xl max-h-[88vh] bg-white rounded-xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs text-slate-500">
              <span className="font-medium text-[#0F4C3A]">{article.category}</span>
              {' · '}
              <span>{article.market}</span>
              {' · '}
              <span>{article.readTime}</span>
            </div>
            <h2 id="insight-modal-title" className="font-display text-xl sm:text-2xl font-semibold text-slate-900 leading-snug">
              {article.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
          <p className="text-sm sm:text-base text-slate-700 leading-relaxed">{article.summary}</p>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-700">
              Key Buyer Takeaways
            </div>
            <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
              {article.keyTakeaways.map((point) => (
                <li key={point} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0F4C3A] shrink-0 mt-0.5" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-5">
            {article.sections.map((sec) => (
              <div key={sec.heading} className="space-y-1.5">
                <h3 className="font-display text-base sm:text-lg font-semibold text-slate-900">
                  {sec.heading}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{sec.body}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="px-5 sm:px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-500">
            Informational briefing — confirm statutory terms with independent legal counsel.
          </span>
          {onBookAdvisory && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onBookAdvisory(`Advisory consultation regarding: ${article.title}`);
              }}
              className="min-h-[42px] px-4 py-2 rounded-lg bg-[#0F4C3A] hover:bg-[#0B3B2D] text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              Speak with an Advisor
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdvisoryToolsView({
  onBrowseProperties,
}: {
  onBrowseProperties: () => void;
}) {
  const [selectedArticle, setSelectedArticle] = useState<MarketInsightArticle | null>(null);

  // Consultation booking state (wired directly to /api/v1/public/enquiries)
  const [advisoryTrack, setAdvisoryTrack] = useState<
    'Home Loan Assistance' | 'NRI Investment Desk' | 'RERA & Legal Review' | 'Portfolio Consultation'
  >('Home Loan Assistance');
  const [market, setMarket] = useState<MarketRegion>('Delhi NCR');
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [preferredChannel, setPreferredChannel] = useState<'whatsapp' | 'phone' | 'email'>('whatsapp');
  const [preferredDate, setPreferredDate] = useState('');
  const [notes, setNotes] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [bookingResult, setBookingResult] = useState<{
    leadNumber: string;
    assignedAdvisor: string;
    slaMinutes: number;
  } | null>(null);

  const prefillConsultation = (
    track: 'Home Loan Assistance' | 'NRI Investment Desk' | 'RERA & Legal Review' | 'Portfolio Consultation',
    prefillNote: string
  ) => {
    setAdvisoryTrack(track);
    setNotes(prefillNote);
    setBookingResult(null);
    const el = document.getElementById('advisory-consultation-form');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleBookConsultation = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!consentAccepted) {
      setFormError('Please confirm explicit consent so our advisory desk can contact you.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{
        leadNumber: string;
        assignedAdvisor: string;
        slaMinutes: number;
      }>('/public/enquiries', {
        method: 'POST',
        body: {
          enquiryType: 'website_callback',
          name: name.trim(),
          mobile: mobile.trim(),
          email: email.trim() || undefined,
          message: `[${advisoryTrack} · ${market}] ${notes.trim() || 'Requested advisory consultation.'}`,
          preferredChannel,
          preferredVisitDate: preferredDate || undefined,
          consent: {
            purpose: 'callback_request',
            channels:
              preferredChannel === 'whatsapp'
                ? ['whatsapp', 'phone']
                : preferredChannel === 'phone'
                  ? ['phone']
                  : ['email', 'phone'],
            marketingOptIn: false,
            noticeVersion: 'privacy-2026-01',
            accepted: true,
          },
          attribution: {
            utmSource: 'advisory_desk',
            landingUrl: '/advisory',
            market,
          },
        },
      });
      setBookingResult(res);
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : 'Unable to book consultation. Please check your inputs.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const advisoryPillars = [
    {
      icon: Landmark,
      track: 'Home Loan Assistance' as const,
      title: 'Home Loan & Mortgage Desk',
      desc: 'Compare sanction terms across leading public & private banks, streamline income/property paperwork, and optimize LTV and turnaround times.',
      action: 'Request Loan Support',
    },
    {
      icon: Globe,
      track: 'NRI Investment Desk' as const,
      title: 'Dedicated NRI & OCI Desk',
      desc: 'End-to-end FEMA-compliant guidance for overseas buyers: NRE/NRO payment structuring, live video walkthroughs, and POA coordination.',
      action: 'Consult NRI Desk',
    },
    {
      icon: ShieldCheck,
      track: 'RERA & Legal Review' as const,
      title: 'RERA & Land-Use Verification',
      desc: 'Structured pre-purchase review of UKRERA, HRERA, UPRERA, Delhi RERA filings and Uttarakhand Section 143 conversion records.',
      action: 'Book RERA Review',
    },
    {
      icon: Calendar,
      track: 'Portfolio Consultation' as const,
      title: 'Guided Site Visits & Shortlisting',
      desc: 'Plan curated multi-property visits across Dehradun, Rishikesh, Mussoorie, Gurugram, Noida, and South Delhi with territory specialists.',
      action: 'Schedule Consultation',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-14">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-slate-200">
        <div className="max-w-3xl space-y-3">
          <div className="text-xs font-medium uppercase tracking-wider text-[#0F4C3A]">
            Buyer Advisory &amp; Financial Planning
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-slate-900 headline-balance">
            Financial calculators, NRI advisory, and end-to-end transaction support.
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Evaluate monthly home loan commitments, compare regional stamp duty and all-in purchase costs, and book dedicated mortgage, NRI, or RERA due-diligence consultations across Uttarakhand and Delhi NCR.
          </p>
        </div>

        <button
          type="button"
          onClick={onBrowseProperties}
          className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors self-start md:self-auto whitespace-nowrap cursor-pointer"
        >
          <Building2 className="w-4 h-4 text-[#0F4C3A]" />
          <span>Explore Verified Listings</span>
        </button>
      </div>

      {/* 4 Advisory Pillars */}
      <section aria-label="Advisory services" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {advisoryPillars.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <div
              key={pillar.title}
              className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-5 hover:border-slate-300 transition-colors"
            >
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-lg bg-[#0F4C3A]/8 text-[#0F4C3A] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="font-display text-lg font-semibold text-slate-900">{pillar.title}</h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{pillar.desc}</p>
              </div>
              <button
                type="button"
                onClick={() => prefillConsultation(pillar.track, `Interested in ${pillar.title}.`)}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#0F4C3A] hover:underline self-start cursor-pointer"
              >
                <span>{pillar.action}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </section>

      {/* Interactive EMI & Stamp Duty Acquisition Cost Calculator */}
      <EmiAndYieldCalculator
        onRequestLoanAssistance={(summary) => prefillConsultation('Home Loan Assistance', summary)}
      />

      {/* Market Insights + Consultation Booking Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Market Insights & Regulatory Briefings */}
        <section className="lg:col-span-7 space-y-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0F4C3A]">
              <BookOpen className="w-4 h-4" />
              <span>Market Insights &amp; Buyer Guides</span>
            </div>
            <h2 className="font-display text-2xl font-semibold text-slate-900">
              Micro-market intelligence before you commit capital
            </h2>
            <p className="text-sm text-slate-600">
              Practical checklists covering Uttarakhand hill land-use regulations, NCR expressway capital growth, and NRI acquisition workflows.
            </p>
          </div>

          <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white overflow-hidden">
            {MARKET_INSIGHTS.map((article) => (
              <article key={article.id} className="p-5 sm:p-6 space-y-2.5 hover:bg-slate-50/70 transition-colors">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                  <span className="font-medium text-[#0F4C3A]">{article.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{article.market}</span>
                  <span aria-hidden="true">·</span>
                  <span>{article.readTime}</span>
                </div>
                <h3 className="font-display text-lg font-semibold text-slate-900 leading-snug">
                  {article.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{article.summary}</p>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setSelectedArticle(article)}
                    className="inline-flex items-center gap-1.5 min-h-[40px] text-xs sm:text-sm font-medium text-[#0F4C3A] hover:underline cursor-pointer"
                  >
                    <span>Read Full Briefing</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Live Advisory & NRI Consultation Booking Form */}
        <aside
          id="advisory-consultation-form"
          className="lg:col-span-5 border border-slate-200 rounded-xl bg-white p-5 sm:p-6 space-y-5"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0F4C3A]">
              <Scale className="w-4 h-4" />
              <span>Book an Advisory Session</span>
            </div>
            <h2 className="font-display text-xl font-semibold text-slate-900">
              Speak with a Territory Specialist
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Routed directly to our Uttarakhand or Delhi NCR desk with a 10-minute response SLA during business hours.
            </p>
          </div>

          {bookingResult ? (
            <div className="space-y-4 py-2">
              <div className="flex items-center gap-2 text-emerald-800 font-semibold text-base">
                <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                <span>Consultation Scheduled</span>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                Reference{' '}
                <span className="font-mono font-medium text-slate-900">
                  {bookingResult.leadNumber}
                </span>{' '}
                has been assigned to <strong>{bookingResult.assignedAdvisor}</strong>. Expected first contact within{' '}
                <span className="font-mono tabular-nums">{bookingResult.slaMinutes} minutes</span>.
              </p>
              <button
                type="button"
                onClick={() => {
                  setBookingResult(null);
                  setNotes('');
                }}
                className="w-full min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Book Another Session
              </button>
            </div>
          ) : (
            <form onSubmit={handleBookConsultation} className="space-y-4">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                  {formError}
                </div>
              )}

              <div>
                <label htmlFor="adv-track" className="block text-xs font-medium text-slate-700 mb-1">
                  Advisory Desk
                </label>
                <select
                  id="adv-track"
                  value={advisoryTrack}
                  onChange={(e) =>
                    setAdvisoryTrack(
                      e.target.value as
                        | 'Home Loan Assistance'
                        | 'NRI Investment Desk'
                        | 'RERA & Legal Review'
                        | 'Portfolio Consultation'
                    )
                  }
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                >
                  <option value="Home Loan Assistance">Home Loan Assistance</option>
                  <option value="NRI Investment Desk">NRI Investment Desk (FEMA / POA / Video Tour)</option>
                  <option value="RERA & Legal Review">RERA &amp; Land-Use Verification</option>
                  <option value="Portfolio Consultation">Investment &amp; Portfolio Consultation</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="adv-market" className="block text-xs font-medium text-slate-700 mb-1">
                    Target Market
                  </label>
                  <select
                    id="adv-market"
                    value={market}
                    onChange={(e) => setMarket(e.target.value as MarketRegion)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                  >
                    <option value="Delhi NCR">Delhi NCR</option>
                    <option value="Uttarakhand">Uttarakhand</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="adv-channel" className="block text-xs font-medium text-slate-700 mb-1">
                    Preferred Channel
                  </label>
                  <select
                    id="adv-channel"
                    value={preferredChannel}
                    onChange={(e) =>
                      setPreferredChannel(e.target.value as 'whatsapp' | 'phone' | 'email')
                    }
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                  >
                    <option value="whatsapp">WhatsApp &amp; Call</option>
                    <option value="phone">Phone Call</option>
                    <option value="email">Email</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="adv-name" className="block text-xs font-medium text-slate-700 mb-1">
                  Full Name *
                </label>
                <input
                  id="adv-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="adv-mobile" className="block text-xs font-medium text-slate-700 mb-1">
                    Mobile Number (India) *
                  </label>
                  <input
                    id="adv-mobile"
                    type="tel"
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="+91 98XXX XXXXX"
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                  />
                </div>
                <div>
                  <label htmlFor="adv-date" className="block text-xs font-medium text-slate-700 mb-1">
                    Preferred Call Date
                  </label>
                  <input
                    id="adv-date"
                    type="date"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="adv-email" className="block text-xs font-medium text-slate-700 mb-1">
                  Email (Optional — useful for NRI briefings)
                </label>
                <input
                  id="adv-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                />
              </div>

              <div>
                <label htmlFor="adv-notes" className="block text-xs font-medium text-slate-700 mb-1">
                  Requirement / Loan or NRI Question
                </label>
                <textarea
                  id="adv-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Share budget band, property type, loan requirement, or time zone..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#0F4C3A] shrink-0"
                />
                <span>
                  I consent to Aaranya Realty contacting me via my selected channel to respond to this advisory consultation request (DPDP notice <span className="font-mono">privacy-2026-01</span>). *
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[46px] py-2.5 px-4 rounded-lg bg-[#0F4C3A] hover:bg-[#0B3B2D] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
              >
                {submitting ? 'Scheduling…' : 'Book Advisory Consultation'}
              </button>
            </form>
          )}
        </aside>
      </div>

      <MarketInsightModal
        article={selectedArticle}
        onClose={() => setSelectedArticle(null)}
        onBookAdvisory={(topic) => prefillConsultation('Portfolio Consultation', topic)}
      />
    </div>
  );
}
