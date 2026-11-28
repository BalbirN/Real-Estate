import {
  Building2,
  CheckCircle2,
  ClipboardCheck,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';
import React, { useState } from 'react';
import { ApiError, apiRequest } from '../lib/api';

const SERVICE_CITIES = [
  'Dehradun',
  'Rishikesh',
  'Mussoorie',
  'Haridwar',
  'Gurugram',
  'Noida',
  'Greater Noida',
  'Delhi',
  'Faridabad',
  'Ghaziabad',
];

const FOCUS_CATEGORIES = [
  'Residential',
  'Commercial',
  'Land / Plots',
  'Villa / Lifestyle',
  'Hospitality',
  'Investment',
];

const GOVERNANCE_STANDARDS = [
  {
    num: '01.',
    title: 'Ownership & Source Attribution',
    desc: 'Every listing clearly identifies whether it is company-owned, direct-owner mandate, developer-authorised, or verified channel-partner inventory.',
  },
  {
    num: '02.',
    title: 'Mandatory Internal Approval Queue',
    desc: 'Channel partners submit drafts with authority letters and land-use records; Operations verifies every listing within 1 business day before publication.',
  },
  {
    num: '03.',
    title: 'Jurisdiction-Specific RERA & Land-Use Fields',
    desc: 'Structured tracking for UKRERA, UPRERA, HRERA, Delhi RERA, and Uttarakhand Section 143 residential conversion status.',
  },
  {
    num: '04.',
    title: 'Scoped Portal Isolation & DPDP Privacy',
    desc: 'Partners view only their own inventory, permitted shared enquiries, and commission statements while customer data stays DPDP compliant.',
  },
];

interface SubmittedApplication {
  id: string;
  legalName: string;
  reraRegistrationNo: string;
  serviceCities: string[];
  email: string;
}

export function PartnerRegistrationHub({ onOpenAuth }: { onOpenAuth: () => void }) {
  const [activeMode, setActiveMode] = useState<'register' | 'signin'>('register');

  // Partner Form fields
  const [legalName, setLegalName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [partnerType, setPartnerType] = useState<'Brokerage' | 'Channel Agency' | 'Independent Consultant'>(
    'Brokerage'
  );
  const [experienceBand, setExperienceBand] = useState('3–7 Years');
  const [primaryContact, setPrimaryContact] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [officeAddress, setOfficeAddress] = useState('');
  const [reraRegistrationNo, setReraRegistrationNo] = useState('');
  const [reraAuthority, setReraAuthority] = useState('Uttarakhand RERA (UKRERA)');
  const [pan, setPan] = useState('');
  const [gstin, setGstin] = useState('');
  const [selectedCities, setSelectedCities] = useState<string[]>(['Dehradun']);
  const [focusCategories, setFocusCategories] = useState<string[]>(['Residential']);

  // Mandatory compliance declarations before registering
  const [confirmAccuracy, setConfirmAccuracy] = useState(false);
  const [confirmVerificationPolicy, setConfirmVerificationPolicy] = useState(false);
  const [confirmDpdpCode, setConfirmDpdpCode] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<SubmittedApplication | null>(null);

  const toggleCity = (city: string) => {
    setSelectedCities((prev) =>
      prev.includes(city) ? prev.filter((c) => c !== city) : [...prev, city]
    );
  };

  const toggleCategory = (cat: string) => {
    setFocusCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const allDeclarationsChecked =
    confirmAccuracy && confirmVerificationPolicy && confirmDpdpCode;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (selectedCities.length === 0) {
      setError('Please select at least one service city where your brokerage operates.');
      return;
    }

    const cleanPan = pan.trim().toUpperCase();
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(cleanPan)) {
      setError('Please enter a valid 10-character PAN (for example, ABCDE1234F).');
      return;
    }

    if (!officeAddress.trim()) {
      setError('Please provide your primary office address.');
      return;
    }

    if (!allDeclarationsChecked) {
      setError('Please confirm all three mandatory partner compliance declarations before registering.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ id: string }>('/partners/applications', {
        method: 'POST',
        body: {
          legalName: legalName.trim(),
          displayName: (displayName.trim() || legalName.trim()),
          partnerType,
          experienceBand,
          primaryContact: primaryContact.trim(),
          email: email.trim(),
          mobile: mobile.trim(),
          website: website.trim() || undefined,
          officeAddress: officeAddress.trim(),
          serviceCities: selectedCities,
          focusCategories,
          pan: cleanPan,
          gstin: gstin.trim() || undefined,
          reraRegistrationNo: reraRegistrationNo.trim(),
          reraAuthority,
          declarationsAccepted: true,
        },
      });
      setSubmitted({
        id: res.id,
        legalName: legalName.trim(),
        reraRegistrationNo: reraRegistrationNo.trim(),
        serviceCities: [...selectedCities],
        email: email.trim(),
      });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to submit partner registration form. Please verify your details.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmitted(null);
    setLegalName('');
    setDisplayName('');
    setPrimaryContact('');
    setMobile('');
    setEmail('');
    setWebsite('');
    setOfficeAddress('');
    setReraRegistrationNo('');
    setPan('');
    setGstin('');
    setSelectedCities(['Dehradun']);
    setFocusCategories(['Residential']);
    setConfirmAccuracy(false);
    setConfirmVerificationPolicy(false);
    setConfirmDpdpCode(false);
    setError(null);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
        {/* Top Portal Header + Mode Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-slate-200">
          <div className="max-w-3xl space-y-3">
            <div className="text-xs font-medium text-[#0F4C3A]">
              Uttarakhand &amp; Delhi NCR · Verified Brokerage Network
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-slate-900 headline-balance">
              Channel Partner Portal &amp; Registration
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Built for verified brokerage operations, not unmoderated classifieds. New partners must complete the Partner Registration Form below for RERA and KYC verification before portal credentials are activated.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Partner Portal Access"
            className="inline-flex rounded-lg border border-slate-200 bg-white p-1 self-start lg:self-auto shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeMode === 'register'}
              onClick={() => setActiveMode('register')}
              className={`inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                activeMode === 'register'
                  ? 'bg-[#0F4C3A] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ClipboardCheck className="w-4 h-4 shrink-0" />
              <span>Register as Partner</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeMode === 'signin'}
              onClick={() => setActiveMode('signin')}
              className={`inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                activeMode === 'signin'
                  ? 'bg-[#0F4C3A] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <KeyRound className="w-4 h-4 shrink-0" />
              <span>Approved Partner Sign In</span>
            </button>
          </div>
        </div>

        {activeMode === 'signin' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
              <div className="w-11 h-11 rounded-lg bg-[#0F4C3A]/10 text-[#0F4C3A] flex items-center justify-center">
                <Building2 className="w-5 h-5" />
              </div>
              <div className="space-y-2">
                <h2 className="font-display text-2xl font-semibold text-slate-900">
                  Sign in to your approved Partner Portal
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Once your Channel Partner Registration Form has been verified and approved by Aaranya Realty Operations, sign in to submit property inventory, track verification status, view permitted shared enquiries, and review commission statements.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-lg bg-[#0F4C3A] hover:bg-[#0B3B2D] text-white text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>Open Partner Sign In</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveMode('register')}
                  className="inline-flex items-center justify-center min-h-[46px] px-5 py-2.5 rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-50 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
                >
                  Not registered yet? Fill Partner Form
                </button>
              </div>
            </div>

            <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <ShieldCheck className="w-4 h-4 text-[#0F4C3A]" />
                <span>Registration Prerequisite</span>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Unregistered brokerages cannot self-create portal logins. Every new partner must first complete the mandatory Partner Registration Form with an active RERA registration number and PAN for Operations verification.
              </p>
              <button
                type="button"
                onClick={() => setActiveMode('register')}
                className="text-sm font-medium text-[#0F4C3A] hover:underline cursor-pointer"
              >
                Complete Partner Registration Form
              </button>
            </aside>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Left 8 Columns: Mandatory Partner Registration Form */}
            <div className="lg:col-span-8">
              {submitted ? (
                <div className="bg-white border border-emerald-200 rounded-xl p-6 sm:p-8 space-y-5">
                  <div className="flex items-center gap-2.5 text-emerald-900">
                    <CheckCircle2 className="w-6 h-6 text-[#0F4C3A] shrink-0" />
                    <h2 className="font-display text-2xl font-semibold">
                      Partner Registration Form Submitted
                    </h2>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    Your application has been queued in the Aaranya Realty Admin Partner Directory for RERA, PAN, and channel agreement verification (target turnaround: 1 business day).
                  </p>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                    <div>
                      <dt className="text-slate-500">Application Reference ID</dt>
                      <dd className="font-mono font-semibold text-slate-900 mt-0.5">{submitted.id}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Approval Status</dt>
                      <dd className="font-medium text-amber-800 mt-0.5">Pending Operations Verification</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Legal Business Name</dt>
                      <dd className="font-medium text-slate-900 mt-0.5">{submitted.legalName}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">RERA Registration No.</dt>
                      <dd className="font-mono text-slate-900 mt-0.5">{submitted.reraRegistrationNo}</dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-slate-500">Service Cities &amp; Notification Email</dt>
                      <dd className="text-slate-900 mt-0.5">
                        {submitted.serviceCities.join(', ')} · Updates will be sent to{' '}
                        <span className="font-mono">{submitted.email}</span>
                      </dd>
                    </div>
                  </dl>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      type="button"
                      onClick={onOpenAuth}
                      className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0F4C3A] hover:bg-[#0B3B2D] text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Already Approved? Sign In
                    </button>
                    <button
                      type="button"
                      onClick={resetForm}
                      className="min-h-[44px] px-5 py-2.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Submit Another Partner Form
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-8"
                >
                  <div className="space-y-1.5 border-b border-slate-200 pb-5">
                    <h2 className="font-display text-2xl font-semibold text-slate-900">
                      Channel Partner Registration Form
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600">
                      Complete all mandatory brokerage, RERA, and compliance fields below to register as a verified Aaranya Realty partner.
                    </p>
                  </div>

                  {error && (
                    <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
                      {error}
                    </div>
                  )}

                  {/* Section 1: Business & Entity Details */}
                  <fieldset className="space-y-4">
                    <legend className="text-sm font-semibold text-slate-900">
                      01. Business &amp; Entity Details
                    </legend>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="pf-legal" className="block text-xs font-medium text-slate-700 mb-1">
                          Legal Business / Firm Name *
                        </label>
                        <input
                          id="pf-legal"
                          type="text"
                          required
                          value={legalName}
                          onChange={(e) => setLegalName(e.target.value)}
                          placeholder="e.g. Shivalik Realty Advisors LLP"
                          className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                        />
                      </div>

                      <div>
                        <label htmlFor="pf-display" className="block text-xs font-medium text-slate-700 mb-1">
                          Brand / Display Name (Optional)
                        </label>
                        <input
                          id="pf-display"
                          type="text"
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          placeholder="Public trade name if different"
                          className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                        />
                      </div>

                      <div>
                        <label htmlFor="pf-type" className="block text-xs font-medium text-slate-700 mb-1">
                          Partner Type *
                        </label>
                        <select
                          id="pf-type"
                          value={partnerType}
                          onChange={(e) =>
                            setPartnerType(
                              e.target.value as
                                | 'Brokerage'
                                | 'Channel Agency'
                                | 'Independent Consultant'
                            )
                          }
                          className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                        >
                          <option value="Brokerage">Brokerage Firm</option>
                          <option value="Channel Agency">Channel Sales Agency</option>
                          <option value="Independent Consultant">Independent RERA Consultant</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="pf-exp" className="block text-xs font-medium text-slate-700 mb-1">
                          Years Active in Real Estate *
                        </label>
                        <select
                          id="pf-exp"
                          value={experienceBand}
                          onChange={(e) => setExperienceBand(e.target.value)}
                          className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                        >
                          <option value="< 1 Year">Under 1 Year</option>
                          <option value="1–3 Years">1–3 Years</option>
                          <option value="3–7 Years">3–7 Years</option>
                          <option value="7+ Years">7+ Years</option>
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label htmlFor="pf-address" className="block text-xs font-medium text-slate-700 mb-1">
                          Primary Office Address *
                        </label>
                        <input
                          id="pf-address"
                          type="text"
                          required
                          value={officeAddress}
                          onChange={(e) => setOfficeAddress(e.target.value)}
                          placeholder="Building, street, locality, city, pin code"
                          className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                        />
                      </div>
                    </div>
                  </fieldset>

                  {/* Section 2: Primary Contact */}
                  <fieldset className="space-y-4 pt-6 border-t border-slate-200">
                    <legend className="text-sm font-semibold text-slate-900">
                      02. Primary Contact &amp; Communications
                    </legend>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="pf-contact" className="block text-xs font-medium text-slate-700 mb-1">
                          Authorized Contact Person *
                        </label>
                        <input
                          id="pf-contact"
                          type="text"
                          required
                          value={primaryContact}
                          onChange={(e) => setPrimaryContact(e.target.value)}
                          placeholder="Full name of principal / director"
                          className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                        />
                      </div>

                      <div>
                        <label htmlFor="pf-mobile" className="block text-xs font-medium text-slate-700 mb-1">
                          Mobile Number (India) *
                        </label>
                        <input
                          id="pf-mobile"
                          type="tel"
                          required
                          value={mobile}
                          onChange={(e) => setMobile(e.target.value)}
                          placeholder="+91 98XXX XXXXX"
                          className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                        />
                      </div>

                      <div>
                        <label htmlFor="pf-email" className="block text-xs font-medium text-slate-700 mb-1">
                          Business Email *
                        </label>
                        <input
                          id="pf-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="partner@brokerage.in"
                          className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                        />
                      </div>

                      <div>
                        <label htmlFor="pf-web" className="block text-xs font-medium text-slate-700 mb-1">
                          Website or Profile URL (Optional)
                        </label>
                        <input
                          id="pf-web"
                          type="url"
                          value={website}
                          onChange={(e) => setWebsite(e.target.value)}
                          placeholder="https://example.in"
                          className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                        />
                      </div>
                    </div>
                  </fieldset>

                  {/* Section 3: RERA, KYC & Service Scope */}
                  <fieldset className="space-y-4 pt-6 border-t border-slate-200">
                    <legend className="text-sm font-semibold text-slate-900">
                      03. RERA Registration, KYC &amp; Territory Scope
                    </legend>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="pf-rera" className="block text-xs font-medium text-slate-700 mb-1">
                          RERA Agent Registration No. *
                        </label>
                        <input
                          id="pf-rera"
                          type="text"
                          required
                          value={reraRegistrationNo}
                          onChange={(e) => setReraRegistrationNo(e.target.value)}
                          placeholder="e.g. UKREA04240000182"
                          className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                        />
                      </div>

                      <div>
                        <label htmlFor="pf-auth" className="block text-xs font-medium text-slate-700 mb-1">
                          RERA Jurisdiction *
                        </label>
                        <select
                          id="pf-auth"
                          value={reraAuthority}
                          onChange={(e) => setReraAuthority(e.target.value)}
                          className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                        >
                          <option value="Uttarakhand RERA (UKRERA)">Uttarakhand RERA (UKRERA)</option>
                          <option value="Haryana RERA (HRERA Gurugram)">Haryana RERA (HRERA Gurugram)</option>
                          <option value="Uttar Pradesh RERA (UPRERA)">Uttar Pradesh RERA (UPRERA)</option>
                          <option value="Delhi RERA">Delhi RERA</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="pf-pan" className="block text-xs font-medium text-slate-700 mb-1">
                          PAN (10 Characters, Masked on Storage) *
                        </label>
                        <input
                          id="pf-pan"
                          type="text"
                          required
                          maxLength={10}
                          value={pan}
                          onChange={(e) => setPan(e.target.value.toUpperCase())}
                          placeholder="ABCDE1234F"
                          className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono uppercase text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                        />
                      </div>

                      <div>
                        <label htmlFor="pf-gst" className="block text-xs font-medium text-slate-700 mb-1">
                          GSTIN (Optional)
                        </label>
                        <input
                          id="pf-gst"
                          type="text"
                          maxLength={15}
                          value={gstin}
                          onChange={(e) => setGstin(e.target.value.toUpperCase())}
                          placeholder="05AAHCH8821K1Z4"
                          className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono uppercase text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                        />
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-medium text-slate-700 mb-2">
                        Service Cities * (Select at least one)
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {SERVICE_CITIES.map((city) => {
                          const selected = selectedCities.includes(city);
                          return (
                            <button
                              key={city}
                              type="button"
                              onClick={() => toggleCity(city)}
                              aria-pressed={selected}
                              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                                selected
                                  ? 'bg-[#0F4C3A] text-white border-[#0F4C3A]'
                                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                              }`}
                            >
                              {city}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-medium text-slate-700 mb-2">
                        Primary Inventory Focus
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {FOCUS_CATEGORIES.map((cat) => {
                          const selected = focusCategories.includes(cat);
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => toggleCategory(cat)}
                              aria-pressed={selected}
                              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                                selected
                                  ? 'bg-slate-900 text-white border-slate-900'
                                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                              }`}
                            >
                              {cat}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </fieldset>

                  {/* Section 4: Mandatory Partner Declarations */}
                  <fieldset className="space-y-3 pt-6 border-t border-slate-200">
                    <legend className="text-sm font-semibold text-slate-900">
                      04. Mandatory Governance &amp; Compliance Declarations *
                    </legend>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs text-slate-700">
                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={confirmAccuracy}
                          onChange={(e) => setConfirmAccuracy(e.target.checked)}
                          className="mt-0.5 w-4 h-4 accent-[#0F4C3A] shrink-0"
                        />
                        <span>
                          I confirm that the legal entity details, PAN, and RERA agent registration provided in this form are active and accurate.
                        </span>
                      </label>

                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={confirmVerificationPolicy}
                          onChange={(e) => setConfirmVerificationPolicy(e.target.checked)}
                          className="mt-0.5 w-4 h-4 accent-[#0F4C3A] shrink-0"
                        />
                        <span>
                          I acknowledge that every listing submitted through the Partner Portal enters internal Operations verification and cannot be self-published without approval.
                        </span>
                      </label>

                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={confirmDpdpCode}
                          onChange={(e) => setConfirmDpdpCode(e.target.checked)}
                          className="mt-0.5 w-4 h-4 accent-[#0F4C3A] shrink-0"
                        />
                        <span>
                          I agree to Aaranya Realty&apos;s Channel Partner Code of Conduct and India&apos;s DPDP buyer privacy notice (<span className="font-mono">privacy-2026-01</span>).
                        </span>
                      </label>
                    </div>
                  </fieldset>

                  <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                    <button
                      type="submit"
                      disabled={submitting || !allDeclarationsChecked}
                      className="min-h-[46px] px-6 py-2.5 rounded-lg bg-[#0F4C3A] hover:bg-[#0B3B2D] disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {submitting ? 'Submitting Partner Form…' : 'Complete Partner Registration'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveMode('signin')}
                      className="text-xs sm:text-sm font-medium text-[#0F4C3A] hover:underline cursor-pointer"
                    >
                      Already approved? Sign in to Partner Portal
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Right 4 Columns: Governance Standards (Relocated from Main Page) */}
            <aside className="lg:col-span-4 space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="space-y-1.5">
                  <h2 className="font-display text-xl font-semibold text-slate-900">
                    Partner Governance Standards
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Every onboarded partner operates under clear ownership attribution, approval controls, and buyer privacy guardrails.
                  </p>
                </div>

                <div className="divide-y divide-slate-200 border-t border-slate-200">
                  {GOVERNANCE_STANDARDS.map((item) => (
                    <div key={item.num} className="py-4 flex gap-3.5">
                      <span className="font-mono text-xs font-medium text-[#0F4C3A] shrink-0 pt-0.5">
                        {item.num}
                      </span>
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <div className="text-xs font-semibold text-slate-900">Already an approved partner?</div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Approved partners can sign in directly to manage listings, submit new mandates, and inspect permitted enquiries.
                </p>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="w-full min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-50 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
                >
                  Sign In to Partner Portal
                </button>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
