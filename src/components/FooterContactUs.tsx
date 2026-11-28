import { Mail, MapPin, Phone } from 'lucide-react';

export interface FooterContactUsProps {
  officeLocations?: string[];
  email?: string;
  phoneDisplay?: string;
  phoneHref?: string;
  hoursNote?: string;
}

const DEFAULT_OFFICES = [
  'Rajpur Road, Dehradun — 248009',
  'Golf Course Ext. Road, Gurugram — 122102',
];

export function FooterContactUs({
  officeLocations = DEFAULT_OFFICES,
  email = 'concierge@aaranyarealty.in',
  phoneDisplay = '+91 98100 00000',
  phoneHref = 'tel:+919810000000',
  hoursNote = 'Mon – Sat · 10:00 AM – 6:30 PM IST',
}: FooterContactUsProps) {
  return (
    <div aria-label="Contact Us" className="space-y-4 text-xs">
      <div className="font-medium text-[#C7A977] tracking-wide">Contact Us</div>

      <address className="not-italic space-y-3.5">
        {/* Office Location Placeholder */}
        <div className="flex items-start gap-2.5">
          <MapPin className="w-3.5 h-3.5 text-[#C7A977]/80 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <div className="text-[11px] text-stone-500">Office Locations</div>
            <div className="text-stone-300 leading-relaxed space-y-0.5">
              {officeLocations.map((loc) => (
                <div key={loc}>{loc}</div>
              ))}
            </div>
          </div>
        </div>

        {/* Professional Email Contact */}
        <div className="flex items-start gap-2.5">
          <Mail className="w-3.5 h-3.5 text-[#C7A977]/80 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-0.5 min-w-0">
            <div className="text-[11px] text-stone-500">Email</div>
            <a
              href={`mailto:${email}`}
              className="block text-stone-200 hover:text-[#E7D7BA] underline-offset-4 hover:underline transition-colors break-all"
            >
              {email}
            </a>
          </div>
        </div>

        {/* Direct Phone Inquiry Link */}
        <div className="flex items-start gap-2.5">
          <Phone className="w-3.5 h-3.5 text-[#C7A977]/80 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-0.5">
            <div className="text-[11px] text-stone-500">Phone Inquiries</div>
            <a
              href={phoneHref}
              className="block font-mono text-stone-200 hover:text-[#E7D7BA] tabular-nums underline-offset-4 hover:underline transition-colors"
            >
              {phoneDisplay}
            </a>
            {hoursNote && <div className="text-[11px] text-stone-500 pt-0.5">{hoursNote}</div>}
          </div>
        </div>
      </address>
    </div>
  );
}
