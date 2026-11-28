export interface ClientTestimonial {
  id: string;
  quote: string;
  clientName: string;
  acquisitionDetail: string;
  location: string;
}

const DEFAULT_TESTIMONIALS: ClientTestimonial[] = [
  {
    id: 'test_dehradun_villa',
    quote:
      'Every title record, Section 143 verification, and site contour detail was laid out clearly before we ever visited Dehradun. It felt less like a brokerage and more like a private architectural advisory.',
    clientName: 'Dr. Siddhartha & Niharika Rawat',
    acquisitionDetail: 'Hillside Stone Villa',
    location: 'Rajpur Road, Dehradun',
  },
  {
    id: 'test_gurugram_residence',
    quote:
      'What set Aaranya Realty apart was quiet precision—no unsolicited calls, verified RERA filings upfront, and seamless coordination right through final sale deed registration.',
    clientName: 'Rajiv & Shalini Mehra',
    acquisitionDetail: 'Park-Facing Residence',
    location: 'Golf Course Ext., Gurugram',
  },
  {
    id: 'test_nri_land',
    quote:
      'Purchasing hill land from overseas requires absolute trust. Their advisors walked our legal counsel through every boundary document and local approval with complete transparency.',
    clientName: 'Anirudh Kulkarni',
    acquisitionDetail: 'NRI Ridge Parcel Acquisition',
    location: 'Mussoorie Foothills, Uttarakhand',
  },
];

export function AboutTestimonialsSection({
  testimonials = DEFAULT_TESTIMONIALS,
}: {
  testimonials?: ClientTestimonial[];
}) {
  return (
    <section
      aria-labelledby="about-testimonials-heading"
      className="space-y-8 border-t border-[#E7E4DC] pt-10"
    >
      <div className="space-y-2.5">
        <div className="flex items-center gap-3">
          <span className="w-8 h-px bg-[#9A7B4F]" aria-hidden="true" />
          <span className="text-[11px] font-medium tracking-[0.14em] text-[#9A7B4F]">
            Client Perspectives
          </span>
        </div>
        <h2
          id="about-testimonials-heading"
          className="font-display text-2xl sm:text-3xl font-medium text-[#171916]"
        >
          Client Testimonials
        </h2>
        <p className="text-sm text-[#64615A] max-w-2xl leading-relaxed">
          Reflections from families and private investors who acquired residences and land through Aaranya Realty.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {testimonials.map((item) => (
          <figure
            key={item.id}
            className="bg-white border border-[#E7E4DC] hover:border-[#C7A977]/70 rounded-sm p-6 sm:p-7 shadow-[0_8px_28px_-12px_rgba(20,21,19,0.08)] flex flex-col justify-between gap-6 transition-colors"
          >
            <div className="space-y-3">
              <span
                aria-hidden="true"
                className="block font-display text-4xl leading-none text-[#C7A977] select-none"
              >
                &ldquo;
              </span>
              <blockquote className="font-display italic text-[19px] sm:text-[21px] leading-[1.52] text-[#171916] font-normal">
                {item.quote}
              </blockquote>
            </div>

            <figcaption className="pt-4 border-t border-[#ECE8DF] space-y-1">
              <div className="text-xs font-semibold text-[#171916] tracking-wide">
                {item.clientName}
              </div>
              <div className="text-[11px] text-[#9A7B4F]">{item.acquisitionDetail}</div>
              <div className="text-[11px] text-[#64615A]">{item.location}</div>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
