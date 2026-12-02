import React from 'react';
import { X } from 'lucide-react';
import type { Brand, Category, FilterState } from '../../types/commerce';

type FilterSidebarProps = {
  categories: Category[];
  brands: Brand[];
  filters: FilterState;
  attributeOptions: Record<string, string[]>;
  hideCategoryFilter?: boolean;
  onChange: (next: FilterState) => void;
  onClearAll: () => void;
};

export const FilterSidebar: React.FC<FilterSidebarProps> = ({
  categories,
  brands,
  filters,
  attributeOptions,
  hideCategoryFilter = false,
  onChange,
  onClearAll,
}) => {
  const toggleBrand = (brandId: string) => {
    const exists = filters.brandIds.includes(brandId);
    onChange({
      ...filters,
      brandIds: exists
        ? filters.brandIds.filter((id) => id !== brandId)
        : [...filters.brandIds, brandId],
    });
  };

  const toggleAttr = (key: string, val: string) => {
    const current = filters.attributes[key] ?? [];
    const exists = current.includes(val);
    const nextArr = exists ? current.filter((v) => v !== val) : [...current, val];
    const nextAttrs = { ...filters.attributes };
    if (nextArr.length === 0) {
      delete nextAttrs[key];
    } else {
      nextAttrs[key] = nextArr;
    }
    onChange({ ...filters, attributes: nextAttrs });
  };

  return (
    <div className="space-y-5 text-sm text-[#17212B]">
      <div className="flex items-center justify-between border-b border-[#D5D9D9] pb-2.5">
        <h2 className="font-display font-bold text-base">Filters</h2>
        <button
          type="button"
          onClick={onClearAll}
          className="text-xs font-medium text-[#1676A8] hover:underline whitespace-nowrap"
        >
          Clear all
        </button>
      </div>

      {!hideCategoryFilter && (
        <fieldset className="space-y-2">
          <legend className="font-semibold text-xs text-[#565959] mb-1.5">Department</legend>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => onChange({ ...filters, categoryId: undefined })}
              className={`block w-full text-left py-1 px-2 rounded text-xs ${
                !filters.categoryId ? 'font-bold bg-slate-100 text-[#17212B]' : 'text-[#565959] hover:text-[#17212B]'
              }`}
            >
              All Electronics
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onChange({ ...filters, categoryId: cat.id })}
                className={`block w-full text-left py-1 px-2 rounded text-xs ${
                  filters.categoryId === cat.id
                    ? 'font-bold bg-slate-100 text-[#17212B]'
                    : 'text-[#565959] hover:text-[#17212B]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset className="space-y-2 border-t border-[#EAEDED] pt-4">
        <legend className="font-semibold text-xs text-[#565959] mb-1">Brand</legend>
        <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
          {brands.map((b) => (
            <label key={b.id} className="flex items-center gap-2 text-xs cursor-pointer py-0.5">
              <input
                type="checkbox"
                checked={filters.brandIds.includes(b.id)}
                onChange={() => toggleBrand(b.id)}
                className="rounded border-[#D5D9D9] text-[#1676A8] focus:ring-[#1676A8]"
              />
              <span>{b.name}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-2 border-t border-[#EAEDED] pt-4">
        <legend className="font-semibold text-xs text-[#565959] mb-1">Price Range (EGP)</legend>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="filter-min-price" className="sr-only">
              Minimum price EGP
            </label>
            <input
              id="filter-min-price"
              type="number"
              min={0}
              placeholder="Min"
              value={filters.minPrice ?? ''}
              onChange={(e) =>
                onChange({
                  ...filters,
                  minPrice: e.target.value ? Math.max(0, Number(e.target.value)) : undefined,
                })
              }
              className="w-full px-2.5 py-1.5 text-xs border border-[#D5D9D9] rounded bg-white tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="filter-max-price" className="sr-only">
              Maximum price EGP
            </label>
            <input
              id="filter-max-price"
              type="number"
              min={0}
              placeholder="Max"
              value={filters.maxPrice ?? ''}
              onChange={(e) =>
                onChange({
                  ...filters,
                  maxPrice: e.target.value ? Math.max(0, Number(e.target.value)) : undefined,
                })
              }
              className="w-full px-2.5 py-1.5 text-xs border border-[#D5D9D9] rounded bg-white tabular-nums"
            />
          </div>
        </div>
      </fieldset>

      <fieldset className="space-y-1.5 border-t border-[#EAEDED] pt-4">
        <legend className="font-semibold text-xs text-[#565959] mb-1">Minimum Rating</legend>
        {[4.5, 4.0, 3.5].map((r) => (
          <label key={r} className="flex items-center gap-2 text-xs cursor-pointer py-0.5">
            <input
              type="radio"
              name="min-rating"
              checked={filters.minRating === r}
              onChange={() => onChange({ ...filters, minRating: r })}
            />
            <span>{r.toFixed(1)} stars &amp; up</span>
          </label>
        ))}
        {filters.minRating && (
          <button
            type="button"
            onClick={() => onChange({ ...filters, minRating: undefined })}
            className="text-xs text-[#1676A8] hover:underline"
          >
            Any rating
          </button>
        )}
      </fieldset>

      <div className="border-t border-[#EAEDED] pt-4">
        <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
          <input
            type="checkbox"
            checked={filters.inStockOnly}
            onChange={(e) => onChange({ ...filters, inStockOnly: e.target.checked })}
            className="rounded border-[#D5D9D9]"
          />
          <span>In stock only</span>
        </label>
      </div>

      {Object.entries(attributeOptions).map(([attrKey, values]) => (
        <fieldset key={attrKey} className="space-y-1.5 border-t border-[#EAEDED] pt-4">
          <legend className="font-semibold text-xs text-[#565959] mb-1">{attrKey}</legend>
          <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
            {values.map((val) => {
              const checked = (filters.attributes[attrKey] ?? []).includes(val);
              return (
                <label key={val} className="flex items-center gap-2 text-xs cursor-pointer py-0.5">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleAttr(attrKey, val)}
                  />
                  <span>{val}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
};

export const FilterDrawer: React.FC<
  FilterSidebarProps & { open: boolean; onClose: () => void }
> = ({ open, onClose, ...props }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Filter products">
      <div className="fixed inset-0 bg-black/45" onClick={onClose} />
      <div className="relative z-10 w-80 max-w-[85vw] bg-white h-full overflow-y-auto p-5 shadow-xl flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <span className="font-display font-bold text-base">Refine Results</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filter drawer"
            className="p-2 rounded-md hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1">
          <FilterSidebar {...props} />
        </div>
        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full py-2.5 bg-[#F7C948] hover:bg-[#E8B72E] text-[#17212B] font-semibold rounded-md text-sm"
        >
          Show Results
        </button>
      </div>
    </div>
  );
};
