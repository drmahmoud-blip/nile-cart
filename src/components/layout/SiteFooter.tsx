import React from 'react';
import { Link } from 'react-router-dom';
import { STORE_CONFIG } from '../../config/store';
import { useStore } from '../../app/providers/StoreProvider';

export const SiteFooter: React.FC = () => {
  const { categories, user } = useStore();

  return (
    <footer className="bg-[#131F2A] text-slate-200 mt-12 border-t border-[#263746]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-8 border-b border-white/10">
          <div className="space-y-2.5">
            <div className="font-display font-extrabold text-xl text-white">
              {STORE_CONFIG.name}
              <span className="text-[#F7C948]">.eg</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{STORE_CONFIG.tagline}</p>
            <p className="text-xs text-slate-300 leading-relaxed text-left" dir="rtl">
              {STORE_CONFIG.arabicTagline}
            </p>
          </div>

          <div>
            <h3 className="font-display font-bold text-sm text-white mb-3">Departments</h3>
            <ul className="space-y-1.5 text-xs">
              {categories.slice(0, 5).map((cat) => (
                <li key={cat.id}>
                  <Link to={`/category/${cat.slug}`} className="text-slate-300 hover:text-[#F7C948]">
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display font-bold text-sm text-white mb-3">Shopping &amp; Account</h3>
            <ul className="space-y-1.5 text-xs">
              <li>
                <Link to="/search?deals=1" className="text-slate-300 hover:text-[#F7C948]">
                  Featured Deals
                </Link>
              </li>
              <li>
                <Link to="/cart" className="text-slate-300 hover:text-[#F7C948]">
                  Shopping Cart
                </Link>
              </li>
              <li>
                <Link to={user ? '/account' : '/auth'} className="text-slate-300 hover:text-[#F7C948]">
                  {user ? 'My Account & Orders' : 'Sign In / Register'}
                </Link>
              </li>
              <li>
                <Link
                  to={user?.role === 'admin' ? '/admin' : '/auth?tab=admin'}
                  className="text-slate-300 hover:text-[#F7C948]"
                >
                  Admin Store Console
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="font-display font-bold text-sm text-white">Demo Disclosure</h3>
            <p className="text-xs text-slate-300 leading-relaxed">{STORE_CONFIG.demoNotice}</p>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <span>&copy; {new Date().getFullYear()} {STORE_CONFIG.fullName}</span>
          <span>Egyptian Electronics Storefront · All prices in EGP</span>
        </div>
      </div>
    </footer>
  );
};
