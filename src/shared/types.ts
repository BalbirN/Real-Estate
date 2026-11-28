export type RoleCode =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'TEAM_LEAD'
  | 'SALES_EXECUTIVE'
  | 'INVENTORY_OPS'
  | 'CHANNEL_PARTNER';

export type MarketRegion = 'Uttarakhand' | 'Delhi NCR';

export type PropertyCategory =
  | 'Residential'
  | 'Commercial'
  | 'Land / Plots'
  | 'Villa / Lifestyle'
  | 'Hospitality'
  | 'Investment';

export type TransactionType = 'buy';

export type SourceType =
  | 'company_owned'
  | 'direct_owner'
  | 'builder_developer'
  | 'channel_partner'
  | 'co_broker';

export type VerificationStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'changes_requested'
  | 'approved'
  | 'rejected';

export type PublicationStatus =
  | 'unpublished'
  | 'published'
  | 'paused'
  | 'expired'
  | 'closed';

export type AvailabilityStatus =
  | 'available'
  | 'under_offer'
  | 'sold'
  | 'unavailable';

export type LeadStatus =
  | 'new'
  | 'assigned'
  | 'attempting_contact'
  | 'connected'
  | 'qualified'
  | 'nurture'
  | 'disqualified'
  | 'visit_scheduled'
  | 'negotiation'
  | 'won'
  | 'lost';

export interface User {
  id: string;
  fullName: string;
  email: string;
  mobile: string;
  role: RoleCode;
  territory: MarketRegion | 'All';
  teamId?: string;
  partnerId?: string;
  status: 'active' | 'suspended';
  mfaEnabled: boolean;
  lastLoginAt?: string;
}

export interface AuthSessionUser {
  id: string;
  fullName: string;
  email: string;
  role: RoleCode;
  territory: MarketRegion | 'All';
  partnerId?: string;
  impersonatedBy?: {
    id: string;
    fullName: string;
    role: RoleCode;
  };
}

export interface Partner {
  id: string;
  legalName: string;
  displayName: string;
  partnerType: 'Brokerage' | 'Independent Consultant' | 'Channel Agency';
  primaryContact: string;
  email: string;
  mobile: string;
  serviceCities: string[];
  panMasked: string;
  gstin?: string;
  reraRegistrationNo: string;
  reraAuthority: string;
  agreementStatus: 'pending' | 'signed' | 'expired';
  status: 'pending_approval' | 'approved' | 'suspended';
  commissionRatePct: number;
  officeAddress?: string;
  experienceBand?: string;
  focusCategories?: string[];
  website?: string;
  declarationsAcceptedAt?: string;
  createdAt: string;
}

export interface PropertyMedia {
  id: string;
  url: string;
  caption: string;
  isCover: boolean;
}

export interface PropertyDocument {
  id: string;
  documentType:
    | 'Ownership / Authority Proof'
    | 'RERA Registration'
    | 'Land Use / Conversion'
    | 'Project Approval'
    | 'Photo Authorization';
  referenceNo: string;
  issuer: string;
  verificationStatus: 'pending' | 'verified' | 'rejected';
  accessClass: 'internal_restricted' | 'partner_visible';
}

export interface PropertyChecklist {
  priceConfirmed: boolean;
  ownershipOrAuthorityEvidence: boolean;
  photosAuthorized: boolean;
  reraApplicabilityReviewed: boolean;
}

export interface PropertyReview {
  id: string;
  propertyId: string;
  reviewerId: string;
  reviewerName: string;
  decision: 'approved' | 'changes_requested' | 'rejected';
  reason: string;
  reviewedAt: string;
}

export interface Property {
  id: string;
  propertyCode: string;
  slug: string;
  title: string;
  description: string;
  sourceType: SourceType;
  ownerName: string;
  ownerPhone: string;
  partnerId?: string;
  partnerDisplayName?: string;
  commissionTerms: string;
  createdBy: string;
  category: PropertyCategory;
  subtype: string;
  transactionType: TransactionType;
  priceAmount: number;
  priceOnRequest: boolean;
  negotiable: boolean;
  areaValue: number;
  areaUnit: 'sq.ft' | 'sq.yd' | 'acres' | 'bigha';
  bedrooms?: number;
  bathrooms?: number;
  floorNo?: number;
  totalFloors?: number;
  furnishing: 'Unfurnished' | 'Semi-Furnished' | 'Fully Furnished' | 'Not Applicable';
  possessionStatus: 'Ready to Move' | 'Under Construction' | 'New Launch' | 'Immediate Possession';
  landUseStatus?: string;
  hospitalityStatus?: 'Operational' | 'Sale';
  addressLine: string;
  locality: string;
  city: string;
  district: string;
  state: string;
  market: MarketRegion;
  pincode: string;
  latitude: number;
  longitude: number;
  publicLocationPrecision: 'exact' | 'approximate';
  reraProjectNo?: string;
  reraAuthority?: string;
  amenities: string[];
  media: PropertyMedia[];
  virtualTourUrl?: string;
  documents: PropertyDocument[];
  checklist: PropertyChecklist;
  verificationStatus: VerificationStatus;
  publicationStatus: PublicationStatus;
  availabilityStatus: AvailabilityStatus;
  verifiedBy?: string;
  verifiedAt?: string;
  nextVerificationAt: string;
  publishedAt?: string;
  lastReviewNote?: string;
  duplicateFlagOf?: string;
  createdAt: string;
  updatedAt: string;
}

export type PublicProperty = Omit<
  Property,
  'ownerName' | 'ownerPhone' | 'commissionTerms' | 'documents' | 'addressLine' | 'duplicateFlagOf'
> & {
  publicAddressLabel: string;
  sourceLabel: string;
};

export interface ConsentRecord {
  id: string;
  contactId: string;
  purpose: string;
  channels: ('phone' | 'whatsapp' | 'email')[];
  marketingOptIn: boolean;
  consentStatus: 'granted' | 'withdrawn';
  noticeVersion: string;
  source: string;
  capturedAt: string;
  withdrawnAt?: string;
}

export interface Contact {
  id: string;
  fullName: string;
  mobileNormalized: string;
  mobileRaw: string;
  emailNormalized?: string;
  preferredChannel: 'whatsapp' | 'phone' | 'email';
  consentStatus: 'granted' | 'withdrawn';
  doNotContact: boolean;
  createdAt: string;
}

export interface LeadActivity {
  id: string;
  leadId: string;
  actorUserId: string;
  actorName: string;
  activityType:
    | 'enquiry_received'
    | 'assigned'
    | 'status_change'
    | 'call'
    | 'whatsapp'
    | 'note'
    | 'property_shared'
    | 'visit_scheduled'
    | 'visit_outcome'
    | 'offer'
    | 'score_override';
  summary: string;
  occurredAt: string;
  visibilityScope: 'internal' | 'partner_shared';
}

export interface CallLog {
  id: string;
  leadId: string;
  contactId: string;
  userId: string;
  userName: string;
  direction: 'outbound' | 'inbound';
  durationSeconds: number;
  disposition: 'Connected' | 'No Answer' | 'Callback Requested' | 'Busy' | 'Not Interested';
  recordingEnabled: false;
  notes: string;
  occurredAt: string;
}

export interface WhatsAppMessage {
  id: string;
  leadId: string;
  contactId: string;
  direction: 'outbound' | 'inbound';
  templateName?: string;
  body: string;
  status: 'sent' | 'delivered' | 'read' | 'blocked_opt_out';
  sentByName: string;
  sentAt: string;
}

export interface SiteVisit {
  id: string;
  leadId: string;
  propertyId: string;
  propertyTitle: string;
  contactId: string;
  buyerName: string;
  assignedUserId: string;
  assignedUserName: string;
  meetingPoint: string;
  scheduledAt: string;
  status: 'scheduled' | 'confirmed' | 'rescheduled' | 'completed' | 'cancelled' | 'no_show';
  outcome?: string;
  feedback?: string;
  completedAt?: string;
}

export interface OfferRecord {
  id: string;
  leadId: string;
  propertyId: string;
  offeredAmount: number;
  counterAmount?: number;
  status: 'submitted' | 'countered' | 'accepted' | 'declined';
  notes: string;
  createdAt: string;
}

export interface DealRecord {
  id: string;
  leadId: string;
  propertyId: string;
  propertyTitle: string;
  buyerName: string;
  dealValue: number;
  expectedBrokerage: number;
  actualBrokerage: number;
  partnerId?: string;
  partnerSplitAmount?: number;
  bookingDate: string;
  financeStatus: 'pending_invoice' | 'invoiced' | 'partially_received' | 'settled';
  createdAt: string;
}

export interface Lead {
  id: string;
  leadNumber: string;
  contactId: string;
  contactName: string;
  contactMobile: string;
  contactEmail?: string;
  contactDoNotContact: boolean;
  source:
    | 'website_enquiry'
    | 'website_callback'
    | 'website_visit'
    | 'whatsapp'
    | 'meta_ads'
    | 'google_ads'
    | 'property_portal'
    | 'referral'
    | 'partner_submission'
    | 'manual';
  utmSource?: string;
  utmCampaign?: string;
  landingUrl?: string;
  propertyId?: string;
  propertyTitle?: string;
  sharedWithPartnerId?: string;
  assignedUserId: string;
  assignedUserName: string;
  market: MarketRegion;
  transactionType: TransactionType;
  category: PropertyCategory;
  preferredLocations: string[];
  budgetMin?: number;
  budgetMax?: number;
  purpose: 'End Use' | 'Investment' | 'Holiday Home' | 'Commercial Operations' | 'Undisclosed';
  timeline: 'Immediate (0-30 days)' | '1-3 Months' | '3-6 Months' | '6+ Months';
  fundingReadiness?: 'Self-Funded' | 'Loan Pre-Approved' | 'Loan Needed' | 'Undisclosed';
  decisionMakerStatus?: 'Primary Decision Maker' | 'Joint Family Decision' | 'Corporate Committee' | 'Influencer';
  preferredChannel: 'whatsapp' | 'phone' | 'email';
  score: number;
  scoreOverrideNote?: string;
  status: LeadStatus;
  disposition: string;
  nextAction: string;
  nextFollowupAt: string;
  slaDueAt: string;
  firstResponseAt?: string;
  lostReason?: string;
  competitorAlternative?: string;
  possibleDuplicateOf?: string;
  consentNoticeVersion: string;
  consentChannels: ('phone' | 'whatsapp' | 'email')[];
  createdAt: string;
  updatedAt: string;
}

export interface Campaign {
  id: string;
  name: string;
  platform: 'Meta Ads' | 'Google Search Ads' | 'Property Portals' | 'Creative / Retargeting';
  market: MarketRegion | 'Both';
  monthlyBudget: number;
  spentToDate: number;
  trackingCode: string;
  status: 'active' | 'paused';
}

export interface AuditLog {
  id: string;
  actorUserId: string;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  occurredAt: string;
}

export interface ReportsSummary {
  kpis: {
    totalLeads: number;
    newLeads: number;
    qualifiedLeads: number;
    qualifiedRatePct: number;
    overdueFollowups: number;
    slaMetPct: number;
    visitsScheduled: number;
    visitsCompleted: number;
    publishedListings: number;
    pendingVerification: number;
    staleListings: number;
    wonDeals: number;
    totalDealValue: number | null;
    expectedBrokerage: number | null;
    actualBrokerage: number | null;
  };
  funnel: { stage: string; label: string; count: number }[];
  sources: { source: string; leads: number; qualified: number; visits: number }[];
  agents: {
    userId: string;
    name: string;
    territory: string;
    assignedLeads: number;
    qualifiedLeads: number;
    overdueTasks: number;
    visitsCompleted: number;
  }[];
  campaigns: (Campaign & { leadsCount: number; qualifiedCount: number })[];
  monthlyMarketingCeiling: number;
}

export interface NewsletterSubscription {
  id: string;
  email: string;
  regionInterest: 'All' | MarketRegion;
  noticeVersion: string;
  subscribedAt: string;
}

