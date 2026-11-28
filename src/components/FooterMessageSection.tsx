import { Check, Send } from 'lucide-react';
import React, { useState } from 'react';
import { ApiError, apiRequest } from '../lib/api';

interface MessageConfirmation {
  leadCode?: string;
  message: string;
}

export function FooterMessageSection() {
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [preferredChannel, setPreferredChannel] = useState<'whatsapp' | 'phone' | 'email'>('whatsapp');
  const [message, setMessage] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<MessageConfirmation | null>(null);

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
    if (message.trim().length < 5) {
      setErrorMsg('Please share a brief message so our advisory desk can assist you.');
      return;
    }
    if (!consentAccepted) {
      setErrorMsg('Please confirm consent so our desk may respond to your message.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{
        leadCode?: string;
        message?: string;
      }>('/public/enquiries', {
        method: 'POST',
        body: JSON.stringify({
          enquiryType: 'website_enquiry',
          name: name.trim(),
          mobile: mobile.trim(),
          email: email.trim() || undefined,
          message: message.trim(),
          preferredChannel,
          consent: {
            accepted: true,
            purpose: 'respond_to_footer_message',
            channels: Array.from(new Set([preferredChannel, 'phone'])),
            marketingOptIn: false,
          },
          attribution: {
            sourceSection: 'footer_send_message',
          },
        }),
      });

      setConfirmation({
        leadCode: res.leadCode,
        message:
          res.message ||
          'Thank you. Your message has been received by the Aaranya Realty advisory desk.',
      });
      setName('');
      setMobile('');
      setEmail('');
      setMessage('');
      setConsentAccepted(false);
    } catch (err) {
      if (err instanceof ApiError) {
        const fieldDetail = err.fields?.[0]?.reason;
        setErrorMsg(fieldDetail || err.message);
      } else {
        setErrorMsg('Unable to send your message right now. Please try again shortly.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby="send-message-heading"
      className="bg-[#F4F1EA] border-t border-[#E7E4DC]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Editorial Intro Column */}
          <div className="lg:col-span-5 space-y-4">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="w-8 h-px bg-[#9A7B4F]" aria-hidden="true" />
                <span className="text-xs font-medium text-[#9A7B4F]">Direct Advisory Desk</span>
              </div>
              <h2
                id="send-message-heading"
                className="font-display text-3xl sm:text-4xl font-medium text-[#171916] leading-tight headline-balance"
              >
                Send Us a Message
              </h2>
            </div>

            <p className="text-sm text-[#524F48] leading-relaxed max-w-md">
              Whether you are shortlisting a hillside estate in Uttarakhand, evaluating a prime
              Delhi NCR residence, or seeking a private advisory conversation, leave a note and a
              senior advisor will respond directly.
            </p>

            <div className="pt-4 border-t border-[#E2DDD1] flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#64615A]">
              <span>Outright Sales Only</span>
              <span aria-hidden="true">·</span>
              <span>Dehradun &amp; Gurugram Desks</span>
              <span aria-hidden="true">·</span>
              <span>Private &amp; Discreet</span>
            </div>
          </div>

          {/* Minimal Architectural Message Form */}
          <div className="lg:col-span-7">
            {confirmation ? (
              <div className="bg-white border border-[#E7E4DC] rounded-md p-6 sm:p-8 space-y-4">
                <div className="flex items-start gap-3.5">
                  <span className="mt-0.5 w-7 h-7 rounded-full bg-[#0F3D2E]/10 border border-[#0F3D2E]/30 text-[#0F3D2E] flex items-center justify-center shrink-0">
                    <Check className="w-4 h-4" />
                  </span>
                  <div className="space-y-1.5">
                    <h3 className="font-display text-2xl font-medium text-[#171916]">
                      Message Received
                    </h3>
                    <p className="text-sm text-[#524F48] leading-relaxed">{confirmation.message}</p>
                    {confirmation.leadCode && (
                      <p className="text-xs font-mono text-[#9A7B4F] pt-1 tabular-nums">
                        Reference · {confirmation.leadCode}
                      </p>
                    )}
                  </div>
                </div>
                <div className="pl-10">
                  <button
                    type="button"
                    onClick={() => setConfirmation(null)}
                    className="text-xs font-medium text-[#0F3D2E] hover:text-[#9A7B4F] transition-colors cursor-pointer"
                  >
                    Send another message →
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                noValidate
                className="bg-white border border-[#E7E4DC] rounded-md p-6 sm:p-8 space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="footer-msg-name"
                      className="block text-xs font-medium text-[#524F48] mb-1.5"
                    >
                      Full Name <span className="text-[#9A7B4F]">*</span>
                    </label>
                    <input
                      id="footer-msg-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-sm border border-[#DED9CE] bg-[#FAF9F6]/60 text-sm text-[#171916] placeholder:text-[#8E8A81] focus:outline-none focus:border-[#0F3D2E] focus:bg-white transition-colors"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="footer-msg-mobile"
                      className="block text-xs font-medium text-[#524F48] mb-1.5"
                    >
                      Mobile Number <span className="text-[#9A7B4F]">*</span>
                    </label>
                    <input
                      id="footer-msg-mobile"
                      type="tel"
                      required
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="+91 98XXX XXXXX"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-sm border border-[#DED9CE] bg-[#FAF9F6]/60 text-sm text-[#171916] placeholder:text-[#8E8A81] focus:outline-none focus:border-[#0F3D2E] focus:bg-white transition-colors"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="footer-msg-email"
                      className="block text-xs font-medium text-[#524F48] mb-1.5"
                    >
                      Email Address
                    </label>
                    <input
                      id="footer-msg-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@domain.com"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-sm border border-[#DED9CE] bg-[#FAF9F6]/60 text-sm text-[#171916] placeholder:text-[#8E8A81] focus:outline-none focus:border-[#0F3D2E] focus:bg-white transition-colors"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="footer-msg-channel"
                      className="block text-xs font-medium text-[#524F48] mb-1.5"
                    >
                      Preferred Response Channel
                    </label>
                    <select
                      id="footer-msg-channel"
                      value={preferredChannel}
                      onChange={(e) =>
                        setPreferredChannel(e.target.value as 'whatsapp' | 'phone' | 'email')
                      }
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-sm border border-[#DED9CE] bg-[#FAF9F6]/60 text-sm text-[#171916] focus:outline-none focus:border-[#0F3D2E] focus:bg-white transition-colors"
                    >
                      <option value="whatsapp">WhatsApp</option>
                      <option value="phone">Phone Call</option>
                      <option value="email">Email</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="footer-msg-body"
                    className="block text-xs font-medium text-[#524F48] mb-1.5"
                  >
                    Message <span className="text-[#9A7B4F]">*</span>
                  </label>
                  <textarea
                    id="footer-msg-body"
                    rows={3}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your preferred destination, property type, or questions for our advisory team..."
                    className="w-full px-3.5 py-2.5 rounded-sm border border-[#DED9CE] bg-[#FAF9F6]/60 text-sm text-[#171916] placeholder:text-[#8E8A81] focus:outline-none focus:border-[#0F3D2E] focus:bg-white transition-colors resize-y"
                  />
                </div>

                <label className="flex items-start gap-2.5 text-xs text-[#64615A] leading-relaxed cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(e) => setConsentAccepted(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded-sm border-[#C9C3B6] accent-[#0F3D2E] shrink-0 cursor-pointer"
                  />
                  <span>
                    I consent to Aaranya Realty contacting me regarding this message in accordance
                    with the DPDP privacy notice.
                  </span>
                </label>

                {errorMsg && (
                  <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-sm px-3.5 py-2.5">
                    {errorMsg}
                  </p>
                )}

                <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-[#64615A]">
                    Typical response within 1 business day.
                  </span>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-sm bg-[#0F3D2E] hover:bg-[#0A2E22] disabled:opacity-60 text-white text-sm font-medium tracking-wide transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>{submitting ? 'Sending…' : 'Send Message'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
