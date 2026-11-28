import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  FileText,
  MapPin,
  ShieldCheck,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { ApiError, apiRequest } from '../lib/api';

const IMG_UPCOMING_ENCLAVE = '/src/assets/images/upcoming_hill_enclave_1795839914687.jpg';
const IMG_DELIVERED_ESTATE = '/src/assets/images/delivered_heritage_estate_1795839917155.jpg';
const IMG_HILL_LAND = '/src/assets/images/hill_scenic_land_1795839424664.jpg';
const IMG_HILL_ESTATE = '/src/assets/images/hill_valley_estate_1795839424731.jpg';
const IMG_HILL_HOME = '/src/assets/images/hill_mountain_home_1795839424223.jpg';
const IMG_NCR_RES = '/src/assets/images/ncr_luxury_residences_1795760706746.jpg';

export type PortfolioStage = 'upcoming' | 'delivered';

interface ShowcaseProject {
  id: string;
  stage: PortfolioStage;
  name: string;
  location: string;
  region: 'Uttarakhand' | 'Delhi NCR';
  typology: string;
  timelineLabel: string;
  scaleMetric: string;
  sizeRange: string;
  reraNote: string;
  image: string;
  highlights: string[];
  milestones: { phase: string; status: string }[];
}

const SHOWCASE_PROJECTS: ShowcaseProject[] = [
  {
    id: 'prj_up_cloudridge',
    stage: 'upcoming',
    name: 'Aaranya Cloudridge Villas',
    location: 'Upper Rajpur · Dehradun',
    region: 'Uttarakhand',
    typology: '14 Private Ridge Villas',
    timelineLabel: 'Launching Q4 2026',
    scaleMetric: '4.8 Acres',
    sizeRange: '4,200 – 5,800 sq.ft',
    reraNote: 'UKRERA Filing In Progress',
    image: IMG_UPCOMING_ENCLAVE,
    highlights: [
      'Cantilevered valley-facing heated plunge pools',
      'Local Garhwal stone facade & cedar interiors',
      'Underground utilities & rainwater catchment',
      '24x7 gated ridge access with concierge house',
    ],
    milestones: [
      { phase: 'Land Title & Section 143 Clearance', status: 'Completed' },
      { phase: 'Architectural Masterplan & Contour Survey', status: 'Completed' },
      { phase: 'UKRERA Registration & Priority Allocation', status: 'In Progress' },
      { phase: 'Phase I Handover', status: 'Scheduled Q4 2028' },
    ],
  },
  {
    id: 'prj_up_meadows',
    stage: 'upcoming',
    name: 'Deodar Terraces Plotted Estate',
    location: 'Rishikesh Foothills · Uttarakhand',
    region: 'Uttarakhand',
    typology: '32 Scenic Hill Land Plots',
    timelineLabel: 'Launching Q1 2027',
    scaleMetric: '11.2 Acres',
    sizeRange: '450 – 1,200 sq.yd',
    reraNote: 'Section 143 Approved',
    image: IMG_HILL_LAND,
    highlights: [
      'Clear freehold residential plots with stone retaining walls',
      '9m paved internal estate roads & perimeter greens',
      'Unobstructed mountain valley & forest canopy sightlines',
      'Bespoke villa design-build advisory included',
    ],
    milestones: [
      { phase: 'Freehold Consolidation & Section 143 Order', status: 'Completed' },
      { phase: 'Terrace Grading & Stone Retaining Works', status: 'Ongoing' },
      { phase: 'Pre-Launch Site Walkthroughs', status: 'Opening Soon' },
      { phase: 'Plot Demarcation & Possession', status: 'Scheduled Q3 2027' },
    ],
  },
  {
    id: 'prj_up_landour',
    stage: 'upcoming',
    name: 'Landour Cedar Residences',
    location: 'Landour · Mussoorie',
    region: 'Uttarakhand',
    typology: '8 Heritage Stone Suites & Cottages',
    timelineLabel: 'Pre-Launch Preview',
    scaleMetric: '2.6 Acres',
    sizeRange: '2,800 – 4,100 sq.ft',
    reraNote: 'Hill Heritage Guidelines Compliant',
    image: IMG_HILL_ESTATE,
    highlights: [
      'Low-density stone & slate hillside cottages',
      'Terraced botanical gardens & private sun decks',
      'Double-glazed thermal windows & radiant floor heating',
      'Dedicated estate management for absentee owners',
    ],
    milestones: [
      { phase: 'Heritage Slope & Structural Geotech Audit', status: 'Completed' },
      { phase: 'Sanction Drawings & Environmental Sign-off', status: 'In Progress' },
      { phase: 'Private Preview Invitations', status: 'Open Now' },
      { phase: 'Estimated Completion', status: '2028' },
    ],
  },
  {
    id: 'prj_del_haven',
    stage: 'delivered',
    name: 'Himalayan Cedar Haven',
    location: 'Old Mussoorie Road · Dehradun',
    region: 'Uttarakhand',
    typology: '24 Independent Hill Villas',
    timelineLabel: 'Delivered 2024',
    scaleMetric: '6.5 Acres · 100% Handed Over',
    sizeRange: '3,800 – 5,100 sq.ft',
    reraNote: 'OC & Completion Certificate Received',
    image: IMG_DELIVERED_ESTATE,
    highlights: [
      '24 custom stone-and-timber villas with private lawns',
      'Cobblestone tree-lined internal avenue & solar streetlamps',
      'Residents clubhouse, yoga pavilion & walking trail',
      'Active RWA with full occupancy across 24 families',
    ],
    milestones: [
      { phase: 'Groundbreaking & Infrastructure', status: 'Completed 2021' },
      { phase: 'Villa Superstructures & Stone Cladding', status: 'Completed 2023' },
      { phase: 'Occupancy Certificate & Final Handover', status: 'Delivered 2024' },
    ],
  },
  {
    id: 'prj_del_pinecrest',
    stage: 'delivered',
    name: 'Pinecrest Mountain Homes',
    location: 'Jakhan Ridge · Dehradun',
    region: 'Uttarakhand',
    typology: '16 Low-Rise Mountain Homes',
    timelineLabel: 'Delivered 2023',
    scaleMetric: '3.2 Acres · 16 Families',
    sizeRange: '2,450 – 3,400 sq.ft',
    reraNote: 'UKRERA Completed & Certified',
    image: IMG_HILL_HOME,
    highlights: [
      'Wrap-around glass verandahs overlooking cedar ravines',
      'Pitched slate roofing engineered for hill monsoons',
      'EV charging bays & full power backup',
      'Zero delivery delay — handed over ahead of schedule',
    ],
    milestones: [
      { phase: 'RERA Registration & Site Excavation', status: 'Completed 2020' },
      { phase: 'Landscape Terraces & Finishing', status: 'Completed 2022' },
      { phase: 'Registry & Resident Handover', status: 'Delivered 2023' },
    ],
  },
  {
    id: 'prj_del_greens',
    stage: 'delivered',
    name: 'Aaranya Crest Residences',
    location: 'Golf Course Ext. · Gurugram',
    region: 'Delhi NCR',
    typology: '64 Luxury Park-Facing Residences',
    timelineLabel: 'Delivered 2022',
    scaleMetric: '5.4 Acres · Fully Occupied',
    sizeRange: '3,100 – 4,400 sq.ft',
    reraNote: 'HRERA OC Granted',
    image: IMG_NCR_RES,
    highlights: [
      'Two residences per core with private lift lobbies',
      '3.6m clear ceiling heights & deep wrap balconies',
      'Dedicated concierge, lap pool & landscaped podium',
      'Proven secondary-market appreciation since handover',
    ],
    milestones: [
      { phase: 'Tower Core & Facade Completion', status: 'Completed 2021' },
      { phase: 'HRERA Occupation Certificate', status: 'Granted 2022' },
      { phase: 'Full Handover to 64 Families', status: 'Delivered 2022' },
    ],
  },
];

interface PortfolioShowcaseProps {
  externalTab?: PortfolioStage | null;
  onBrowseVerified: (region: string) => void;
}

export function PortfolioShowcase({
  externalTab,
  onBrowseVerified,
}: PortfolioShowcaseProps) {
  const [activeTab, setActiveTab] = useState<PortfolioStage>(externalTab || 'upcoming');
  const [dossierProject, setDossierProject] = useState<ShowcaseProject | null>(null);
  const [enquiryProject, setEnquiryProject] = useState<ShowcaseProject | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (externalTab) {
      setActiveTab(externalTab);
    }
  }, [externalTab]);

  const visibleProjects = SHOWCASE_PROJECTS.filter((p) => p.stage === activeTab);

  return (
    <section
      id="portfolio-showcase"
      aria-labelledby="portfolio-showcase-heading"
      className="border-y border-[#E7E4DC] bg-[#F4F1EA] py-16 sm:py-24 scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Minimal Header & Stage Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-10">
          <div className="space-y-2">
            <div className="w-10 h-px bg-[#9A7B4F]" />
            <h2
              id="portfolio-showcase-heading"
              className="font-display text-3xl sm:text-5xl font-medium text-[#171916] headline-balance"
            >
              {activeTab === 'upcoming' ? 'Upcoming launches' : 'Delivered work'}
            </h2>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#64615A] font-mono tabular-nums pt-0.5">
              <span>14+ Yrs</span>
              <span aria-hidden="true">·</span>
              <span>18 Delivered</span>
              <span aria-hidden="true">·</span>
              <span>420+ Families</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#9A7B4F]">3 Upcoming</span>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Portfolio stage"
            className="inline-flex items-center gap-1 p-1 bg-white border border-[#E7E4DC] rounded-sm self-start sm:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'upcoming'}
              onClick={() => setActiveTab('upcoming')}
              className={`min-h-[40px] px-5 py-1.5 rounded-sm text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === 'upcoming'
                  ? 'bg-[#141513] text-[#FAF9F6]'
                  : 'text-[#64615A] hover:text-[#171916]'
              }`}
            >
              Upcoming
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'delivered'}
              onClick={() => setActiveTab('delivered')}
              className={`min-h-[40px] px-5 py-1.5 rounded-sm text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === 'delivered'
                  ? 'bg-[#141513] text-[#FAF9F6]'
                  : 'text-[#64615A] hover:text-[#171916]'
              }`}
            >
              Delivered
            </button>
          </div>
        </div>

        {/* Architectural Image-First Visual Showcase Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {visibleProjects.map((project) => (
            <article key={project.id} className="group flex flex-col">
              <button
                type="button"
                onClick={() => setDossierProject(project)}
                className="relative aspect-[4/3] rounded-md overflow-hidden bg-[#141513] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D2E]"
              >
                {failedImages[project.image] ? (
                  <div className="w-full h-full bg-gradient-to-br from-[#141513] to-[#0F3D2E]" />
                ) : (
                  <img
                    src={project.image}
                    alt={`${project.name} in ${project.location}`}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    onError={() =>
                      setFailedImages((prev) => ({
                        ...prev,
                        [project.image]: true,
                      }))
                    }
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#141513]/85 via-[#141513]/15 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 text-white">
                  <div className="text-xs text-[#E7D7BA] tracking-wide">
                    {project.timelineLabel} · {project.location}
                  </div>
                  <h3 className="font-display text-2xl sm:text-3xl font-medium mt-0.5 leading-snug">
                    {project.name}
                  </h3>
                </div>
              </button>

              <div className="pt-4 px-0.5 flex items-center justify-between gap-3 border-b border-[#E7E4DC] pb-4">
                <div className="text-xs sm:text-sm text-[#64615A] truncate">
                  {project.typology}
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <button
                    type="button"
                    onClick={() => setDossierProject(project)}
                    className="text-xs sm:text-sm font-medium text-[#171916] hover:text-[#9A7B4F] transition-colors cursor-pointer"
                  >
                    Dossier
                  </button>
                  <button
                    type="button"
                    onClick={() => setEnquiryProject(project)}
                    className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-[#0F3D2E] hover:text-[#9A7B4F] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>{project.stage === 'upcoming' ? 'Register' : 'Inquire'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Digital Project Dossier & Milestones Modal */}
      {dossierProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${dossierProject.name} project dossier`}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px]"
          onClick={() => setDossierProject(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200"
          >
            <div className="relative aspect-[16/9] bg-slate-900">
              <img
                src={dossierProject.image}
                alt={dossierProject.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />
              <button
                type="button"
                onClick={() => setDossierProject(null)}
                aria-label="Close project dossier"
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-slate-950/60 hover:bg-slate-950/85 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                <div className="text-xs text-slate-200">
                  {dossierProject.timelineLabel} · {dossierProject.location}
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-semibold mt-1">
                  {dossierProject.name}
                </h3>
              </div>
            </div>

            <div className="p-6 sm:p-7 space-y-6">
              <dl className="grid grid-cols-3 gap-4 pb-5 border-b border-slate-100 text-xs sm:text-sm">
                <div>
                  <dt className="text-slate-500 text-xs">Typology</dt>
                  <dd className="font-medium text-slate-900 mt-0.5">{dossierProject.typology}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 text-xs">Parcel &amp; Size</dt>
                  <dd className="font-mono font-medium text-slate-900 tabular-nums mt-0.5">
                    {dossierProject.sizeRange}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 text-xs">Status</dt>
                  <dd className="font-medium text-[#0F4C3A] mt-0.5">{dossierProject.reraNote}</dd>
                </div>
              </dl>

              <div className="space-y-2.5">
                <h4 className="text-xs font-semibold text-slate-500">Architectural Highlights</h4>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-slate-700">
                  {dossierProject.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#0F4C3A] shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2.5">
                <h4 className="text-xs font-semibold text-slate-500">
                  {dossierProject.stage === 'upcoming'
                    ? 'Development & Launch Roadmap'
                    : 'Delivery & Handover Record'}
                </h4>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {dossierProject.milestones.map((m) => (
                    <div
                      key={m.phase}
                      className="px-4 py-3 flex items-center justify-between gap-4 text-xs sm:text-sm bg-white"
                    >
                      <span className="font-medium text-slate-800">{m.phase}</span>
                      <span className="font-mono text-xs text-[#0F4C3A] whitespace-nowrap">
                        {m.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = dossierProject;
                    setDossierProject(null);
                    setEnquiryProject(target);
                  }}
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0F4C3A] hover:bg-[#0B3B2D] text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  <span>
                    {dossierProject.stage === 'upcoming'
                      ? 'Request E-Brochure & Pre-Launch Access'
                      : 'Inquire on Resale / Similar Estates'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const region = dossierProject.region;
                    setDossierProject(null);
                    onBrowseVerified(region);
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 text-sm font-medium text-[#0F4C3A] hover:underline cursor-pointer"
                >
                  <span>View {dossierProject.region} inventory</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Priority Interest / E-Brochure / Site Visit Modal (wired to live CRM leads API) */}
      {enquiryProject && (
        <ProjectEnquiryModal
          project={enquiryProject}
          onClose={() => setEnquiryProject(null)}
        />
      )}
    </section>
  );
}

function ProjectEnquiryModal({
  project,
  onClose,
}: {
  project: ShowcaseProject;
  onClose: () => void;
}) {
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [requestType, setRequestType] = useState<
    'E-Brochure & Floor Plans' | 'Priority Pre-Launch Access' | 'Private Site Visit'
  >(
    project.stage === 'upcoming'
      ? 'Priority Pre-Launch Access'
      : 'Private Site Visit'
  );
  const [consent, setConsent] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!fullName.trim() || !mobile.trim()) {
      setError('Please enter your name and 10-digit Indian mobile number.');
      return;
    }
    if (!consent) {
      setError('Please accept the privacy consent to receive the dossier or callback.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ leadCode?: string; id?: string }>('/public/leads', {
        method: 'POST',
        body: {
          fullName: fullName.trim(),
          mobile: mobile.trim(),
          email: email.trim() || undefined,
          enquiryType:
            requestType === 'Private Site Visit' ? 'site_visit' : 'callback',
          market: project.region,
          city: project.location.split('·').pop()?.trim() || project.region,
          notes: `[${project.stage === 'upcoming' ? 'Upcoming Launch' : 'Delivered Landmark'}] ${project.name} — Requested: ${requestType}`,
          consentAccepted: true,
          consentVersion: 'privacy-2026-01',
        },
      });
      setSubmittedRef(res.leadCode || res.id || 'AE-PRIORITY');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to submit request. Please check your mobile number and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Register interest for ${project.name}`}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden"
      >
        <div className="px-6 py-5 border-b border-slate-100 flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-[#0F4C3A]">
              {project.stage === 'upcoming' ? 'Priority Registration' : 'Private Advisory'}
            </div>
            <h3 className="font-display text-xl font-semibold text-slate-900 mt-0.5">
              {project.name}
            </h3>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
              <MapPin className="w-3.5 h-3.5" />
              <span>{project.location}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close registration modal"
            className="w-10 h-10 rounded-lg text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {submittedRef ? (
            <div className="py-4 space-y-4 text-center">
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-[#0F4C3A] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h4 className="font-display text-xl font-semibold text-slate-900">
                  Request Registered
                </h4>
                <p className="text-sm text-slate-600">
                  Our advisory desk will share the {requestType.toLowerCase()} for{' '}
                  <span className="font-medium text-slate-900">{project.name}</span> shortly.
                </p>
              </div>
              <div className="inline-block px-3.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 font-mono text-xs text-slate-700 tabular-nums">
                Reference: {submittedRef}
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] px-6 py-2.5 rounded-lg bg-[#0F4C3A] hover:bg-[#0B3B2D] text-white text-sm font-medium cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  What would you like to receive?
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      'Priority Pre-Launch Access',
                      'E-Brochure & Floor Plans',
                      'Private Site Visit',
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setRequestType(opt)}
                      className={`min-h-[40px] px-2.5 py-2 rounded-lg border text-xs font-medium text-center transition-colors cursor-pointer ${
                        requestType === opt
                          ? 'border-[#0F4C3A] bg-emerald-50/70 text-[#0F4C3A]'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="prj-inq-name"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Full Name *
                </label>
                <input
                  id="prj-inq-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#0F4C3A]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="prj-inq-mobile"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Mobile Number *
                  </label>
                  <input
                    id="prj-inq-mobile"
                    type="tel"
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="+91 98100 00000"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#0F4C3A]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="prj-inq-email"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Email (for E-Brochure)
                  </label>
                  <input
                    id="prj-inq-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@domain.com"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#0F4C3A]"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-[#0F4C3A] focus:ring-[#0F4C3A]"
                />
                <span>
                  I authorize Aaranya Realty to contact me via phone, WhatsApp, or email with the
                  requested project dossier (DPDP privacy-2026-01).
                </span>
              </label>

              <div className="flex items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                  <ShieldCheck className="w-4 h-4 text-[#0F4C3A]" />
                  <span>Direct advisor callback</span>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0F4C3A] hover:bg-[#0B3B2D] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  <Calendar className="w-4 h-4" />
                  <span>{submitting ? 'Submitting...' : 'Submit Request'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
