import { Building2, Calendar, Check, Clock, MapPin, Video, X } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { ApiError, apiRequest } from '../lib/api';

interface BookMeetingModalProps {
  open: boolean;
  onClose: () => void;
}

type MeetingFormat = 'in_person' | 'video_call' | 'site_visit';
type AdvisoryMarket = 'Uttarakhand' | 'Delhi NCR';

interface BookingConfirmation {
  leadNumber: string;
  assignedAdvisor: string;
  slaMinutes: number;
  formatLabel: string;
  market: AdvisoryMarket;
  dateLabel: string;
  timeSlot: string;
}

const FORMAT_OPTIONS: {
  id: MeetingFormat;
  label: string;
  sublabel: string;
  icon: typeof Building2;
}[] = [
  {
    id: 'in_person',
    label: 'In-Person',
    sublabel: 'Private Desk Briefing',
    icon: Building2,
  },
  {
    id: 'video_call',
    label: 'Video Call',
    sublabel: 'Direct Online Advisory',
    icon: Video,
  },
  {
    id: 'site_visit',
    label: 'Site Visit',
    sublabel: 'Guided Property Tour',
    icon: MapPin,
  },
];

const TIME_SLOTS = ['10:30 AM', '12:00 PM', '2:30 PM', '4:30 PM', '6:00 PM'];

function formatDateInput(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatReadableDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return isoDate;
  const parsed = new Date(parts[0], parts[1] - 1, parts[2]);
  return parsed.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function BookMeetingModal({ open, onClose }: BookMeetingModalProps) {
  const { minDate, defaultDate } = useMemo(() => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    return {
      minDate: formatDateInput(today),
      defaultDate: formatDateInput(tomorrow),
    };
  }, []);

  const [meetingFormat, setMeetingFormat] = useState<MeetingFormat>('in_person');
  const [market, setMarket] = useState<AdvisoryMarket>('Uttarakhand');
  const [preferredDate, setPreferredDate] = useState(defaultDate);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[1]);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (open) {
      setErrorMsg(null);
    }
  }, [open]);

  if (!open) return null;

  const selectedFormat =
    FORMAT_OPTIONS.find((item) => item.id === meetingFormat) || FORMAT_OPTIONS[0];

  const handleReset = () => {
    setConfirmation(null);
    setErrorMsg(null);
    setPreferredDate(defaultDate);
    setTimeSlot(TIME_SLOTS[1]);
    setNotes('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (name.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!mobile.trim()) {
      setErrorMsg('Please enter your 10-digit Indian mobile number.');
      return;
    }
    if (!preferredDate) {
      setErrorMsg('Please choose a preferred meeting date.');
      return;
    }
    if (!consentAccepted) {
      setErrorMsg('Please confirm consent so our advisory desk can confirm your meeting.');
      return;
    }

    const deskLabel =
      market === 'Uttarakhand'
        ? 'Uttarakhand (Dehradun Desk)'
        : 'Delhi NCR (Gurugram Desk)';

    const structuredMessage = [
      `Meeting Request · ${selectedFormat.label} (${selectedFormat.sublabel})`,
      `Desk: ${deskLabel}`,
      `Preferred Schedule: ${formatReadableDate(preferredDate)} at ${timeSlot}`,
      notes.trim() ? `Notes: ${notes.trim()}` : null,
    ]
      .filter(Boolean)
      .join(' | ');

    setSubmitting(true);
    try {
      const res = await apiRequest<{
        leadNumber: string;
        assignedAdvisor: string;
        slaMinutes?: number;
      }>('/public/enquiries', {
        method: 'POST',
        body: JSON.stringify({
          enquiryType: 'website_visit',
          name: name.trim(),
          mobile: mobile.trim(),
          email: email.trim() || undefined,
          preferredChannel: 'phone',
          preferredVisitDate: `${preferredDate} (${timeSlot})`,
          message: structuredMessage,
          consent: {
            accepted: true,
            purpose: 'schedule_private_meeting',
            channels: ['phone', 'whatsapp', ...(email.trim() ? ['email'] : [])],
            marketingOptIn: false,
          },
          attribution: {
            market,
            utmSource: 'navbar_book_meeting',
            landingUrl: window.location.href,
          },
        }),
      });

      setConfirmation({
        leadNumber: res.leadNumber,
        assignedAdvisor: res.assignedAdvisor,
        slaMinutes: res.slaMinutes ?? 10,
        formatLabel: selectedFormat.label,
        market,
        dateLabel: formatReadableDate(preferredDate),
        timeSlot,
      });
      setName('');
      setMobile('');
      setEmail('');
      setNotes('');
      setConsentAccepted(false);
    } catch (err) {
      if (err instanceof ApiError) {
        const fieldDetail = err.fields?.[0]?.reason;
        setErrorMsg(fieldDetail || err.message);
      } else {
        setErrorMsg('Unable to schedule your meeting right now. Please try again shortly.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-meeting-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-[#141513]/70 backdrop-blur-[3px]"
      />

      {/* Architectural Modal Surface */}
      <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-[#FAF9F6] border border-[#E7E4DC] rounded-md shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-[#FAF9F6]/95 backdrop-blur-md border-b border-[#E7E4DC] px-6 sm:px-8 py-5 flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-px bg-[#9A7B4F]" aria-hidden="true" />
              <span className="text-xs font-medium text-[#9A7B4F]">
                Private Advisory Desk
              </span>
            </div>
            <h2
              id="book-meeting-title"
              className="font-display text-2xl sm:text-3xl font-medium text-[#171916] leading-tight"
            >
              Book a Meeting
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="inline-flex items-center justify-center w-10 h-10 rounded-sm text-[#64615A] hover:text-[#171916] hover:bg-[#F4F1EA] transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D2E]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 sm:px-8 py-6">
          {confirmation ? (
            <div className="bg-white border border-[#E7E4DC] rounded-md p-6 sm:p-8 space-y-6">
              <div className="flex items-start gap-4">
                <span className="mt-0.5 w-8 h-8 rounded-full bg-[#0F3D2E]/10 border border-[#0F3D2E]/30 text-[#0F3D2E] flex items-center justify-center shrink-0">
                  <Check className="w-4 h-4" />
                </span>
                <div className="space-y-2">
                  <h3 className="font-display text-2xl font-medium text-[#171916]">
                    Meeting Request Confirmed
                  </h3>
                  <p className="text-sm text-[#524F48] leading-relaxed">
                    Thank you. Senior advisor{' '}
                    <span className="font-medium text-[#171916]">
                      {confirmation.assignedAdvisor}
                    </span>{' '}
                    will reach out within {confirmation.slaMinutes} minutes to confirm your
                    appointment details.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#E7E4DC] text-xs">
                <div>
                  <div className="text-[#64615A]">Reference</div>
                  <div className="font-mono font-medium text-[#9A7B4F] mt-1 tabular-nums">
                    {confirmation.leadNumber}
                  </div>
                </div>
                <div>
                  <div className="text-[#64615A]">Format &amp; Desk</div>
                  <div className="font-medium text-[#171916] mt-1">
                    {confirmation.formatLabel} · {confirmation.market}
                  </div>
                </div>
                <div>
                  <div className="text-[#64615A]">Preferred Slot</div>
                  <div className="font-medium text-[#171916] mt-1 tabular-nums">
                    {confirmation.dateLabel}, {confirmation.timeSlot}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-xs font-medium text-[#0F3D2E] hover:text-[#9A7B4F] transition-colors cursor-pointer"
                >
                  Schedule another meeting →
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[42px] px-5 py-2 rounded-sm bg-[#0F3D2E] hover:bg-[#0A2E22] text-[#FAF9F6] text-sm font-medium transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <p className="text-sm text-[#524F48] leading-relaxed">
                Arrange a private one-on-one consultation with our senior sales advisors for
                verified estates across Uttarakhand and Delhi NCR.
              </p>

              {/* Meeting Format */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-[#171916]">
                  Meeting Format
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {FORMAT_OPTIONS.map((option) => {
                    const Icon = option.icon;
                    const active = meetingFormat === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setMeetingFormat(option.id)}
                        className={`text-left p-3 rounded-sm border transition-colors cursor-pointer ${
                          active
                            ? 'border-[#0F3D2E] bg-[#0F3D2E]/[0.05] text-[#171916]'
                            : 'border-[#DED9CE] bg-white text-[#524F48] hover:border-[#9A7B4F]'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              active ? 'text-[#0F3D2E]' : 'text-[#9A7B4F]'
                            }`}
                          />
                          <span className="text-xs sm:text-sm font-medium text-[#171916]">
                            {option.label}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#64615A] mt-1 pl-6">
                          {option.sublabel}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Advisory Market Desk */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-[#171916]">
                  Preferred Corridor Desk
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      { id: 'Uttarakhand', label: 'Uttarakhand · Dehradun Desk' },
                      { id: 'Delhi NCR', label: 'Delhi NCR · Gurugram Desk' },
                    ] as const
                  ).map((desk) => {
                    const active = market === desk.id;
                    return (
                      <button
                        key={desk.id}
                        type="button"
                        onClick={() => setMarket(desk.id)}
                        className={`min-h-[42px] px-3.5 py-2 rounded-sm border text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-[#0F3D2E] bg-[#0F3D2E] text-[#FAF9F6]'
                            : 'border-[#DED9CE] bg-white text-[#171916] hover:border-[#9A7B4F]'
                        }`}
                      >
                        {desk.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Date & Time Slot */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                <div className="sm:col-span-5 space-y-1.5">
                  <label
                    htmlFor="meeting-date"
                    className="flex items-center gap-1.5 text-xs font-medium text-[#171916]"
                  >
                    <Calendar className="w-3.5 h-3.5 text-[#9A7B4F]" />
                    <span>Preferred Date</span>
                  </label>
                  <input
                    id="meeting-date"
                    type="date"
                    min={minDate}
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    required
                    className="w-full min-h-[42px] px-3 py-2 rounded-sm border border-[#DED9CE] bg-white text-sm text-[#171916] focus:outline-none focus:border-[#0F3D2E] tabular-nums"
                  />
                </div>

                <div className="sm:col-span-7 space-y-1.5">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-[#171916]">
                    <Clock className="w-3.5 h-3.5 text-[#9A7B4F]" />
                    <span>Time Slot (IST)</span>
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                    {TIME_SLOTS.map((slot) => {
                      const active = timeSlot === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setTimeSlot(slot)}
                          className={`min-h-[42px] px-2 py-1.5 rounded-sm border text-xs font-medium transition-colors whitespace-nowrap tabular-nums cursor-pointer ${
                            active
                              ? 'border-[#0F3D2E] bg-[#0F3D2E]/[0.08] text-[#0F3D2E]'
                              : 'border-[#DED9CE] bg-white text-[#524F48] hover:border-[#9A7B4F]'
                          }`}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Contact Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="meeting-name"
                    className="block text-xs font-medium text-[#171916]"
                  >
                    Full Name <span className="text-[#9A7B4F]">*</span>
                  </label>
                  <input
                    id="meeting-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Vikramaditya Rawat"
                    autoComplete="name"
                    required
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-sm border border-[#DED9CE] bg-white text-sm text-[#171916] placeholder:text-[#9A958C] focus:outline-none focus:border-[#0F3D2E]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="meeting-mobile"
                    className="block text-xs font-medium text-[#171916]"
                  >
                    Indian Mobile Number <span className="text-[#9A7B4F]">*</span>
                  </label>
                  <input
                    id="meeting-mobile"
                    type="tel"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="+91 98XXX XXXXX"
                    autoComplete="tel"
                    required
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-sm border border-[#DED9CE] bg-white text-sm text-[#171916] placeholder:text-[#9A958C] focus:outline-none focus:border-[#0F3D2E] tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="meeting-email"
                    className="block text-xs font-medium text-[#171916]"
                  >
                    Email Address <span className="text-[#64615A] font-normal">(Optional)</span>
                  </label>
                  <input
                    id="meeting-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@domain.com"
                    autoComplete="email"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-sm border border-[#DED9CE] bg-white text-sm text-[#171916] placeholder:text-[#9A958C] focus:outline-none focus:border-[#0F3D2E]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="meeting-notes"
                    className="block text-xs font-medium text-[#171916]"
                  >
                    Focus / Brief <span className="text-[#64615A] font-normal">(Optional)</span>
                  </label>
                  <input
                    id="meeting-notes"
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Dehradun hillside villa or DLF Camellias"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-sm border border-[#DED9CE] bg-white text-sm text-[#171916] placeholder:text-[#9A958C] focus:outline-none focus:border-[#0F3D2E]"
                  />
                </div>
              </div>

              {/* DPDP Consent */}
              <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded-sm border-[#DED9CE] text-[#0F3D2E] focus:ring-[#0F3D2E] shrink-0"
                />
                <span className="text-xs text-[#64615A] leading-relaxed">
                  I consent to Aaranya Realty contacting me by phone or WhatsApp solely to confirm
                  and coordinate this private meeting (DPDP Privacy Notice).
                </span>
              </label>

              {errorMsg && (
                <div
                  role="alert"
                  className="text-xs text-[#8B2635] bg-[#8B2635]/[0.06] border border-[#8B2635]/20 rounded-sm px-3.5 py-2.5"
                >
                  {errorMsg}
                </div>
              )}

              {/* Submit Footer */}
              <div className="pt-2 border-t border-[#E7E4DC] flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
                <span className="text-xs text-[#64615A]">
                  Outright Sales Only · 10-Minute Desk Confirmation
                </span>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-sm bg-[#0F3D2E] hover:bg-[#0A2E22] disabled:opacity-60 text-[#FAF9F6] text-sm font-medium tracking-wide transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C7A977]"
                >
                  <Calendar className="w-4 h-4 shrink-0" />
                  <span>{submitting ? 'Confirming Request...' : 'Confirm Meeting Request'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
