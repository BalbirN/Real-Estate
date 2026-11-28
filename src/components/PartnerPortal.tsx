import {
  AlertCircle,
  Building2,
  CheckCircle2,
  FileCheck,
  IndianRupee,
  Plus,
  Send,
  ShieldAlert,
  Users,
} from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ApiError, apiRequest } from '../lib/api';
import {
  formatFullINR,
  formatINR,
  formatShortDate,
  leadStatusLabel,
  verificationStatusLabel,
} from '../shared/formatters';
import type { Partner, Property, PropertyCategory, TransactionType } from '../shared/types';
import { PartnerRegistrationHub } from './PartnerRegistrationForm';

interface PartnerDashboardData {
  partner: Partner;
  stats: {
    total: number;
    draft: number;
    submitted: number;
    changesRequested: number;
    published: number;
    rejected: number;
  };
  listings: Property[];
  permittedEnquiries: {
    id: string;
    leadNumber: string;
    contactName: string;
    contactMobileMasked: string;
    propertyTitle?: string;
    status: string;
    createdAt: string;
    nextAction: string;
  }[];
  commissionStatements: {
    id: string;
    propertyTitle: string;
    bookingDate: string;
    partnerSplitAmount: number;
    financeStatus: string;
  }[];
}

export function PartnerPortal({ onOpenAuth }: { onOpenAuth: () => void }) {
  const { user, exitImpersonation } = useAuth();
  const [tab, setTab] = useState<'listings' | 'add' | 'enquiries' | 'profile'>('listings');
  const [data, setData] = useState<PartnerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [showRegFormForStaff, setShowRegFormForStaff] = useState(false);

  const loadData = useCallback(async () => {
    if (!user || user.role !== 'CHANNEL_PARTNER') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<PartnerDashboardData>('/partner/me');
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load partner portal.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (!user) {
    return <PartnerRegistrationHub onOpenAuth={onOpenAuth} />;
  }

  if (user.role !== 'CHANNEL_PARTNER') {
    if (showRegFormForStaff) {
      return (
        <div>
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-xs text-amber-900">
            <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
              <span>
                Signed in as internal user <strong>{user.fullName}</strong> ({user.role}) — viewing Partner Registration Form.
              </span>
              <button
                type="button"
                onClick={() => setShowRegFormForStaff(false)}
                className="font-semibold underline cursor-pointer"
              >
                Back to Scoped Access Info
              </button>
            </div>
          </div>
          <PartnerRegistrationHub onOpenAuth={onOpenAuth} />
        </div>
      );
    }

    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <ShieldAlert className="w-8 h-8 text-amber-600 mx-auto" />
        <h1 className="font-display text-2xl font-semibold text-slate-900">Scoped Partner Access</h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          You are currently signed in as <strong>{user.fullName}</strong> ({user.role}). To preview an isolated Channel Partner Portal (Himalayan Horizons or NCR Prime Advisory), use the Account switcher in Audited Support View, or open the Partner Registration Form below.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={onOpenAuth}
            className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0F4C3A] text-white text-sm font-medium cursor-pointer"
          >
            Switch Account / Support View
          </button>
          <button
            type="button"
            onClick={() => setShowRegFormForStaff(true)}
            className="min-h-[44px] px-5 py-2.5 rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-50 text-sm font-medium cursor-pointer"
          >
            View Partner Registration Form
          </button>
        </div>
      </div>
    );
  }

  const handleResubmit = async (prop: Property) => {
    setBannerMsg(null);
    try {
      await apiRequest(`/properties/${prop.id}/submit`, {
        method: 'POST',
        body: {
          submissionNote: 'Updated owner authorization evidence and re-submitted for verification.',
          checklist: {
            priceConfirmed: true,
            ownershipOrAuthorityEvidence: true,
            photosAuthorized: true,
            reraApplicabilityReviewed: true,
          },
        },
      });
      setBannerMsg(`${prop.propertyCode} submitted to internal Inventory Ops verification queue.`);
      loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to submit listing.');
    }
  };

  const handleAvailabilityChange = async (propId: string, availabilityStatus: string) => {
    setBannerMsg(null);
    try {
      await apiRequest(`/properties/${propId}/status`, {
        method: 'PATCH',
        body: { availabilityStatus },
      });
      setBannerMsg('Listing availability status updated.');
      loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update availability.');
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 pb-16">
      {user.impersonatedBy && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-xs text-amber-900">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <span>
              Audited Support View active: viewing <strong>{data?.partner.displayName || user.fullName}</strong> as{' '}
              {user.impersonatedBy.fullName}.
            </span>
            <button
              type="button"
              onClick={() => exitImpersonation()}
              className="font-semibold underline cursor-pointer"
            >
              Return to Admin
            </button>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6">
        {/* Partner Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <div className="text-xs text-slate-500">
              Channel Partner Portal · Scoped Isolation Active · RERA: <span className="font-mono">{data?.partner.reraRegistrationNo || '—'}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 mt-1">
              {data?.partner.displayName || user.fullName}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setTab('add')}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg bg-[#0F4C3A] hover:bg-[#0B3B2D] text-white text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Submit New Listing</span>
          </button>
        </div>

        {/* KPI Strip */}
        {data && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
            {[
              { label: 'My Listings', value: data.stats.total },
              { label: 'Published Live', value: data.stats.published },
              { label: 'Pending Review', value: data.stats.submitted },
              { label: 'Changes Needed', value: data.stats.changesRequested },
              { label: 'Drafts', value: data.stats.draft },
              { label: 'Shared Enquiries', value: data.permittedEnquiries.length },
            ].map((s) => (
              <div key={s.label} className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="text-xs text-slate-500">{s.label}</div>
                <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">{s.value}</div>
              </div>
            ))}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
          {[
            { id: 'listings', label: 'My Listings', icon: Building2 },
            { id: 'add', label: 'Add Listing Wizard', icon: Plus },
            { id: 'enquiries', label: 'Permitted Enquiries', icon: Users },
            { id: 'profile', label: 'Compliance & Payouts', icon: FileCheck },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-md text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  tab === t.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {error && (
          <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">{error}</div>
        )}
        {bannerMsg && (
          <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
            {bannerMsg}
          </div>
        )}

        {loading ? (
          <div className="h-64 rounded-xl bg-white border border-slate-200 animate-pulse" />
        ) : !data ? null : (
          <>
            {tab === 'listings' && (
              <div className="space-y-4">
                <div className="text-xs text-slate-600 bg-white border border-slate-200 rounded-lg p-3.5 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-[#0F4C3A] shrink-0 mt-0.5" />
                  <span>
                    Partner Governance Policy: You only see listings owned by <strong>{data.partner.displayName}</strong>. Submitted listings enter the internal verification queue and cannot be self-published.
                  </span>
                </div>

                {data.listings.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
                    <p className="text-sm text-slate-600">No listings created yet.</p>
                    <button
                      type="button"
                      onClick={() => setTab('add')}
                      className="min-h-[44px] px-4 py-2 rounded-lg bg-[#0F4C3A] text-white text-sm font-medium cursor-pointer"
                    >
                      Create First Listing
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {data.listings.map((p) => (
                      <div
                        key={p.id}
                        className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="space-y-1.5 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                            <span className="font-mono text-slate-700">{p.propertyCode}</span>
                            <span>·</span>
                            <span>{p.city}, {p.locality}</span>
                            <span>·</span>
                            <span
                              className={`font-medium ${
                                p.verificationStatus === 'approved'
                                  ? 'text-emerald-700'
                                  : p.verificationStatus === 'changes_requested' || p.verificationStatus === 'rejected'
                                    ? 'text-amber-700'
                                    : 'text-slate-700'
                              }`}
                            >
                              {verificationStatusLabel(p.verificationStatus)}
                            </span>
                            <span>·</span>
                            <span>Publication: {p.publicationStatus}</span>
                          </div>

                          <h3 className="font-display text-lg font-semibold text-slate-900">{p.title}</h3>

                          <div className="text-xs text-slate-600 font-mono tabular-nums">
                            {formatINR(p.priceAmount, p.priceOnRequest)} · {p.areaValue} {p.areaUnit} · Updated {formatShortDate(p.updatedAt)}
                          </div>

                          {p.lastReviewNote && (
                            <div className="mt-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                              <strong>Reviewer Feedback:</strong> {p.lastReviewNote}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                          <select
                            aria-label={`Availability for ${p.propertyCode}`}
                            value={p.availabilityStatus}
                            onChange={(e) => handleAvailabilityChange(p.id, e.target.value)}
                            className="min-h-[42px] px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium bg-white text-slate-800"
                          >
                            <option value="available">Available</option>
                            <option value="under_offer">Under Offer</option>
                            <option value="unavailable">Unavailable</option>
                          </select>

                          {(p.verificationStatus === 'draft' || p.verificationStatus === 'changes_requested') && (
                            <button
                              type="button"
                              onClick={() => handleResubmit(p)}
                              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg bg-[#0F4C3A] hover:bg-[#0B3B2D] text-white text-xs font-medium cursor-pointer whitespace-nowrap"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>{p.verificationStatus === 'changes_requested' ? 'Resubmit for Approval' : 'Submit for Approval'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'add' && (
              <PartnerAddListingForm
                onCreated={(code) => {
                  setBannerMsg(`Listing ${code} submitted to internal verification queue (target SLA: 1 business day).`);
                  setTab('listings');
                  loadData();
                }}
              />
            )}

            {tab === 'enquiries' && (
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="p-5 border-b border-slate-200">
                  <h2 className="font-display text-lg font-semibold text-slate-900">Permitted Listing Enquiries</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Only enquiries explicitly shared for your listings appear here. Full CRM customer database remains restricted.
                  </p>
                </div>
                {data.permittedEnquiries.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500">No shared enquiries for your listings yet.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="py-3 px-4 font-medium">Lead #</th>
                          <th className="py-3 px-4 font-medium">Buyer</th>
                          <th className="py-3 px-4 font-medium">Listing</th>
                          <th className="py-3 px-4 font-medium">Stage</th>
                          <th className="py-3 px-4 font-medium">Created</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {data.permittedEnquiries.map((e) => (
                          <tr key={e.id} className="hover:bg-slate-50">
                            <td className="py-3 px-4 font-mono text-xs text-slate-700">{e.leadNumber}</td>
                            <td className="py-3 px-4">
                              <div className="font-medium text-slate-900">{e.contactName}</div>
                              <div className="font-mono text-xs text-slate-500">{e.contactMobileMasked}</div>
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-700">{e.propertyTitle || '—'}</td>
                            <td className="py-3 px-4 text-xs font-medium text-[#0F4C3A]">{leadStatusLabel(e.status)}</td>
                            <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums">
                              {formatShortDate(e.createdAt)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {tab === 'profile' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-lg font-semibold text-slate-900">Partner Compliance Profile</h2>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <div>
                      <dt className="text-xs text-slate-500">Legal Entity</dt>
                      <dd className="font-medium text-slate-900 mt-0.5">{data.partner.legalName}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">RERA Registration</dt>
                      <dd className="font-mono text-slate-900 mt-0.5">{data.partner.reraRegistrationNo}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">RERA Authority</dt>
                      <dd className="text-slate-900 mt-0.5">{data.partner.reraAuthority}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">PAN / GSTIN</dt>
                      <dd className="font-mono text-slate-900 mt-0.5">
                        {data.partner.panMasked} {data.partner.gstin ? `· ${data.partner.gstin}` : ''}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Agreement Status</dt>
                      <dd className="font-medium text-emerald-700 mt-0.5 capitalize">{data.partner.agreementStatus}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Agreed Standard Rate</dt>
                      <dd className="font-mono text-slate-900 mt-0.5 tabular-nums">{data.partner.commissionRatePct}%</dd>
                    </div>
                  </dl>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div className="flex items-center gap-2">
                    <IndianRupee className="w-4 h-4 text-[#0F4C3A]" />
                    <h2 className="font-display text-lg font-semibold text-slate-900">Agreed Payout Statements</h2>
                  </div>
                  {data.commissionStatements.length === 0 ? (
                    <p className="text-sm text-slate-500">No closed payout statements recorded yet.</p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {data.commissionStatements.map((c) => (
                        <div key={c.id} className="py-3 flex items-center justify-between gap-3">
                          <div>
                            <div className="text-sm font-medium text-slate-900">{c.propertyTitle}</div>
                            <div className="text-xs text-slate-500">
                              Booked {formatShortDate(c.bookingDate)} · Status: {c.financeStatus.replace('_', ' ')}
                            </div>
                          </div>
                          <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                            {formatFullINR(c.partnerSplitAmount)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function PartnerAddListingForm({ onCreated }: { onCreated: (propertyCode: string) => void }) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<PropertyCategory>('Residential');
  const [subtype, setSubtype] = useState('3 BHK Apartment');
  const transactionType: TransactionType = 'buy';
  const [city, setCity] = useState('Dehradun');
  const [locality, setLocality] = useState('');
  const [pincode, setPincode] = useState('248001');
  const [addressLine, setAddressLine] = useState('');
  const [publicLocationPrecision, setPublicLocationPrecision] = useState<'approximate' | 'exact'>('approximate');
  const [priceAmount, setPriceAmount] = useState('14500000');
  const [priceOnRequest, setPriceOnRequest] = useState(false);
  const [areaValue, setAreaValue] = useState('2100');
  const [areaUnit, setAreaUnit] = useState<'sq.ft' | 'sq.yd' | 'acres'>('sq.ft');
  const [bedrooms, setBedrooms] = useState('3');
  const [bathrooms, setBathrooms] = useState('3');
  const [possessionStatus, setPossessionStatus] = useState('Ready to Move');
  const [landUseStatus, setLandUseStatus] = useState('');
  const [reraProjectNo, setReraProjectNo] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [authorityRef, setAuthorityRef] = useState('');
  const [description, setDescription] = useState('');
  const [checklist, setChecklist] = useState({
    priceConfirmed: true,
    ownershipOrAuthorityEvidence: true,
    photosAuthorized: true,
    reraApplicabilityReviewed: true,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent, submitImmediately: boolean) => {
    e.preventDefault();
    setError(null);
    if (!title.trim() || !locality.trim() || !ownerName.trim()) {
      setError('Title, locality, and owner/representative name are required.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await apiRequest<Property>('/properties', {
        method: 'POST',
        body: {
          title,
          category,
          subtype,
          transactionType,
          city,
          locality,
          pincode,
          addressLine,
          publicLocationPrecision,
          priceAmount: Number(priceAmount) || 0,
          priceOnRequest,
          areaValue: Number(areaValue) || 1000,
          areaUnit,
          bedrooms: category === 'Land / Plots' || category === 'Commercial' ? undefined : Number(bedrooms) || undefined,
          bathrooms: category === 'Land / Plots' ? undefined : Number(bathrooms) || undefined,
          possessionStatus,
          landUseStatus: category === 'Land / Plots' ? landUseStatus || 'Residential Converted' : undefined,
          reraProjectNo: reraProjectNo || undefined,
          ownerName,
          ownerPhone,
          authorityRef,
          description,
          checklist,
          submitImmediately,
        },
      });
      onCreated(created.propertyCode);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save listing.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6" onSubmit={(e) => handleSubmit(e, true)}>
      <div>
        <h2 className="font-display text-xl font-semibold text-slate-900">Submit New Property Listing</h2>
        <p className="text-xs text-slate-500 mt-1">
          Complete all mandatory fields (PRD Appendix B). Submitted listings enter the Operations verification queue before publication.
        </p>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">{error}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="sm:col-span-2 lg:col-span-3">
          <label className="block text-xs font-medium text-slate-700 mb-1">Listing Title *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Oakview 3 BHK Independent Floor, Jakhan"
            className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Category *</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as PropertyCategory)}
            className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          >
            <option value="Residential">Residential</option>
            <option value="Commercial">Commercial</option>
            <option value="Land / Plots">Land / Plots</option>
            <option value="Villa / Lifestyle">Villa / Lifestyle</option>
            <option value="Hospitality">Hospitality</option>
            <option value="Investment">Investment</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Subtype</label>
          <input
            type="text"
            value={subtype}
            onChange={(e) => setSubtype(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Listing Type</label>
          <div className="w-full min-h-[44px] px-3 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-700">
            Outright Sale
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">City *</label>
          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          >
            {['Dehradun', 'Rishikesh', 'Mussoorie', 'Haridwar', 'Gurugram', 'Noida', 'Greater Noida', 'Delhi', 'Faridabad', 'Ghaziabad'].map(
              (c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              )
            )}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Locality *</label>
          <input
            type="text"
            required
            value={locality}
            onChange={(e) => setLocality(e.target.value)}
            placeholder="e.g. Rajpur Road / Sector 65"
            className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Public Location Precision</label>
          <select
            value={publicLocationPrecision}
            onChange={(e) => setPublicLocationPrecision(e.target.value as 'approximate' | 'exact')}
            className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          >
            <option value="approximate">Approximate Zone (Recommended for sensitive plots/villas)</option>
            <option value="exact">Exact Public Address</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Price (INR)</label>
          <input
            type="number"
            min={0}
            value={priceAmount}
            onChange={(e) => setPriceAmount(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Area *</label>
            <input
              type="number"
              min={1}
              value={areaValue}
              onChange={(e) => setAreaValue(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Unit</label>
            <select
              value={areaUnit}
              onChange={(e) => setAreaUnit(e.target.value as 'sq.ft' | 'sq.yd' | 'acres')}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="sq.ft">sq.ft</option>
              <option value="sq.yd">sq.yd</option>
              <option value="acres">acres</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Possession Status</label>
          <select
            value={possessionStatus}
            onChange={(e) => setPossessionStatus(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          >
            <option value="Ready to Move">Ready to Move</option>
            <option value="Immediate Possession">Immediate Possession</option>
            <option value="Under Construction">Under Construction</option>
            <option value="New Launch">New Launch</option>
          </select>
        </div>

        {category !== 'Land / Plots' && category !== 'Commercial' && (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">BHK</label>
              <input
                type="number"
                value={bedrooms}
                onChange={(e) => setBedrooms(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Baths</label>
              <input
                type="number"
                value={bathrooms}
                onChange={(e) => setBathrooms(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
              />
            </div>
          </div>
        )}

        {category === 'Land / Plots' && (
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Land Use &amp; Conversion Status *</label>
            <input
              type="text"
              required
              value={landUseStatus}
              onChange={(e) => setLandUseStatus(e.target.value)}
              placeholder="e.g. Residential (Section 143 Converted)"
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">RERA Project / Approval Ref</label>
          <input
            type="text"
            value={reraProjectNo}
            onChange={(e) => setReraProjectNo(e.target.value)}
            placeholder="UKREP... / UPRERA... / HRERA..."
            className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Legal Owner / Representative *</label>
          <input
            type="text"
            required
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Owner Contact (Internal Only) *</label>
          <input
            type="tel"
            required
            value={ownerPhone}
            onChange={(e) => setOwnerPhone(e.target.value)}
            placeholder="+91 98XXX XXXXX"
            className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Authorization Document Ref</label>
          <input
            type="text"
            value={authorityRef}
            onChange={(e) => setAuthorityRef(e.target.value)}
            placeholder="e.g. MANDATE-2026-041"
            className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700 mb-1">Internal Exact Address Line</label>
          <input
            type="text"
            value={addressLine}
            onChange={(e) => setAddressLine(e.target.value)}
            placeholder="Plot/Tower/Road (kept private if Approximate Zone selected)"
            className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Pin Code</label>
          <input
            type="text"
            value={pincode}
            onChange={(e) => setPincode(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
          />
        </div>

        <div className="sm:col-span-2 lg:col-span-3">
          <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Highlight verified features, road width, connectivity, and surroundings without unverified legal claims…"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
      </div>

      {/* Verification Evidence Checklist */}
      <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
          <CheckCircle2 className="w-4 h-4 text-[#0F4C3A]" />
          <span>Mandatory Submission Compliance Checklist</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
          {(
            [
              ['priceConfirmed', 'Price & availability confirmed with owner'],
              ['ownershipOrAuthorityEvidence', 'Ownership / authorization evidence attached'],
              ['photosAuthorized', 'Photos & media authorized for publication'],
              ['reraApplicabilityReviewed', 'RERA / land-use applicability reviewed'],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={checklist[key]}
                onChange={(e) => setChecklist((prev) => ({ ...prev, [key]: e.target.checked }))}
                className="w-4 h-4 accent-[#0F4C3A]"
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
        <label className="flex items-center gap-2 text-xs text-slate-600 pt-1 cursor-pointer">
          <input
            type="checkbox"
            checked={priceOnRequest}
            onChange={(e) => setPriceOnRequest(e.target.checked)}
            className="w-4 h-4 accent-[#0F4C3A]"
          />
          <span>Display as &ldquo;Price on Request&rdquo; on public listing page</span>
        </label>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={submitting}
          className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0F4C3A] hover:bg-[#0B3B2D] disabled:opacity-60 text-white text-sm font-medium cursor-pointer"
        >
          {submitting ? 'Submitting…' : 'Submit for Operations Verification'}
        </button>
        <button
          type="button"
          disabled={submitting}
          onClick={(e) => handleSubmit(e, false)}
          className="min-h-[44px] px-5 py-2.5 rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-50 text-sm font-medium cursor-pointer"
        >
          Save as Draft
        </button>
      </div>
    </form>
  );
}
