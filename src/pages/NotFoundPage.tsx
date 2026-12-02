import React from 'react';
import { Link } from 'react-router-dom';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
      <h1 className="font-display font-extrabold text-3xl text-[#17212B]">Page Not Found</h1>
      <p className="text-sm text-[#565959]">
        The page you requested could not be found on NileCart.
      </p>
      <Link
        to="/"
        className="inline-block px-5 py-2.5 bg-[#F7C948] hover:bg-[#E8B72E] text-[#17212B] font-semibold text-sm rounded-md"
      >
        Back to Storefront
      </Link>
    </div>
  );
};
