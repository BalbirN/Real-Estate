export interface BreadcrumbItem {
  label: string;
  onClick?: () => void;
}

interface BreadcrumbNavProps {
  items: BreadcrumbItem[];
  trailingMeta?: string;
}

export function BreadcrumbNav({ items, trailingMeta }: BreadcrumbNavProps) {
  if (items.length === 0) return null;

  return (
    <div className="bg-[#FAF9F6] border-b border-[#EAE6DD]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
        <nav aria-label="Breadcrumb" className="min-w-0">
          <ol className="flex items-center flex-wrap gap-y-1 text-xs">
            {items.map((item, idx) => {
              const isLast = idx === items.length - 1;
              return (
                <li key={`${item.label}-${idx}`} className="inline-flex items-center min-w-0">
                  {idx > 0 && (
                    <span
                      aria-hidden="true"
                      className="mx-2.5 text-[#C7A977]/80 select-none font-light"
                    >
                      /
                    </span>
                  )}

                  {isLast || !item.onClick ? (
                    <span
                      aria-current={isLast ? 'page' : undefined}
                      className="text-[#171916] font-medium truncate max-w-[220px] sm:max-w-[360px] md:max-w-[480px]"
                    >
                      {item.label}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={item.onClick}
                      className="text-[#64615A] hover:text-[#0F3D2E] hover:underline underline-offset-4 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D2E]"
                    >
                      {item.label}
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>

        {trailingMeta && (
          <span className="hidden sm:inline font-mono text-[11px] text-[#9A7B4F] tabular-nums whitespace-nowrap shrink-0">
            {trailingMeta}
          </span>
        )}
      </div>
    </div>
  );
}
