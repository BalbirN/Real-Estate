import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  maskEmail,
  maskPhone,
  normalizeIndianMobile,
  sanitizeCsvCell,
  sourceTypeToPublicLabel,
} from './src/shared/formatters.ts';
import type {
  AuthSessionUser,
  Lead,
  LeadStatus,
  MarketRegion,
  Property,
  PropertyCategory,
  PublicProperty,
  ReportsSummary,
  RoleCode,
  TransactionType,
} from './src/shared/types.ts';
import { getStore, saveStore } from './server/store.ts';

dotenv.config();

const PORT = 3000;
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const IMG_VILLA = '/src/assets/images/hero_dehradun_villa_1795760707404.jpg';
const IMG_NCR_RES = '/src/assets/images/ncr_luxury_residences_1795760706746.jpg';
const IMG_PLOTS = '/src/assets/images/rishikesh_land_plots_1795760710298.jpg';
const IMG_COMMERCIAL = '/src/assets/images/ncr_commercial_hub_1795760709019.jpg';
const IMG_RESORT = '/src/assets/images/mussoorie_boutique_resort_1795760709835.jpg';

function daysFromNow(days: number): string {
  return new Date(Date.now() + days * 86400000).toISOString();
}

interface AuthedRequest extends Request {
  requestId: string;
  authUser?: AuthSessionUser;
}

function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

function hashPasscode(passcode: string, salt: string): string {
  return crypto.scryptSync(passcode, salt, 64).toString('hex');
}

function timingSafeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signSessionToken(payload: AuthSessionUser): string {
  const exp = Date.now() + 1000 * 60 * 60 * 12; // 12h session
  const body = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifySessionToken(token: string): AuthSessionUser | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  if (!timingSafeCompare(sig, expectedSig)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as AuthSessionUser & {
      exp: number;
    };
    if (!decoded.exp || decoded.exp < Date.now()) return null;
    const { exp: _exp, ...user } = decoded;
    return user;
  } catch {
    return null;
  }
}

function toPublicProperty(p: Property): PublicProperty {
  const {
    ownerName: _o,
    ownerPhone: _op,
    commissionTerms: _c,
    documents: _d,
    addressLine,
    duplicateFlagOf: _dup,
    ...rest
  } = p;

  const isApprox = p.publicLocationPrecision === 'approximate';
  const fuzzedLat = isApprox ? Math.round(p.latitude * 100) / 100 : p.latitude;
  const fuzzedLng = isApprox ? Math.round(p.longitude * 100) / 100 : p.longitude;

  return {
    ...rest,
    latitude: fuzzedLat,
    longitude: fuzzedLng,
    publicAddressLabel: isApprox
      ? `${p.locality}, ${p.city}, ${p.state} (Approximate zone — exact address shared on verified enquiry)`
      : `${addressLine}, ${p.city}, ${p.state} ${p.pincode}`,
    sourceLabel: sourceTypeToPublicLabel(p.sourceType, p.partnerDisplayName),
  };
}

function addAudit(
  actor: { id: string; fullName: string; role: string },
  action: string,
  entityType: string,
  entityId: string,
  summary: string
) {
  const store = getStore();
  store.auditLogs.unshift({
    id: makeId('aud'),
    actorUserId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action,
    entityType,
    entityId,
    summary,
    occurredAt: new Date().toISOString(),
  });
  if (store.auditLogs.length > 500) {
    store.auditLogs.length = 500;
  }
}

// Simple sliding-window rate limiter for public write routes
const rateBuckets = new Map<string, number[]>();
function rateLimitPublic(maxPerMinute: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const recent = (rateBuckets.get(key) || []).filter((ts) => now - ts < 60000);
    if (recent.length >= maxPerMinute) {
      return sendError(res, (req as AuthedRequest).requestId, 429, 'RATE_LIMITED', 'Too many requests. Please wait a minute and try again.');
    }
    recent.push(now);
    rateBuckets.set(key, recent);
    next();
  };
}

function sendOk(res: Response, requestId: string, data: unknown, status = 200) {
  return res.status(status).json({
    data,
    meta: { requestId, nextCursor: null },
  });
}

function sendError(
  res: Response,
  requestId: string,
  status: number,
  code: string,
  message: string,
  fields?: { name: string; reason: string }[]
) {
  return res.status(status).json({
    error: { code, message, fields, requestId },
  });
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  const areq = req as AuthedRequest;
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return sendError(res, areq.requestId, 401, 'UNAUTHORIZED', 'Authentication required.');
  }
  const token = header.slice(7).trim();
  const user = verifySessionToken(token);
  if (!user) {
    return sendError(res, areq.requestId, 401, 'INVALID_SESSION', 'Session expired or invalid. Please sign in again.');
  }
  // Verify user/partner is not suspended
  const store = getStore();
  const dbUser = store.users.find((u) => u.id === user.id);
  if (!dbUser || dbUser.status === 'suspended') {
    return sendError(res, areq.requestId, 403, 'ACCOUNT_SUSPENDED', 'This account has been suspended.');
  }
  if (dbUser.partnerId) {
    const partner = store.partners.find((p) => p.id === dbUser.partnerId);
    if (partner && partner.status === 'suspended') {
      return sendError(res, areq.requestId, 403, 'PARTNER_SUSPENDED', 'Partner account is suspended pending admin review.');
    }
  }
  areq.authUser = user;
  next();
}

function requireRoles(...roles: RoleCode[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const areq = req as AuthedRequest;
    if (!areq.authUser || !roles.includes(areq.authUser.role)) {
      return sendError(
        res,
        areq.requestId,
        403,
        'FORBIDDEN',
        'Your role does not have permission to perform this action.'
      );
    }
    next();
  };
}

function verifyWorkspacePasscode(passcode: string): boolean {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass && envPass.length > 0) {
    return timingSafeCompare(passcode, envPass);
  }
  const store = getStore();
  if (!store.workspacePasscodeHash || !store.workspacePasscodeSalt) {
    return false;
  }
  const computed = hashPasscode(passcode, store.workspacePasscodeSalt);
  return timingSafeCompare(computed, store.workspacePasscodeHash);
}

function isWorkspaceConfigured(): boolean {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass && envPass.length > 0) return true;
  const store = getStore();
  return Boolean(store.workspacePasscodeHash && store.workspacePasscodeSalt);
}

function routeLeadOwner(market: MarketRegion): { userId: string; userName: string } {
  const store = getStore();
  const candidates = store.users.filter(
    (u) => u.status === 'active' && u.role === 'SALES_EXECUTIVE' && (u.territory === market || u.territory === 'All')
  );
  if (candidates.length === 0) {
    const fallback = store.users.find((u) => u.role === 'TEAM_LEAD') || store.users[0];
    return { userId: fallback.id, userName: fallback.fullName };
  }
  // Round-robin / lowest active workload
  let best = candidates[0];
  let bestLoad = Infinity;
  for (const c of candidates) {
    const activeCount = store.leads.filter(
      (l) => l.assignedUserId === c.id && !['won', 'lost', 'disqualified'].includes(l.status)
    ).length;
    if (activeCount < bestLoad) {
      bestLoad = activeCount;
      best = c;
    }
  }
  return { userId: best.id, userName: best.fullName };
}

function computeAdvisoryScore(lead: {
  timeline: string;
  fundingReadiness?: string;
  budgetMax?: number;
  purpose: string;
}): number {
  let score = 45;
  if (lead.timeline === 'Immediate (0-30 days)') score += 25;
  else if (lead.timeline === '1-3 Months') score += 18;
  else if (lead.timeline === '3-6 Months') score += 10;
  if (lead.fundingReadiness === 'Self-Funded' || lead.fundingReadiness === 'Loan Pre-Approved') score += 15;
  else if (lead.fundingReadiness === 'Loan Needed') score += 8;
  if (lead.budgetMax && lead.budgetMax >= 10000000) score += 10;
  if (lead.purpose !== 'Undisclosed') score += 5;
  return Math.min(98, Math.max(15, score));
}

function slugify(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) +
    '-' +
    crypto.randomBytes(2).toString('hex')
  );
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Attach request ID & basic security headers
  app.use((req, res, next) => {
    const areq = req as AuthedRequest;
    const reqId = (req.headers['x-request-id'] as string) || makeId('req');
    areq.requestId = reqId;
    res.setHeader('X-Request-Id', reqId);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  const api = express.Router();

  // ======================== AUTH & BOOTSTRAP ========================
  api.get('/auth/status', (req, res) => {
    const store = getStore();
    const accounts = store.users.map((u) => ({
      email: u.email,
      fullName: u.fullName,
      role: u.role,
      territory: u.territory,
      partnerName: u.partnerId ? store.partners.find((p) => p.id === u.partnerId)?.displayName : undefined,
    }));
    sendOk(res, (req as AuthedRequest).requestId, {
      configured: isWorkspaceConfigured(),
      envOverride: Boolean(process.env.ADMIN_PASSCODE?.trim()),
      accounts,
    });
  });

  api.post('/auth/bootstrap', rateLimitPublic(10), (req, res) => {
    const areq = req as AuthedRequest;
    if (isWorkspaceConfigured()) {
      return sendError(
        res,
        areq.requestId,
        409,
        'ALREADY_CONFIGURED',
        'Workspace passcode is already configured. Please sign in.'
      );
    }
    const { passcode, email } = req.body || {};
    if (typeof passcode !== 'string' || passcode.trim().length < 6) {
      return sendError(res, areq.requestId, 400, 'VALIDATION_ERROR', 'Passcode must be at least 6 characters.', [
        { name: 'passcode', reason: 'Minimum 6 characters required' },
      ]);
    }
    const store = getStore();
    const salt = crypto.randomBytes(16).toString('hex');
    store.workspacePasscodeSalt = salt;
    store.workspacePasscodeHash = hashPasscode(passcode.trim(), salt);

    const targetEmail = typeof email === 'string' && email.trim() ? email.trim().toLowerCase() : 'balbir@aarohestates.in';
    const user = store.users.find((u) => u.email.toLowerCase() === targetEmail) || store.users[0];
    user.lastLoginAt = new Date().toISOString();

    const sessionUser: AuthSessionUser = {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      territory: user.territory,
      partnerId: user.partnerId,
    };

    addAudit(
      { id: user.id, fullName: user.fullName, role: user.role },
      'WORKSPACE_AUTH_INITIALIZED',
      'auth',
      user.id,
      'Initialized server-side scrypt workspace passcode and signed in.'
    );
    saveStore(store);

    return sendOk(res, areq.requestId, {
      token: signSessionToken(sessionUser),
      user: sessionUser,
    });
  });

  api.post('/auth/login', rateLimitPublic(20), (req, res) => {
    const areq = req as AuthedRequest;
    if (!isWorkspaceConfigured()) {
      return sendError(
        res,
        areq.requestId,
        412,
        'SETUP_REQUIRED',
        'Workspace passcode has not been initialized yet.'
      );
    }
    const { email, passcode } = req.body || {};
    if (typeof email !== 'string' || typeof passcode !== 'string') {
      return sendError(res, areq.requestId, 400, 'VALIDATION_ERROR', 'Email and passcode are required.');
    }
    const store = getStore();
    const user = store.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user || !verifyWorkspacePasscode(passcode.trim())) {
      return sendError(res, areq.requestId, 401, 'INVALID_CREDENTIALS', 'Invalid email or workspace passcode.');
    }
    if (user.status === 'suspended') {
      return sendError(res, areq.requestId, 403, 'ACCOUNT_SUSPENDED', 'Account is suspended.');
    }
    if (user.partnerId) {
      const partner = store.partners.find((p) => p.id === user.partnerId);
      if (partner && partner.status === 'suspended') {
        return sendError(res, areq.requestId, 403, 'PARTNER_SUSPENDED', 'Channel partner account is suspended.');
      }
    }

    user.lastLoginAt = new Date().toISOString();
    const sessionUser: AuthSessionUser = {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      territory: user.territory,
      partnerId: user.partnerId,
    };

    addAudit(
      { id: user.id, fullName: user.fullName, role: user.role },
      'USER_LOGIN',
      'auth',
      user.id,
      `Signed in as ${user.role} (${user.email}).`
    );
    saveStore(store);

    return sendOk(res, areq.requestId, {
      token: signSessionToken(sessionUser),
      user: sessionUser,
    });
  });

  api.get('/auth/me', requireAuth, (req, res) => {
    const areq = req as AuthedRequest;
    sendOk(res, areq.requestId, { user: areq.authUser });
  });

  // Audited support-mode role preview (PRD Section 7.8 — Admin only, never silent!)
  api.post('/auth/support-impersonate', requireAuth, (req, res) => {
    const areq = req as AuthedRequest;
    const current = areq.authUser!;
    const realActor = current.impersonatedBy || {
      id: current.id,
      fullName: current.fullName,
      role: current.role,
    };
    if (realActor.role !== 'SUPER_ADMIN' && realActor.role !== 'ADMIN') {
      return sendError(
        res,
        areq.requestId,
        403,
        'FORBIDDEN',
        'Only Super Admin or Admin can enter audited support view.'
      );
    }

    const { targetEmail, exit } = req.body || {};
    const store = getStore();

    if (exit) {
      const orig = store.users.find((u) => u.id === realActor.id);
      if (!orig) return sendError(res, areq.requestId, 404, 'NOT_FOUND', 'Original admin account not found.');
      const restored: AuthSessionUser = {
        id: orig.id,
        fullName: orig.fullName,
        email: orig.email,
        role: orig.role,
        territory: orig.territory,
        partnerId: orig.partnerId,
      };
      addAudit(
        realActor,
        'SUPPORT_IMPERSONATION_ENDED',
        'auth',
        orig.id,
        `Exited audited support mode and returned to ${orig.role}.`
      );
      saveStore(store);
      return sendOk(res, areq.requestId, { token: signSessionToken(restored), user: restored });
    }

    const target = store.users.find((u) => u.email.toLowerCase() === String(targetEmail || '').toLowerCase());
    if (!target) {
      return sendError(res, areq.requestId, 404, 'NOT_FOUND', 'Target account not found.');
    }

    const impersonated: AuthSessionUser = {
      id: target.id,
      fullName: target.fullName,
      email: target.email,
      role: target.role,
      territory: target.territory,
      partnerId: target.partnerId,
      impersonatedBy: target.id === realActor.id ? undefined : realActor,
    };

    addAudit(
      realActor,
      'SUPPORT_IMPERSONATION_STARTED',
      'auth',
      target.id,
      `Entered audited support view as ${target.fullName} (${target.role}).`
    );
    saveStore(store);

    return sendOk(res, areq.requestId, {
      token: signSessionToken(impersonated),
      user: impersonated,
    });
  });

  // ======================== PUBLIC PROPERTIES ========================
  api.get('/public/properties', (req, res) => {
    const areq = req as AuthedRequest;
    const store = getStore();
    const {
      market,
      city,
      category,
      transactionType,
      bhk,
      minPrice,
      maxPrice,
      possession,
      q,
      sort,
    } = req.query;

    let list = store.properties.filter(
      (p) => p.verificationStatus === 'approved' && p.publicationStatus === 'published'
    );

    if (market && market !== 'all') {
      list = list.filter((p) => p.market.toLowerCase() === String(market).toLowerCase());
    }
    if (city && city !== 'all') {
      list = list.filter((p) => p.city.toLowerCase() === String(city).toLowerCase());
    }
    if (category && category !== 'all') {
      list = list.filter((p) => p.category.toLowerCase() === String(category).toLowerCase());
    }
    if (transactionType && transactionType !== 'all') {
      list = list.filter((p) => p.transactionType === String(transactionType).toLowerCase());
    }
    if (bhk && bhk !== 'all') {
      const bhkNum = Number(bhk);
      if (!Number.isNaN(bhkNum)) {
        list = list.filter((p) => (bhkNum >= 4 ? (p.bedrooms || 0) >= 4 : p.bedrooms === bhkNum));
      }
    }
    if (minPrice) {
      const min = Number(minPrice);
      if (!Number.isNaN(min)) list = list.filter((p) => p.priceOnRequest || p.priceAmount >= min);
    }
    if (maxPrice) {
      const max = Number(maxPrice);
      if (!Number.isNaN(max)) list = list.filter((p) => p.priceOnRequest || p.priceAmount <= max);
    }
    if (possession && possession !== 'all') {
      list = list.filter((p) => p.possessionStatus.toLowerCase() === String(possession).toLowerCase());
    }
    if (q && String(q).trim()) {
      const needle = String(q).trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(needle) ||
          p.locality.toLowerCase().includes(needle) ||
          p.city.toLowerCase().includes(needle) ||
          p.subtype.toLowerCase().includes(needle) ||
          p.propertyCode.toLowerCase().includes(needle)
      );
    }

    if (sort === 'price_asc') {
      list.sort((a, b) => a.priceAmount - b.priceAmount);
    } else if (sort === 'price_desc') {
      list.sort((a, b) => b.priceAmount - a.priceAmount);
    } else {
      list.sort((a, b) => new Date(b.publishedAt || b.createdAt).getTime() - new Date(a.publishedAt || a.createdAt).getTime());
    }

    sendOk(res, areq.requestId, list.map(toPublicProperty));
  });

  api.get('/public/properties/:slug', (req, res) => {
    const areq = req as unknown as AuthedRequest;
    const store = getStore();
    const prop = store.properties.find(
      (p) => p.slug === req.params.slug && p.verificationStatus === 'approved' && p.publicationStatus === 'published'
    );
    if (!prop) {
      return sendError(res, areq.requestId, 404, 'NOT_FOUND', 'Listing not found or no longer published.');
    }
    sendOk(res, areq.requestId, toPublicProperty(prop));
  });

  // ======================== PUBLIC ENQUIRIES (DPDP + AUTO-ROUTING + DUPLICATE DETECTION) ========================
  api.post('/public/enquiries', rateLimitPublic(15), (req, res) => {
    const areq = req as AuthedRequest;
    const {
      propertyId,
      enquiryType = 'website_enquiry',
      name,
      mobile,
      email,
      message,
      preferredChannel = 'whatsapp',
      preferredVisitDate,
      consent,
      attribution,
    } = req.body || {};

    const fields: { name: string; reason: string }[] = [];
    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      fields.push({ name: 'name', reason: 'Full name is required' });
    }
    const phoneCheck = normalizeIndianMobile(String(mobile || ''));
    if (!phoneCheck.valid) {
      fields.push({ name: 'mobile', reason: 'Enter a valid 10-digit Indian mobile number' });
    }
    if (!consent || consent.accepted !== true) {
      fields.push({ name: 'consent', reason: 'Explicit enquiry response consent is required under DPDP privacy notice' });
    }
    if (fields.length > 0) {
      return sendError(res, areq.requestId, 400, 'VALIDATION_ERROR', 'Please check the required fields.', fields);
    }

    const store = getStore();
    let prop: Property | undefined;
    if (propertyId) {
      prop = store.properties.find((p) => p.id === propertyId);
      if (!prop || prop.publicationStatus !== 'published') {
        return sendError(res, areq.requestId, 400, 'LISTING_UNAVAILABLE', 'This property is not currently published.');
      }
      if (prop.availabilityStatus !== 'available') {
        return sendError(
          res,
          areq.requestId,
          400,
          'LISTING_NOT_AVAILABLE',
          `This property is currently marked "${prop.availabilityStatus.replace('_', ' ')}" and is not accepting new active enquiries.`
        );
      }
    }

    // Separate Contact from Lead & check duplicates without auto-merging distinct people!
    const normalizedEmail = typeof email === 'string' && email.trim() ? email.trim().toLowerCase() : undefined;
    const existingPhoneLeads = store.leads.filter((l) => l.contactMobile === phoneCheck.normalized);
    const samePersonContact = store.contacts.find(
      (c) =>
        c.mobileNormalized === phoneCheck.normalized &&
        c.fullName.toLowerCase() === String(name).trim().toLowerCase()
    );

    const contactId = samePersonContact ? samePersonContact.id : makeId('cnt');
    if (!samePersonContact) {
      store.contacts.push({
        id: contactId,
        fullName: String(name).trim(),
        mobileNormalized: phoneCheck.normalized,
        mobileRaw: String(mobile).trim(),
        emailNormalized: normalizedEmail,
        preferredChannel: ['whatsapp', 'phone', 'email'].includes(preferredChannel) ? preferredChannel : 'whatsapp',
        consentStatus: 'granted',
        doNotContact: false,
        createdAt: new Date().toISOString(),
      });
    }

    const consentChannels: ('phone' | 'whatsapp' | 'email')[] = Array.isArray(consent.channels)
      ? consent.channels.filter((c: string) => ['phone', 'whatsapp', 'email'].includes(c))
      : ['phone', 'whatsapp'];

    store.consents.push({
      id: makeId('cns'),
      contactId,
      purpose: String(consent.purpose || 'respond_to_property_enquiry'),
      channels: consentChannels,
      marketingOptIn: Boolean(consent.marketingOptIn),
      consentStatus: 'granted',
      noticeVersion: String(consent.noticeVersion || 'privacy-2026-01'),
      source: String(enquiryType),
      capturedAt: new Date().toISOString(),
    });

    const market: MarketRegion = prop ? prop.market : attribution?.market === 'Delhi NCR' ? 'Delhi NCR' : 'Uttarakhand';
    const routed = routeLeadOwner(market);
    const leadNumber = `LD-2026-${String(store.leadSeq++).padStart(4, '0')}`;
    const nowIso = new Date().toISOString();
    const slaDueAt = new Date(Date.now() + 10 * 60000).toISOString(); // 10-minute SLA
    const possibleDuplicateOf = existingPhoneLeads.length > 0 ? existingPhoneLeads[0].leadNumber : undefined;

    const validSource: Lead['source'] =
      enquiryType === 'website_callback' || enquiryType === 'website_visit' ? enquiryType : 'website_enquiry';

    const newLead: Lead = {
      id: makeId('lead'),
      leadNumber,
      contactId,
      contactName: String(name).trim(),
      contactMobile: phoneCheck.normalized,
      contactEmail: normalizedEmail,
      contactDoNotContact: false,
      source: validSource,
      utmSource: attribution?.utmSource || 'direct_website',
      utmCampaign: attribution?.utmCampaign,
      landingUrl: attribution?.landingUrl,
      propertyId: prop?.id,
      propertyTitle: prop?.title,
      sharedWithPartnerId: prop?.partnerId, // Policy: share permitted enquiry notice for partner's own listing
      assignedUserId: routed.userId,
      assignedUserName: routed.userName,
      market,
      transactionType: prop?.transactionType || 'buy',
      category: prop?.category || 'Residential',
      preferredLocations: prop ? [prop.locality, prop.city] : [market],
      budgetMin: prop?.priceAmount ? Math.round(prop.priceAmount * 0.85) : undefined,
      budgetMax: prop?.priceAmount || undefined,
      purpose: 'Undisclosed',
      timeline: enquiryType === 'website_visit' ? 'Immediate (0-30 days)' : '1-3 Months',
      fundingReadiness: 'Undisclosed',
      decisionMakerStatus: 'Primary Decision Maker',
      preferredChannel: ['whatsapp', 'phone', 'email'].includes(preferredChannel) ? preferredChannel : 'whatsapp',
      score: computeAdvisoryScore({
        timeline: enquiryType === 'website_visit' ? 'Immediate (0-30 days)' : '1-3 Months',
        budgetMax: prop?.priceAmount,
        purpose: 'Undisclosed',
      }),
      status: 'assigned',
      disposition: possibleDuplicateOf
        ? `New ${enquiryType.replace('website_', '')} — flagged possible duplicate of ${possibleDuplicateOf}`
        : `New ${enquiryType.replace('website_', '')} received from public website`,
      nextAction:
        enquiryType === 'website_visit' && preferredVisitDate
          ? `Confirm requested site visit (${preferredVisitDate}) within 10-minute SLA`
          : 'Attempt first contact within 10-minute SLA',
      nextFollowupAt: slaDueAt,
      slaDueAt,
      possibleDuplicateOf,
      consentNoticeVersion: String(consent.noticeVersion || 'privacy-2026-01'),
      consentChannels,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    store.leads.unshift(newLead);

    store.leadActivities.unshift({
      id: makeId('act'),
      leadId: newLead.id,
      actorUserId: 'system',
      actorName: 'Lead Capture & Routing Engine',
      activityType: 'enquiry_received',
      summary: `${newLead.contactName} submitted ${validSource.replace('_', ' ')}${prop ? ` for ${prop.propertyCode}` : ''}. Consent (${newLead.consentNoticeVersion}) recorded. Auto-routed to ${routed.userName}.${message ? ` Note: "${String(message).slice(0, 180)}"` : ''}`,
      occurredAt: nowIso,
      visibilityScope: prop?.partnerId ? 'partner_shared' : 'internal',
    });

    if (enquiryType === 'website_visit' && prop && preferredVisitDate) {
      store.siteVisits.unshift({
        id: makeId('vis'),
        leadId: newLead.id,
        propertyId: prop.id,
        propertyTitle: prop.title,
        contactId,
        buyerName: newLead.contactName,
        assignedUserId: routed.userId,
        assignedUserName: routed.userName,
        meetingPoint: `${prop.locality}, ${prop.city}`,
        scheduledAt: new Date(preferredVisitDate).toISOString(),
        status: 'scheduled',
      });
    }

    addAudit(
      { id: 'public_visitor', fullName: newLead.contactName, role: 'PUBLIC' },
      'PUBLIC_LEAD_CREATED',
      'lead',
      newLead.id,
      `Created ${leadNumber} via ${validSource}; routed to ${routed.userName} (${market}).`
    );

    saveStore(store);

    return sendOk(
      res,
      areq.requestId,
      {
        leadNumber,
        assignedAdvisor: routed.userName,
        consentNoticeVersion: newLead.consentNoticeVersion,
        slaMinutes: 10,
      },
      201
    );
  });

  // ======================== PUBLIC LAUNCH BRIEFING NEWSLETTER ========================
  api.post('/public/newsletter', rateLimitPublic(20), (req, res) => {
    const areq = req as AuthedRequest;
    const { email, regionInterest = 'All', noticeVersion = 'privacy-2026-01' } = req.body || {};

    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const emailValid =
      normalizedEmail.length > 4 &&
      normalizedEmail.length <= 254 &&
      /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizedEmail);

    if (!emailValid) {
      return sendError(res, areq.requestId, 400, 'VALIDATION_ERROR', 'Please enter a valid email address.', [
        { name: 'email', reason: 'Enter a valid email address' },
      ]);
    }

    const validRegion: 'All' | MarketRegion =
      regionInterest === 'Uttarakhand' || regionInterest === 'Delhi NCR' ? regionInterest : 'All';

    const store = getStore();
    if (!Array.isArray(store.newsletterSubscriptions)) {
      store.newsletterSubscriptions = [];
    }

    const existing = store.newsletterSubscriptions.find((s) => s.email === normalizedEmail);
    const nowIso = new Date().toISOString();

    if (existing) {
      existing.regionInterest = validRegion;
      saveStore(store);
      return sendOk(res, areq.requestId, {
        email: existing.email,
        regionInterest: existing.regionInterest,
        alreadySubscribed: true,
        noticeVersion: existing.noticeVersion,
      });
    }

    const subscriptionId = makeId('nws');
    store.newsletterSubscriptions.unshift({
      id: subscriptionId,
      email: normalizedEmail,
      regionInterest: validRegion,
      noticeVersion: String(noticeVersion || 'privacy-2026-01'),
      subscribedAt: nowIso,
    });

    store.consents.push({
      id: makeId('cns'),
      contactId: subscriptionId,
      purpose: 'new_project_launch_briefings',
      channels: ['email'],
      marketingOptIn: true,
      consentStatus: 'granted',
      noticeVersion: String(noticeVersion || 'privacy-2026-01'),
      source: 'footer_newsletter',
      capturedAt: nowIso,
    });

    addAudit(
      { id: 'public_subscriber', fullName: normalizedEmail, role: 'PUBLIC' },
      'PUBLIC_NEWSLETTER_SUBSCRIBED',
      'newsletter',
      subscriptionId,
      `Subscribed ${normalizedEmail} to private launch briefings (${validRegion}).`
    );

    saveStore(store);

    return sendOk(
      res,
      areq.requestId,
      {
        email: normalizedEmail,
        regionInterest: validRegion,
        alreadySubscribed: false,
        noticeVersion: String(noticeVersion || 'privacy-2026-01'),
      },
      201
    );
  });

  // ======================== PUBLIC PARTNER APPLICATION ========================
  api.post('/partners/applications', rateLimitPublic(10), (req, res) => {
    const areq = req as AuthedRequest;
    const {
      legalName,
      displayName,
      partnerType,
      primaryContact,
      email,
      mobile,
      serviceCities,
      pan,
      gstin,
      reraRegistrationNo,
      reraAuthority,
      officeAddress,
      experienceBand,
      focusCategories,
      website,
      declarationsAccepted,
    } = req.body || {};

    const phoneCheck = normalizeIndianMobile(String(mobile || ''));
    const cleanEmail = String(email || '').trim().toLowerCase();
    const panStr = String(pan || '').trim().toUpperCase();
    const validCities = Array.isArray(serviceCities)
      ? serviceCities.map((c) => String(c).trim()).filter(Boolean)
      : [];

    if (!legalName || !primaryContact || !cleanEmail || !cleanEmail.includes('@') || !phoneCheck.valid || !reraRegistrationNo) {
      return sendError(
        res,
        areq.requestId,
        400,
        'VALIDATION_ERROR',
        'Legal business name, primary contact, valid email, valid Indian mobile, and RERA registration number are required.'
      );
    }

    if (panStr.length < 10) {
      return sendError(
        res,
        areq.requestId,
        400,
        'VALIDATION_ERROR',
        'A valid 10-character PAN is required to complete channel partner registration.'
      );
    }

    if (validCities.length === 0) {
      return sendError(
        res,
        areq.requestId,
        400,
        'VALIDATION_ERROR',
        'Select at least one service city across Uttarakhand or Delhi NCR.'
      );
    }

    if (declarationsAccepted !== true) {
      return sendError(
        res,
        areq.requestId,
        400,
        'VALIDATION_ERROR',
        'You must confirm all mandatory RERA, verification, and DPDP compliance declarations before registering.'
      );
    }

    const store = getStore();
    const panMasked = `${panStr.slice(0, 5)}••••${panStr.slice(-1)}`;
    const nowIso = new Date().toISOString();

    const newPartner = {
      id: makeId('prt'),
      legalName: String(legalName).trim(),
      displayName: String(displayName || legalName).trim(),
      partnerType: (['Brokerage', 'Independent Consultant', 'Channel Agency'].includes(partnerType)
        ? partnerType
        : 'Brokerage') as 'Brokerage' | 'Independent Consultant' | 'Channel Agency',
      primaryContact: String(primaryContact).trim(),
      email: cleanEmail,
      mobile: phoneCheck.normalized,
      serviceCities: validCities,
      panMasked,
      gstin: gstin ? String(gstin).trim().toUpperCase() : undefined,
      reraRegistrationNo: String(reraRegistrationNo).trim(),
      reraAuthority: String(reraAuthority || 'Uttarakhand RERA (UKRERA)').trim(),
      officeAddress: officeAddress ? String(officeAddress).trim() : undefined,
      experienceBand: experienceBand ? String(experienceBand).trim() : undefined,
      focusCategories: Array.isArray(focusCategories)
        ? focusCategories.map((c) => String(c).trim()).filter(Boolean)
        : undefined,
      website: website ? String(website).trim() : undefined,
      declarationsAcceptedAt: nowIso,
      agreementStatus: 'pending' as const,
      status: 'pending_approval' as const,
      commissionRatePct: 2.0,
      createdAt: nowIso,
    };

    store.partners.unshift(newPartner);
    addAudit(
      { id: 'public_partner_applicant', fullName: newPartner.primaryContact, role: 'APPLICANT' },
      'PARTNER_APPLICATION_SUBMITTED',
      'partner',
      newPartner.id,
      `Submitted channel partner registration form for ${newPartner.legalName} (${newPartner.reraRegistrationNo}).`
    );
    saveStore(store);

    return sendOk(res, areq.requestId, { id: newPartner.id, status: newPartner.status }, 201);
  });

  // ======================== INVENTORY & VERIFICATION (INTERNAL + SCOPED PARTNER) ========================
  api.get('/properties', requireAuth, (req, res) => {
    const areq = req as AuthedRequest;
    const user = areq.authUser!;
    const store = getStore();

    if (user.role === 'CHANNEL_PARTNER') {
      // Strictly scoped to partner's own submissions (IDOR protection)
      const own = store.properties.filter((p) => p.partnerId === user.partnerId);
      return sendOk(res, areq.requestId, own);
    }

    // Internal roles: redact commissionTerms for Inventory Ops and Sales
    const canSeeCommission = user.role === 'SUPER_ADMIN' || user.role === 'ADMIN';
    const result = store.properties.map((p) => ({
      ...p,
      commissionTerms: canSeeCommission ? p.commissionTerms : 'Restricted to Admin / Finance',
    }));
    sendOk(res, areq.requestId, result);
  });

  api.post(
    '/properties',
    requireAuth,
    requireRoles('SUPER_ADMIN', 'ADMIN', 'INVENTORY_OPS', 'CHANNEL_PARTNER'),
    (req, res) => {
      const areq = req as AuthedRequest;
      const user = areq.authUser!;
      const store = getStore();
      const body = req.body || {};

      if (!body.title || !body.city || !body.locality || !body.category) {
        return sendError(
          res,
          areq.requestId,
          400,
          'VALIDATION_ERROR',
          'Title, category, locality, and city are required.'
        );
      }

      const market: MarketRegion = ['Dehradun', 'Rishikesh', 'Haridwar', 'Mussoorie'].includes(String(body.city))
        ? 'Uttarakhand'
        : 'Delhi NCR';
      const state =
        market === 'Uttarakhand'
          ? 'Uttarakhand'
          : ['Gurugram', 'Faridabad'].includes(String(body.city))
            ? 'Haryana'
            : ['Noida', 'Greater Noida', 'Ghaziabad'].includes(String(body.city))
              ? 'Uttar Pradesh'
              : 'Delhi';

      const partner = user.partnerId ? store.partners.find((p) => p.id === user.partnerId) : undefined;
      const propertyCode = `AE-${market === 'Uttarakhand' ? 'UK' : 'NCR'}-${store.propertySeq++}`;
      const nowIso = new Date().toISOString();

      // Duplicate detection by normalized locality + city + price or owner phone
      const dupMatch = store.properties.find(
        (existing) =>
          existing.city.toLowerCase() === String(body.city).toLowerCase() &&
          existing.locality.toLowerCase() === String(body.locality).toLowerCase() &&
          Math.abs(existing.priceAmount - Number(body.priceAmount || 0)) < 100000
      );

      const defaultImg =
        body.category === 'Land / Plots'
          ? IMG_PLOTS
          : body.category === 'Commercial' || body.category === 'Investment'
            ? IMG_COMMERCIAL
            : body.category === 'Hospitality'
              ? IMG_RESORT
              : body.category === 'Villa / Lifestyle'
                ? IMG_VILLA
                : IMG_NCR_RES;

      // Mandatory PRD Rule: Partner NEVER publishes directly; starts as draft or submitted!
      const isPartner = user.role === 'CHANNEL_PARTNER';
      const requestedSubmit = Boolean(body.submitImmediately);

      const newProp: Property = {
        id: makeId('prop'),
        propertyCode,
        slug: slugify(String(body.title)),
        title: String(body.title).trim(),
        description: String(body.description || '').trim() || 'Verified property listing submitted for operational review.',
        sourceType: isPartner ? 'channel_partner' : body.sourceType || 'company_owned',
        ownerName: String(body.ownerName || user.fullName).trim(),
        ownerPhone: normalizeIndianMobile(String(body.ownerPhone || '+919810011223')).normalized,
        partnerId: isPartner ? user.partnerId : body.partnerId || undefined,
        partnerDisplayName: isPartner ? partner?.displayName : undefined,
        commissionTerms: isPartner
          ? `${partner?.commissionRatePct ?? 2.0}% Standard Partner Agreement`
          : String(body.commissionTerms || 'Standard internal brokerage mandate'),
        createdBy: user.id,
        category: body.category as PropertyCategory,
        subtype: String(body.subtype || body.category),
        transactionType: 'buy' as TransactionType,
        priceAmount: Math.max(0, Number(body.priceAmount || 0)),
        priceOnRequest: Boolean(body.priceOnRequest),
        negotiable: body.negotiable !== false,
        areaValue: Math.max(1, Number(body.areaValue || 1200)),
        areaUnit: ['sq.ft', 'sq.yd', 'acres', 'bigha'].includes(body.areaUnit) ? body.areaUnit : 'sq.ft',
        bedrooms: body.bedrooms !== undefined && body.bedrooms !== '' ? Number(body.bedrooms) : undefined,
        bathrooms: body.bathrooms !== undefined && body.bathrooms !== '' ? Number(body.bathrooms) : undefined,
        floorNo: body.floorNo !== undefined && body.floorNo !== '' ? Number(body.floorNo) : undefined,
        totalFloors: body.totalFloors !== undefined && body.totalFloors !== '' ? Number(body.totalFloors) : undefined,
        furnishing: body.furnishing || 'Semi-Furnished',
        possessionStatus: body.possessionStatus || 'Ready to Move',
        landUseStatus: body.landUseStatus ? String(body.landUseStatus) : undefined,
        hospitalityStatus: body.hospitalityStatus || undefined,
        addressLine: String(body.addressLine || `${body.locality}, ${body.city}`).trim(),
        locality: String(body.locality).trim(),
        city: String(body.city).trim(),
        district: String(body.city).trim(),
        state,
        market,
        pincode: String(body.pincode || (market === 'Uttarakhand' ? '248001' : '122001')).trim(),
        latitude: market === 'Uttarakhand' ? 30.32 + Math.random() * 0.1 : 28.45 + Math.random() * 0.12,
        longitude: market === 'Uttarakhand' ? 78.03 + Math.random() * 0.12 : 77.05 + Math.random() * 0.35,
        publicLocationPrecision: body.publicLocationPrecision === 'exact' ? 'exact' : 'approximate',
        reraProjectNo: body.reraProjectNo ? String(body.reraProjectNo).trim() : undefined,
        reraAuthority: body.reraAuthority ? String(body.reraAuthority).trim() : undefined,
        amenities: Array.isArray(body.amenities) && body.amenities.length > 0 ? body.amenities.map(String) : ['Gated Security', 'Power Backup'],
        media: [{ id: makeId('med'), url: defaultImg, caption: String(body.title).trim(), isCover: true }],
        documents: [
          {
            id: makeId('doc'),
            documentType: 'Ownership / Authority Proof',
            referenceNo: String(body.authorityRef || 'MANDATE-PENDING'),
            issuer: isPartner ? partner?.displayName || 'Partner' : 'Internal Ops',
            verificationStatus: 'pending',
            accessClass: 'internal_restricted',
          },
        ],
        checklist: {
          priceConfirmed: Boolean(body.checklist?.priceConfirmed),
          ownershipOrAuthorityEvidence: Boolean(body.checklist?.ownershipOrAuthorityEvidence),
          photosAuthorized: Boolean(body.checklist?.photosAuthorized),
          reraApplicabilityReviewed: Boolean(body.checklist?.reraApplicabilityReviewed),
        },
        verificationStatus: requestedSubmit ? 'submitted' : 'draft',
        publicationStatus: 'unpublished',
        availabilityStatus: 'available',
        nextVerificationAt: daysFromNow(14),
        duplicateFlagOf: dupMatch?.propertyCode,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      store.properties.unshift(newProp);
      addAudit(
        user,
        requestedSubmit ? 'PROPERTY_SUBMITTED' : 'PROPERTY_DRAFT_CREATED',
        'property',
        newProp.id,
        `Created ${propertyCode} (${newProp.title}) as ${newProp.verificationStatus}.${dupMatch ? ` Flagged possible duplicate of ${dupMatch.propertyCode}.` : ''}`
      );
      saveStore(store);

      return sendOk(res, areq.requestId, newProp, 201);
    }
  );

  api.post(
    '/properties/:id/submit',
    requireAuth,
    requireRoles('SUPER_ADMIN', 'ADMIN', 'INVENTORY_OPS', 'CHANNEL_PARTNER'),
    (req, res) => {
      const areq = req as AuthedRequest;
      const user = areq.authUser!;
      const store = getStore();
      const prop = store.properties.find((p) => p.id === req.params.id);
      if (!prop) return sendError(res, areq.requestId, 404, 'NOT_FOUND', 'Listing not found.');

      if (user.role === 'CHANNEL_PARTNER' && prop.partnerId !== user.partnerId) {
        return sendError(res, areq.requestId, 403, 'FORBIDDEN', 'You can only submit your own partner listings.');
      }

      const { checklist, submissionNote } = req.body || {};
      if (checklist) {
        prop.checklist = {
          priceConfirmed: Boolean(checklist.priceConfirmed),
          ownershipOrAuthorityEvidence: Boolean(checklist.ownershipOrAuthorityEvidence),
          photosAuthorized: Boolean(checklist.photosAuthorized),
          reraApplicabilityReviewed: Boolean(checklist.reraApplicabilityReviewed),
        };
      }
      prop.verificationStatus = 'submitted';
      prop.updatedAt = new Date().toISOString();

      addAudit(
        user,
        'PROPERTY_SUBMITTED_FOR_REVIEW',
        'property',
        prop.id,
        `Submitted ${prop.propertyCode} for internal verification.${submissionNote ? ` Note: ${String(submissionNote)}` : ''}`
      );
      saveStore(store);
      return sendOk(res, areq.requestId, prop);
    }
  );

  // Strict Approver-Only Review & Publish Endpoint (Partner gets 403!)
  api.post(
    '/properties/:id/review',
    requireAuth,
    requireRoles('SUPER_ADMIN', 'ADMIN', 'INVENTORY_OPS'),
    (req, res) => {
      const areq = req as AuthedRequest;
      const user = areq.authUser!;
      const store = getStore();
      const prop = store.properties.find((p) => p.id === req.params.id);
      if (!prop) return sendError(res, areq.requestId, 404, 'NOT_FOUND', 'Listing not found.');

      const { decision, reason, publishNow = true } = req.body || {};
      if (!['approved', 'changes_requested', 'rejected'].includes(decision)) {
        return sendError(res, areq.requestId, 400, 'VALIDATION_ERROR', 'Invalid review decision.');
      }
      if ((decision === 'changes_requested' || decision === 'rejected') && !String(reason || '').trim()) {
        return sendError(
          res,
          areq.requestId,
          400,
          'VALIDATION_ERROR',
          'A recorded reason is mandatory when requesting changes or rejecting a listing.'
        );
      }

      const nowIso = new Date().toISOString();
      prop.verificationStatus = decision;
      prop.lastReviewNote = String(reason || (decision === 'approved' ? 'Verified and approved for publication.' : '')).trim();
      prop.updatedAt = nowIso;

      if (decision === 'approved') {
        prop.verifiedBy = user.fullName;
        prop.verifiedAt = nowIso;
        prop.nextVerificationAt = daysFromNow(14);
        prop.documents.forEach((d) => {
          d.verificationStatus = 'verified';
        });
        if (publishNow) {
          prop.publicationStatus = 'published';
          prop.publishedAt = prop.publishedAt || nowIso;
        }
      } else {
        prop.publicationStatus = 'unpublished';
      }

      store.propertyReviews.unshift({
        id: makeId('rev'),
        propertyId: prop.id,
        reviewerId: user.id,
        reviewerName: user.fullName,
        decision,
        reason: prop.lastReviewNote,
        reviewedAt: nowIso,
      });

      addAudit(
        user,
        `PROPERTY_${decision.toUpperCase()}`,
        'property',
        prop.id,
        `${decision} ${prop.propertyCode}: ${prop.lastReviewNote}`
      );
      saveStore(store);

      return sendOk(res, areq.requestId, prop);
    }
  );

  api.patch(
    '/properties/:id/status',
    requireAuth,
    requireRoles('SUPER_ADMIN', 'ADMIN', 'INVENTORY_OPS', 'CHANNEL_PARTNER'),
    (req, res) => {
      const areq = req as AuthedRequest;
      const user = areq.authUser!;
      const store = getStore();
      const prop = store.properties.find((p) => p.id === req.params.id);
      if (!prop) return sendError(res, areq.requestId, 404, 'NOT_FOUND', 'Listing not found.');

      if (user.role === 'CHANNEL_PARTNER') {
        if (prop.partnerId !== user.partnerId) {
          return sendError(res, areq.requestId, 403, 'FORBIDDEN', 'Cannot edit another partner listing.');
        }
        // Partner may only update availability (e.g., mark unavailable/under_offer), never publish!
        if (req.body.publicationStatus === 'published') {
          return sendError(
            res,
            areq.requestId,
            403,
            'FORBIDDEN',
            'Channel partners cannot self-publish listings. Submit for internal approval.'
          );
        }
      }

      const { availabilityStatus, publicationStatus, reconfirmFreshness } = req.body || {};
      const nowIso = new Date().toISOString();

      if (availabilityStatus && ['available', 'under_offer', 'sold', 'unavailable'].includes(availabilityStatus)) {
        prop.availabilityStatus = availabilityStatus;
      }
      if (
        publicationStatus &&
        ['unpublished', 'published', 'paused', 'expired', 'closed'].includes(publicationStatus) &&
        user.role !== 'CHANNEL_PARTNER'
      ) {
        if (publicationStatus === 'published' && prop.verificationStatus !== 'approved') {
          return sendError(res, areq.requestId, 400, 'NOT_VERIFIED', 'Listing must be approved before publishing.');
        }
        prop.publicationStatus = publicationStatus;
        if (publicationStatus === 'published') prop.publishedAt = nowIso;
      }
      if (reconfirmFreshness) {
        prop.verifiedAt = nowIso;
        prop.nextVerificationAt = daysFromNow(14);
      }
      prop.updatedAt = nowIso;

      addAudit(
        user,
        'PROPERTY_STATUS_UPDATED',
        'property',
        prop.id,
        `Updated ${prop.propertyCode}: availability=${prop.availabilityStatus}, publication=${prop.publicationStatus}${reconfirmFreshness ? ', freshness re-confirmed (+14d)' : ''}.`
      );
      saveStore(store);

      return sendOk(res, areq.requestId, prop);
    }
  );

  // ======================== LEADS CRM ========================
  api.get('/leads', requireAuth, (req, res) => {
    const areq = req as AuthedRequest;
    const user = areq.authUser!;
    const store = getStore();

    if (user.role === 'INVENTORY_OPS') {
      return sendError(res, areq.requestId, 403, 'FORBIDDEN', 'Inventory Ops does not have access to CRM customer leads by default.');
    }

    let list = [...store.leads];
    if (user.role === 'CHANNEL_PARTNER') {
      // Strictly only explicitly shared enquiries for their own listings; mask sensitive fields if needed
      list = list.filter((l) => l.sharedWithPartnerId === user.partnerId);
    } else if (user.role === 'SALES_EXECUTIVE') {
      list = list.filter((l) => l.assignedUserId === user.id);
    } else if (user.role === 'TEAM_LEAD') {
      list = list.filter((l) => user.territory === 'All' || l.market === user.territory);
    }

    return sendOk(res, areq.requestId, list);
  });

function canAccessLead(user: AuthSessionUser, lead: Lead): boolean {
  if (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN') return true;
  if (user.role === 'TEAM_LEAD') return user.territory === 'All' || lead.market === user.territory;
  if (user.role === 'SALES_EXECUTIVE') return lead.assignedUserId === user.id;
  if (user.role === 'CHANNEL_PARTNER') return lead.sharedWithPartnerId === user.partnerId;
  return false;
}

  api.get('/leads/:id/workspace', requireAuth, (req, res) => {
    const areq = req as AuthedRequest;
    const user = areq.authUser!;
    const store = getStore();
    const lead = store.leads.find((l) => l.id === req.params.id);
    if (!lead) return sendError(res, areq.requestId, 404, 'NOT_FOUND', 'Lead not found.');

    if (!canAccessLead(user, lead)) {
      return sendError(res, areq.requestId, 403, 'FORBIDDEN', 'You do not have access to this lead record.');
    }

    const activities = store.leadActivities.filter(
      (a) => a.leadId === lead.id && (user.role !== 'CHANNEL_PARTNER' || a.visibilityScope === 'partner_shared')
    );
    const calls = user.role === 'CHANNEL_PARTNER' ? [] : store.calls.filter((c) => c.leadId === lead.id);
    const messages = user.role === 'CHANNEL_PARTNER' ? [] : store.messages.filter((m) => m.leadId === lead.id);
    const visits = store.siteVisits.filter((v) => v.leadId === lead.id);
    const offers = user.role === 'CHANNEL_PARTNER' ? [] : store.offers.filter((o) => o.leadId === lead.id);
    const matchedProperties = store.properties
      .filter(
        (p) =>
          p.publicationStatus === 'published' &&
          p.availabilityStatus === 'available' &&
          p.market === lead.market
      )
      .slice(0, 5)
      .map(toPublicProperty);

    sendOk(res, areq.requestId, {
      lead,
      activities,
      calls,
      messages,
      visits,
      offers,
      matchedProperties,
    });
  });

  api.patch(
    '/leads/:id',
    requireAuth,
    requireRoles('SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD', 'SALES_EXECUTIVE'),
    (req, res) => {
      const areq = req as AuthedRequest;
      const user = areq.authUser!;
      const store = getStore();
      const lead = store.leads.find((l) => l.id === req.params.id);
      if (!lead) return sendError(res, areq.requestId, 404, 'NOT_FOUND', 'Lead not found.');
      if (!canAccessLead(user, lead)) {
        return sendError(res, areq.requestId, 403, 'FORBIDDEN', 'Cannot edit a lead outside your assigned scope.');
      }

      const body = req.body || {};
      const prevStatus = lead.status;

      // Mandatory rule: Closed lost requires a lostReason
      if (body.status === 'lost' && !String(body.lostReason || lead.lostReason || '').trim()) {
        return sendError(res, areq.requestId, 400, 'VALIDATION_ERROR', 'Lost reason is mandatory when closing a lead as Lost.');
      }

      // Mandatory rule: Open lead must have nextAction & nextFollowupAt
      const nextStatus: LeadStatus = body.status || lead.status;
      if (!['won', 'lost', 'disqualified'].includes(nextStatus)) {
        const na = body.nextAction !== undefined ? String(body.nextAction).trim() : lead.nextAction;
        if (!na) {
          return sendError(res, areq.requestId, 400, 'VALIDATION_ERROR', 'Every open lead must have a next action.');
        }
      }

      if (body.status) lead.status = body.status;
      if (body.disposition !== undefined) lead.disposition = String(body.disposition);
      if (body.nextAction !== undefined) lead.nextAction = String(body.nextAction);
      if (body.nextFollowupAt) lead.nextFollowupAt = new Date(body.nextFollowupAt).toISOString();
      if (body.budgetMin !== undefined) lead.budgetMin = Number(body.budgetMin) || undefined;
      if (body.budgetMax !== undefined) lead.budgetMax = Number(body.budgetMax) || undefined;
      if (body.purpose) lead.purpose = body.purpose;
      if (body.timeline) lead.timeline = body.timeline;
      if (body.fundingReadiness) lead.fundingReadiness = body.fundingReadiness;
      if (body.decisionMakerStatus) lead.decisionMakerStatus = body.decisionMakerStatus;
      if (body.lostReason !== undefined) lead.lostReason = String(body.lostReason);
      if (body.competitorAlternative !== undefined) lead.competitorAlternative = String(body.competitorAlternative);
      if (body.clearDuplicateFlag) lead.possibleDuplicateOf = undefined;

      // Advisory score or manager override
      if (body.scoreOverride !== undefined && ['SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD'].includes(user.role)) {
        lead.score = Math.min(100, Math.max(0, Number(body.scoreOverride)));
        lead.scoreOverrideNote = String(body.scoreOverrideNote || 'Manager override');
        store.leadActivities.unshift({
          id: makeId('act'),
          leadId: lead.id,
          actorUserId: user.id,
          actorName: user.fullName,
          activityType: 'score_override',
          summary: `Overrode advisory score to ${lead.score}: ${lead.scoreOverrideNote}`,
          occurredAt: new Date().toISOString(),
          visibilityScope: 'internal',
        });
      } else {
        lead.score = computeAdvisoryScore(lead);
      }

      if (!lead.firstResponseAt && prevStatus !== lead.status) {
        lead.firstResponseAt = new Date().toISOString();
      }
      lead.updatedAt = new Date().toISOString();

      if (prevStatus !== lead.status) {
        store.leadActivities.unshift({
          id: makeId('act'),
          leadId: lead.id,
          actorUserId: user.id,
          actorName: user.fullName,
          activityType: 'status_change',
          summary: `Stage changed from ${prevStatus} to ${lead.status}. ${lead.disposition}`,
          occurredAt: lead.updatedAt,
          visibilityScope: 'internal',
        });
        addAudit(user, 'LEAD_STATUS_UPDATED', 'lead', lead.id, `${lead.leadNumber}: ${prevStatus} → ${lead.status}`);
      }

      saveStore(store);
      return sendOk(res, areq.requestId, lead);
    }
  );

  // Audited Lead Reassignment (Manager / Admin only)
  api.post(
    '/leads/:id/assign',
    requireAuth,
    requireRoles('SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD'),
    (req, res) => {
      const areq = req as AuthedRequest;
      const user = areq.authUser!;
      const store = getStore();
      const lead = store.leads.find((l) => l.id === req.params.id);
      if (!lead) return sendError(res, areq.requestId, 404, 'NOT_FOUND', 'Lead not found.');
      if (!canAccessLead(user, lead)) {
        return sendError(res, areq.requestId, 403, 'FORBIDDEN', 'Cannot reassign a lead outside your territory.');
      }

      const { assignedUserId, reason } = req.body || {};
      const targetUser = store.users.find((u) => u.id === assignedUserId && u.role !== 'CHANNEL_PARTNER');
      if (!targetUser) return sendError(res, areq.requestId, 400, 'VALIDATION_ERROR', 'Select a valid internal user.');
      if (!String(reason || '').trim()) {
        return sendError(res, areq.requestId, 400, 'VALIDATION_ERROR', 'Reassignment reason is required for audit trail.');
      }

      const prevOwner = lead.assignedUserName;
      lead.assignedUserId = targetUser.id;
      lead.assignedUserName = targetUser.fullName;
      lead.updatedAt = new Date().toISOString();

      store.leadActivities.unshift({
        id: makeId('act'),
        leadId: lead.id,
        actorUserId: user.id,
        actorName: user.fullName,
        activityType: 'assigned',
        summary: `Reassigned from ${prevOwner} to ${targetUser.fullName}. Reason: ${String(reason).trim()}`,
        occurredAt: lead.updatedAt,
        visibilityScope: 'internal',
      });

      addAudit(
        user,
        'LEAD_REASSIGNED',
        'lead',
        lead.id,
        `Reassigned ${lead.leadNumber} from ${prevOwner} to ${targetUser.fullName} (${String(reason).trim()})`
      );
      saveStore(store);
      return sendOk(res, areq.requestId, lead);
    }
  );

  // Communication: Click-to-call logging (Call recording strictly OFF per policy)
  api.post(
    '/leads/:id/calls',
    requireAuth,
    requireRoles('SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD', 'SALES_EXECUTIVE'),
    (req, res) => {
      const areq = req as AuthedRequest;
      const user = areq.authUser!;
      const store = getStore();
      const lead = store.leads.find((l) => l.id === req.params.id);
      if (!lead) return sendError(res, areq.requestId, 404, 'NOT_FOUND', 'Lead not found.');
      if (!canAccessLead(user, lead)) {
        return sendError(res, areq.requestId, 403, 'FORBIDDEN', 'Lead outside assigned scope.');
      }

      if (lead.contactDoNotContact) {
        return sendError(
          res,
          areq.requestId,
          403,
          'DNC_SUPPRESSED',
          'Outbound calling is blocked because this contact has withdrawn consent / enabled Do Not Contact.'
        );
      }

      const { direction = 'outbound', durationSeconds = 90, disposition = 'Connected', notes = '' } = req.body || {};
      const nowIso = new Date().toISOString();

      const callLog = {
        id: makeId('call'),
        leadId: lead.id,
        contactId: lead.contactId,
        userId: user.id,
        userName: user.fullName,
        direction: (direction === 'inbound' ? 'inbound' : 'outbound') as 'inbound' | 'outbound',
        durationSeconds: Math.max(0, Number(durationSeconds) || 0),
        disposition,
        recordingEnabled: false as const,
        notes: String(notes).trim(),
        occurredAt: nowIso,
      };

      store.calls.unshift(callLog);
      if (!lead.firstResponseAt) lead.firstResponseAt = nowIso;
      if (lead.status === 'new' || lead.status === 'assigned') {
        lead.status = disposition === 'Connected' ? 'connected' : 'attempting_contact';
      }
      lead.updatedAt = nowIso;

      store.leadActivities.unshift({
        id: makeId('act'),
        leadId: lead.id,
        actorUserId: user.id,
        actorName: user.fullName,
        activityType: 'call',
        summary: `${callLog.direction === 'outbound' ? 'Outbound' : 'Inbound'} call (${callLog.disposition}, ${callLog.durationSeconds}s, recording OFF): ${callLog.notes || 'No notes'}`,
        occurredAt: nowIso,
        visibilityScope: 'internal',
      });
      saveStore(store);
      return sendOk(res, areq.requestId, callLog, 201);
    }
  );

  // Communication: WhatsApp template send with strict Opt-in / DNC check
  api.post(
    '/leads/:id/messages',
    requireAuth,
    requireRoles('SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD', 'SALES_EXECUTIVE'),
    (req, res) => {
      const areq = req as AuthedRequest;
      const user = areq.authUser!;
      const store = getStore();
      const lead = store.leads.find((l) => l.id === req.params.id);
      if (!lead) return sendError(res, areq.requestId, 404, 'NOT_FOUND', 'Lead not found.');
      if (!canAccessLead(user, lead)) {
        return sendError(res, areq.requestId, 403, 'FORBIDDEN', 'Lead outside assigned scope.');
      }

      if (lead.contactDoNotContact || !lead.consentChannels.includes('whatsapp')) {
        return sendError(
          res,
          areq.requestId,
          403,
          'WHATSAPP_OPT_OUT',
          'Outbound WhatsApp message blocked: contact has not opted into WhatsApp or has withdrawn consent.'
        );
      }

      const { templateName, body } = req.body || {};
      if (!String(body || '').trim()) {
        return sendError(res, areq.requestId, 400, 'VALIDATION_ERROR', 'Message body is required.');
      }

      const nowIso = new Date().toISOString();
      const msg = {
        id: makeId('msg'),
        leadId: lead.id,
        contactId: lead.contactId,
        direction: 'outbound' as const,
        templateName: templateName ? String(templateName) : 'approved_followup_v1',
        body: String(body).trim(),
        status: 'delivered' as const,
        sentByName: user.fullName,
        sentAt: nowIso,
      };
      store.messages.unshift(msg);
      if (!lead.firstResponseAt) lead.firstResponseAt = nowIso;
      lead.updatedAt = nowIso;

      store.leadActivities.unshift({
        id: makeId('act'),
        leadId: lead.id,
        actorUserId: user.id,
        actorName: user.fullName,
        activityType: 'whatsapp',
        summary: `WhatsApp sent [${msg.templateName}]: ${msg.body.slice(0, 140)}`,
        occurredAt: nowIso,
        visibilityScope: 'internal',
      });
      saveStore(store);
      return sendOk(res, areq.requestId, msg, 201);
    }
  );

  // Toggle contact DNC / Consent Withdrawal (DPDP compliance)
  api.post(
    '/leads/:id/consent-withdraw',
    requireAuth,
    requireRoles('SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD', 'SALES_EXECUTIVE'),
    (req, res) => {
      const areq = req as AuthedRequest;
      const user = areq.authUser!;
      const store = getStore();
      const lead = store.leads.find((l) => l.id === req.params.id);
      if (!lead) return sendError(res, areq.requestId, 404, 'NOT_FOUND', 'Lead not found.');
      if (!canAccessLead(user, lead)) {
        return sendError(res, areq.requestId, 403, 'FORBIDDEN', 'Lead outside assigned scope.');
      }

      const contact = store.contacts.find((c) => c.id === lead.contactId);
      const nowIso = new Date().toISOString();
      lead.contactDoNotContact = true;
      lead.consentChannels = [];
      lead.updatedAt = nowIso;
      if (contact) {
        contact.doNotContact = true;
        contact.consentStatus = 'withdrawn';
      }
      store.consents
        .filter((c) => c.contactId === lead.contactId)
        .forEach((c) => {
          c.consentStatus = 'withdrawn';
          c.withdrawnAt = nowIso;
        });

      addAudit(
        user,
        'CONSENT_WITHDRAWN',
        'contact',
        lead.contactId,
        `Recorded DPDP opt-out / Do Not Contact for ${lead.contactName}.`
      );
      saveStore(store);
      return sendOk(res, areq.requestId, lead);
    }
  );

  // Share matched property to lead timeline
  api.post(
    '/leads/:id/share-property',
    requireAuth,
    requireRoles('SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD', 'SALES_EXECUTIVE'),
    (req, res) => {
      const areq = req as AuthedRequest;
      const user = areq.authUser!;
      const store = getStore();
      const lead = store.leads.find((l) => l.id === req.params.id);
      const prop = store.properties.find((p) => p.id === req.body?.propertyId);
      if (!lead || !prop) return sendError(res, areq.requestId, 404, 'NOT_FOUND', 'Lead or property not found.');
      if (!canAccessLead(user, lead)) {
        return sendError(res, areq.requestId, 403, 'FORBIDDEN', 'Lead outside assigned scope.');
      }

      const nowIso = new Date().toISOString();
      store.leadActivities.unshift({
        id: makeId('act'),
        leadId: lead.id,
        actorUserId: user.id,
        actorName: user.fullName,
        activityType: 'property_shared',
        summary: `Shared verified listing ${prop.propertyCode} — ${prop.title} (${prop.locality}, ${prop.city}).`,
        occurredAt: nowIso,
        visibilityScope: 'internal',
      });
      saveStore(store);
      return sendOk(res, areq.requestId, { shared: true });
    }
  );

  // ======================== SITE VISITS & DEALS ========================
  api.post(
    '/leads/:id/visits',
    requireAuth,
    requireRoles('SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD', 'SALES_EXECUTIVE'),
    (req, res) => {
      const areq = req as AuthedRequest;
      const user = areq.authUser!;
      const store = getStore();
      const lead = store.leads.find((l) => l.id === req.params.id);
      if (!lead) return sendError(res, areq.requestId, 404, 'NOT_FOUND', 'Lead not found.');
      if (!canAccessLead(user, lead)) {
        return sendError(res, areq.requestId, 403, 'FORBIDDEN', 'Lead outside assigned scope.');
      }

      const { propertyId, scheduledAt, meetingPoint } = req.body || {};
      const prop = store.properties.find((p) => p.id === (propertyId || lead.propertyId)) || store.properties[0];
      if (!scheduledAt) {
        return sendError(res, areq.requestId, 400, 'VALIDATION_ERROR', 'Visit date and time are required.');
      }

      const nowIso = new Date().toISOString();
      const visit = {
        id: makeId('vis'),
        leadId: lead.id,
        propertyId: prop.id,
        propertyTitle: prop.title,
        contactId: lead.contactId,
        buyerName: lead.contactName,
        assignedUserId: lead.assignedUserId,
        assignedUserName: lead.assignedUserName,
        meetingPoint: String(meetingPoint || `${prop.locality}, ${prop.city}`).trim(),
        scheduledAt: new Date(scheduledAt).toISOString(),
        status: 'scheduled' as const,
      };
      store.siteVisits.unshift(visit);
      lead.status = 'visit_scheduled';
      lead.nextAction = `Complete scheduled site visit for ${prop.propertyCode}`;
      lead.nextFollowupAt = visit.scheduledAt;
      lead.updatedAt = nowIso;

      store.leadActivities.unshift({
        id: makeId('act'),
        leadId: lead.id,
        actorUserId: user.id,
        actorName: user.fullName,
        activityType: 'visit_scheduled',
        summary: `Scheduled site visit at ${prop.title} (${visit.meetingPoint}).`,
        occurredAt: nowIso,
        visibilityScope: 'internal',
      });
      saveStore(store);
      return sendOk(res, areq.requestId, visit, 201);
    }
  );

  api.patch(
    '/visits/:id',
    requireAuth,
    requireRoles('SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD', 'SALES_EXECUTIVE'),
    (req, res) => {
      const areq = req as AuthedRequest;
      const user = areq.authUser!;
      const store = getStore();
      const visit = store.siteVisits.find((v) => v.id === req.params.id);
      if (!visit) return sendError(res, areq.requestId, 404, 'NOT_FOUND', 'Site visit not found.');
      if (user.role === 'SALES_EXECUTIVE' && visit.assignedUserId !== user.id) {
        return sendError(res, areq.requestId, 403, 'FORBIDDEN', 'Visit outside your assigned scope.');
      }

      const { status, outcome, feedback } = req.body || {};
      if (status === 'completed' && !String(outcome || '').trim()) {
        return sendError(res, areq.requestId, 400, 'VALIDATION_ERROR', 'Visit outcome is required when marking completed.');
      }

      if (status) visit.status = status;
      if (outcome !== undefined) visit.outcome = String(outcome);
      if (feedback !== undefined) visit.feedback = String(feedback);
      if (status === 'completed') visit.completedAt = new Date().toISOString();

      store.leadActivities.unshift({
        id: makeId('act'),
        leadId: visit.leadId,
        actorUserId: user.id,
        actorName: user.fullName,
        activityType: 'visit_outcome',
        summary: `Site visit marked ${visit.status}.${visit.outcome ? ` Outcome: ${visit.outcome}` : ''}`,
        occurredAt: new Date().toISOString(),
        visibilityScope: 'internal',
      });
      saveStore(store);
      return sendOk(res, areq.requestId, visit);
    }
  );

  api.post(
    '/leads/:id/deals',
    requireAuth,
    requireRoles('SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD'),
    (req, res) => {
      const areq = req as AuthedRequest;
      const user = areq.authUser!;
      const store = getStore();
      const lead = store.leads.find((l) => l.id === req.params.id);
      if (!lead) return sendError(res, areq.requestId, 404, 'NOT_FOUND', 'Lead not found.');
      if (!canAccessLead(user, lead)) {
        return sendError(res, areq.requestId, 403, 'FORBIDDEN', 'Lead outside your territory scope.');
      }

      const { dealValue, expectedBrokerage, actualBrokerage = 0, financeStatus = 'invoiced' } = req.body || {};
      if (!Number(dealValue) || Number(dealValue) <= 0) {
        return sendError(res, areq.requestId, 400, 'VALIDATION_ERROR', 'Deal value must be greater than zero.');
      }

      const prop = store.properties.find((p) => p.id === lead.propertyId);
      const partner = prop?.partnerId ? store.partners.find((p) => p.id === prop.partnerId) : undefined;
      const expBrok = Number(expectedBrokerage) || Math.round(Number(dealValue) * 0.02);
      const partnerSplit = partner ? Math.round(expBrok * 0.5) : undefined;
      const nowIso = new Date().toISOString();

      const deal = {
        id: makeId('deal'),
        leadId: lead.id,
        propertyId: prop?.id || 'general',
        propertyTitle: prop?.title || lead.propertyTitle || 'Closed Property Mandate',
        buyerName: lead.contactName,
        dealValue: Number(dealValue),
        expectedBrokerage: expBrok,
        actualBrokerage: Number(actualBrokerage) || 0,
        partnerId: partner?.id,
        partnerSplitAmount: partnerSplit,
        bookingDate: nowIso,
        financeStatus,
        createdAt: nowIso,
      };
      store.deals.unshift(deal);
      lead.status = 'won';
      lead.disposition = `Closed Won — Deal booked (${deal.id})`;
      lead.updatedAt = nowIso;

      addAudit(
        user,
        'DEAL_CLOSED_WON',
        'deal',
        deal.id,
        `Booked deal for ${lead.leadNumber} worth ₹${deal.dealValue.toLocaleString('en-IN')}.`
      );
      saveStore(store);
      return sendOk(res, areq.requestId, deal, 201);
    }
  );

  // ======================== PARTNER MANAGEMENT & SCOPED PORTAL ========================
  api.get('/partner/me', requireAuth, requireRoles('CHANNEL_PARTNER'), (req, res) => {
    const areq = req as AuthedRequest;
    const user = areq.authUser!;
    const store = getStore();
    const partner = store.partners.find((p) => p.id === user.partnerId);
    if (!partner) return sendError(res, areq.requestId, 404, 'NOT_FOUND', 'Partner profile not found.');

    const ownListings = store.properties.filter((p) => p.partnerId === partner.id);
    const permittedEnquiries = store.leads
      .filter((l) => l.sharedWithPartnerId === partner.id)
      .map((l) => ({
        id: l.id,
        leadNumber: l.leadNumber,
        contactName: l.contactName,
        contactMobileMasked: maskPhone(l.contactMobile),
        propertyTitle: l.propertyTitle,
        status: l.status,
        createdAt: l.createdAt,
        nextAction: l.nextAction,
      }));
    const ownDeals = store.deals
      .filter((d) => d.partnerId === partner.id)
      .map((d) => ({
        id: d.id,
        propertyTitle: d.propertyTitle,
        bookingDate: d.bookingDate,
        partnerSplitAmount: d.partnerSplitAmount || 0,
        financeStatus: d.financeStatus,
      }));

    sendOk(res, areq.requestId, {
      partner,
      stats: {
        total: ownListings.length,
        draft: ownListings.filter((p) => p.verificationStatus === 'draft').length,
        submitted: ownListings.filter((p) => p.verificationStatus === 'submitted').length,
        changesRequested: ownListings.filter((p) => p.verificationStatus === 'changes_requested').length,
        published: ownListings.filter((p) => p.publicationStatus === 'published').length,
        rejected: ownListings.filter((p) => p.verificationStatus === 'rejected').length,
      },
      listings: ownListings,
      permittedEnquiries,
      commissionStatements: ownDeals,
    });
  });

  api.get('/partners', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN', 'INVENTORY_OPS', 'TEAM_LEAD'), (req, res) => {
    const areq = req as AuthedRequest;
    const store = getStore();
    const canSeeRates = areq.authUser!.role === 'SUPER_ADMIN' || areq.authUser!.role === 'ADMIN';
    const data = store.partners.map((p) => ({
      ...p,
      commissionRatePct: canSeeRates ? p.commissionRatePct : 0,
    }));
    sendOk(res, areq.requestId, data);
  });

  api.patch('/partners/:id/status', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN'), (req, res) => {
    const areq = req as AuthedRequest;
    const user = areq.authUser!;
    const store = getStore();
    const partner = store.partners.find((p) => p.id === req.params.id);
    if (!partner) return sendError(res, areq.requestId, 404, 'NOT_FOUND', 'Partner not found.');

    const { status } = req.body || {};
    if (!['approved', 'suspended', 'pending_approval'].includes(status)) {
      return sendError(res, areq.requestId, 400, 'VALIDATION_ERROR', 'Invalid partner status.');
    }
    partner.status = status;
    if (status === 'approved') partner.agreementStatus = 'signed';

    addAudit(user, 'PARTNER_STATUS_CHANGED', 'partner', partner.id, `${partner.displayName} → ${status}`);
    saveStore(store);
    return sendOk(res, areq.requestId, partner);
  });

  // ======================== REPORTS, CSV EXPORT & AUDIT LOGS ========================
  api.get('/reports/summary', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD', 'SALES_EXECUTIVE', 'INVENTORY_OPS'), (req, res) => {
    const areq = req as AuthedRequest;
    const user = areq.authUser!;
    const store = getStore();
    const marketFilter = req.query.market && req.query.market !== 'all' ? String(req.query.market) : null;

    let scopedLeads = store.leads.filter((l) => (!marketFilter || l.market === marketFilter));
    if (user.role === 'SALES_EXECUTIVE') {
      scopedLeads = scopedLeads.filter((l) => l.assignedUserId === user.id);
    } else if (user.role === 'TEAM_LEAD' && user.territory !== 'All') {
      scopedLeads = scopedLeads.filter((l) => l.market === user.territory);
    }

    const scopedProps = store.properties.filter((p) => (!marketFilter || p.market === marketFilter));
    const scopedVisits = store.siteVisits.filter((v) => scopedLeads.some((l) => l.id === v.leadId));
    const nowMs = Date.now();

    const qualifiedSet = new Set(['qualified', 'visit_scheduled', 'negotiation', 'won']);
    const qualifiedCount = scopedLeads.filter((l) => qualifiedSet.has(l.status)).length;
    const overdueCount = scopedLeads.filter(
      (l) => !['won', 'lost', 'disqualified'].includes(l.status) && new Date(l.nextFollowupAt).getTime() < nowMs
    ).length;
    const slaMetCount = scopedLeads.filter(
      (l) => l.firstResponseAt && new Date(l.firstResponseAt).getTime() <= new Date(l.slaDueAt).getTime() + 60000
    ).length;
    const staleListings = scopedProps.filter(
      (p) => p.publicationStatus === 'published' && new Date(p.nextVerificationAt).getTime() < nowMs
    ).length;

    const canSeeFinance = user.role === 'SUPER_ADMIN' || user.role === 'ADMIN';
    const deals = store.deals;

    const funnelStages: { stage: string; label: string }[] = [
      { stage: 'new', label: 'New / Assigned' },
      { stage: 'connected', label: 'Connected' },
      { stage: 'qualified', label: 'Qualified' },
      { stage: 'visit_scheduled', label: 'Site Visit' },
      { stage: 'negotiation', label: 'Negotiation' },
      { stage: 'won', label: 'Closed Won' },
    ];

    const funnel = funnelStages.map((f) => ({
      ...f,
      count:
        f.stage === 'new'
          ? scopedLeads.filter((l) => ['new', 'assigned', 'attempting_contact'].includes(l.status)).length
          : scopedLeads.filter((l) => l.status === f.stage).length,
    }));

    const sourceMap = new Map<string, { leads: number; qualified: number; visits: number }>();
    for (const l of scopedLeads) {
      const key = l.source;
      const cur = sourceMap.get(key) || { leads: 0, qualified: 0, visits: 0 };
      cur.leads += 1;
      if (qualifiedSet.has(l.status)) cur.qualified += 1;
      if (scopedVisits.some((v) => v.leadId === l.id)) cur.visits += 1;
      sourceMap.set(key, cur);
    }

    const salesUsers = store.users.filter((u) => ['SALES_EXECUTIVE', 'TEAM_LEAD'].includes(u.role));
    const agents = salesUsers.map((u) => {
      const ul = store.leads.filter((l) => l.assignedUserId === u.id);
      return {
        userId: u.id,
        name: u.fullName,
        territory: u.territory,
        assignedLeads: ul.length,
        qualifiedLeads: ul.filter((l) => qualifiedSet.has(l.status)).length,
        overdueTasks: ul.filter(
          (l) => !['won', 'lost', 'disqualified'].includes(l.status) && new Date(l.nextFollowupAt).getTime() < nowMs
        ).length,
        visitsCompleted: store.siteVisits.filter((v) => v.assignedUserId === u.id && v.status === 'completed').length,
      };
    });

    const summary: ReportsSummary = {
      kpis: {
        totalLeads: scopedLeads.length,
        newLeads: scopedLeads.filter((l) => ['new', 'assigned'].includes(l.status)).length,
        qualifiedLeads: qualifiedCount,
        qualifiedRatePct: scopedLeads.length ? Math.round((qualifiedCount / scopedLeads.length) * 100) : 0,
        overdueFollowups: overdueCount,
        slaMetPct: scopedLeads.length ? Math.round((slaMetCount / scopedLeads.length) * 100) : 100,
        visitsScheduled: scopedVisits.filter((v) => ['scheduled', 'confirmed'].includes(v.status)).length,
        visitsCompleted: scopedVisits.filter((v) => v.status === 'completed').length,
        publishedListings: scopedProps.filter((p) => p.publicationStatus === 'published').length,
        pendingVerification: scopedProps.filter((p) => ['submitted', 'under_review'].includes(p.verificationStatus)).length,
        staleListings,
        wonDeals: deals.length,
        totalDealValue: canSeeFinance ? deals.reduce((s, d) => s + d.dealValue, 0) : null,
        expectedBrokerage: canSeeFinance ? deals.reduce((s, d) => s + d.expectedBrokerage, 0) : null,
        actualBrokerage: canSeeFinance ? deals.reduce((s, d) => s + d.actualBrokerage, 0) : null,
      },
      funnel,
      sources: Array.from(sourceMap.entries()).map(([source, v]) => ({ source, ...v })),
      agents,
      campaigns: store.campaigns.map((c) => {
        const cl = store.leads.filter((l) =>
          c.platform === 'Meta Ads'
            ? l.source === 'meta_ads'
            : c.platform === 'Google Search Ads'
              ? l.source === 'google_ads'
              : c.platform === 'Property Portals'
                ? l.source === 'property_portal'
                : false
        );
        return {
          ...c,
          leadsCount: cl.length,
          qualifiedCount: cl.filter((l) => qualifiedSet.has(l.status)).length,
        };
      }),
      monthlyMarketingCeiling: 50000,
    };

    sendOk(res, areq.requestId, summary);
  });

  // Permission-gated CSV Export (Masks PII unless SUPER_ADMIN, always audited!)
  api.get('/reports/export/leads.csv', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD'), (req, res) => {
    const areq = req as AuthedRequest;
    const user = areq.authUser!;
    const store = getStore();
    const unmaskPii = user.role === 'SUPER_ADMIN' && req.query.unmask === 'true';

    const scoped =
      user.role === 'TEAM_LEAD' && user.territory !== 'All'
        ? store.leads.filter((l) => l.market === user.territory)
        : store.leads;

    const header = [
      'Lead Number',
      'Contact Name',
      'Mobile',
      'Email',
      'Market',
      'Category',
      'Source',
      'Status',
      'Score',
      'Assigned Executive',
      'Next Follow-up',
      'Consent Notice',
    ];

    const rows = scoped.map((l) => [
      l.leadNumber,
      l.contactName,
      unmaskPii ? l.contactMobile : maskPhone(l.contactMobile),
      unmaskPii ? l.contactEmail || '' : maskEmail(l.contactEmail),
      l.market,
      l.category,
      l.source,
      l.status,
      l.score,
      l.assignedUserName,
      l.nextFollowupAt,
      l.consentNoticeVersion,
    ]);

    const csv = [header, ...rows].map((r) => r.map(sanitizeCsvCell).join(',')).join('\n');

    addAudit(
      user,
      'LEADS_CSV_EXPORTED',
      'report',
      'leads_csv',
      `Exported ${scoped.length} leads (${unmaskPii ? 'unmasked PII — Super Admin' : 'PII masked'}).`
    );
    saveStore(store);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="aaranya-realty-leads.csv"');
    res.send(csv);
  });

  api.get('/audit-logs', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN'), (req, res) => {
    const areq = req as AuthedRequest;
    const store = getStore();
    sendOk(res, areq.requestId, store.auditLogs.slice(0, 120));
  });

  api.get('/users', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD'), (req, res) => {
    const areq = req as AuthedRequest;
    const store = getStore();
    sendOk(res, areq.requestId, store.users);
  });

  api.get('/deals', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN'), (req, res) => {
    const areq = req as AuthedRequest;
    const store = getStore();
    sendOk(res, areq.requestId, store.deals);
  });

  api.get('/visits', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD', 'SALES_EXECUTIVE'), (req, res) => {
    const areq = req as AuthedRequest;
    const user = areq.authUser!;
    const store = getStore();
    const list =
      user.role === 'SALES_EXECUTIVE'
        ? store.siteVisits.filter((v) => v.assignedUserId === user.id)
        : store.siteVisits;
    sendOk(res, areq.requestId, list);
  });

  app.use('/api/v1', api);

  // Vite dev middleware or production static assets
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist', 'index.html'));
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Aaranya Realty server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
