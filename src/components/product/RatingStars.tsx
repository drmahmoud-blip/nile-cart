import React from 'react';
import { Star } from 'lucide-react';

export const RatingStars: React.FC<{
  rating?: number;
  reviewCount?: number;
}> = ({ rating, reviewCount }) => {
  if (typeof rating !== 'number') return null;
  const full = Math.floor(rating);
  const hasHalf = rating - full >= 0.3;

  return (
    <div className="flex items-center gap-1.5 text-xs text-[#565959]">
      <div className="flex items-center" aria-label={`Rated ${rating.toFixed(1)} out of 5`}>
        {[1, 2, 3, 4, 5].map((n) => {
          const filled = n <= full || (n === full + 1 && hasHalf);
          return (
            <Star
              key={n}
              className={`w-3.5 h-3.5 ${
                filled ? 'fill-[#F7C948] text-[#D99B00]' : 'text-slate-300'
              }`}
              aria-hidden="true"
            />
          );
        })}
      </div>
      <span className="font-medium text-[#17212B] tabular-nums">{rating.toFixed(1)}</span>
      {typeof reviewCount === 'number' && (
        <span className="tabular-nums">({reviewCount})</span>
      )}
    </div>
  );
};
