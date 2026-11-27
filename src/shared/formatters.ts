export function formatINR(amount: number, priceOnRequest = false): string {
  if (priceOnRequest || !amount) return 'Price on Request';
  if (amount >= 10000000) {
    const cr = amount / 10000000;
    return `₹${cr.toFixed(cr >= 10 ? 1 : 2)} Cr`;
  }
  if (amount >= 100000) {
    const lakh = amount / 100000;
    return `₹${lakh.toFixed(lakh >= 10 ? 1 : 2)} L`;
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatFullINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function normalizeIndianMobile(raw: string): { normalized: string; valid: boolean } {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return { normalized: `+91${digits}`, valid: true };
  }
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]/.test(digits.slice(2))) {
    return { normalized: `+${digits}`, valid: true };
  }
  if (digits.length === 11 && digits.startsWith('0') && /^[6-9]/.test(digits.slice(1))) {
    return { normalized: `+91${digits.slice(1)}`, valid: true };
  }
  return { normalized: raw.trim(), valid: false };
}

export function maskPhone(phone: string): string {
  if (!phone) return '—';
  const cleaned = phone.replace(/\s+/g, '');
  if (cleaned.length < 6) return '******';
  return `${cleaned.slice(0, 4)}••••${cleaned.slice(-3)}`;
}

export function maskEmail(email?: string): string {
  if (!email || !email.includes('@')) return '—';
  const [local, domain] = email.split('@');
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}•••@${domain}`;
}

export function sanitizeCsvCell(val: unknown): string {
  const str = String(val ?? '').replace(/\r?\n/g, ' ');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function formatShortDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function isOverdue(iso?: string): boolean {
  if (!iso) return false;
  return new Date(iso).getTime() < Date.now();
}

export function sourceTypeToPublicLabel(sourceType: string, partnerName?: string): string {
  switch (sourceType) {
    case 'company_owned':
      return 'Company Inventory';
    case 'direct_owner':
      return 'Direct Owner Mandate';
    case 'builder_developer':
      return 'Developer Authorised';
    case 'channel_partner':
      return partnerName ? `Verified Partner · ${partnerName}` : 'Verified Channel Partner';
    case 'co_broker':
      return 'Co-Broker Verified';
    default:
      return 'Verified Listing';
  }
}

export function leadStatusLabel(status: string): string {
  const map: Record<string, string> = {
    new: 'New',
    assigned: 'Assigned',
    attempting_contact: 'Attempting Contact',
    connected: 'Connected',
    qualified: 'Qualified',
    nurture: 'Nurture',
    disqualified: 'Disqualified',
    visit_scheduled: 'Visit Scheduled',
    negotiation: 'Negotiation',
    won: 'Won',
    lost: 'Lost',
  };
  return map[status] ?? status;
}

export function verificationStatusLabel(status: string): string {
  const map: Record<string, string> = {
    draft: 'Draft',
    submitted: 'Submitted for Review',
    under_review: 'Under Review',
    changes_requested: 'Changes Requested',
    approved: 'Verified & Approved',
    rejected: 'Rejected',
  };
  return map[status] ?? status;
}
