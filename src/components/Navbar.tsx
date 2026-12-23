import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingCart,
  Smartphone,
  User as UserIcon,
  ShieldCheck,
  LogOut,
  Package,
  Search,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

const QUICK_SUGGESTIONS = ['iPhone 16', 'Galaxy S25', 'Xiaomi 15', 'Vivo X200', 'Realme GT 7'];

export function Navbar() {
  const { user, logout } = useAuth();
  const { totalCount } = useCart();
  const navigate = useNavigate();
  const [searchText, setSearchText] = useState('');
  const [showSuggest, setShowSuggest] = useState(false);

  const isAdmin = user?.role === 'admin';

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggest(false);
    navigate(searchText.trim() ? `/?q=${encodeURIComponent(searchText.trim())}` : '/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md shadow-xs">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5 font-bold text-slate-900 shrink-0">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
            <Smartphone className="h-5 w-5" />
          </div>
          <span className="text-lg tracking-tight">
            Vuong<span className="text-blue-600">Mobile</span>
          </span>
        </Link>

        {/* Big Search Bar with quick suggestions */}
        <div className="relative hidden flex-1 max-w-md md:block">
          <form onSubmit={handleSearch} className="relative">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchText}
              onFocus={() => setShowSuggest(true)}
              onBlur={() => setTimeout(() => setShowSuggest(false), 180)}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Bạn muốn tìm điện thoại gì hôm nay?"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-20 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Tìm
            </button>
          </form>
          {showSuggest && (
            <div className="absolute left-0 right-0 top-full mt-1.5 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
              <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Tìm kiếm phổ biến
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_SUGGESTIONS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onMouseDown={() => {
                      setSearchText(item);
                      setShowSuggest(false);
                      navigate(`/?q=${encodeURIComponent(item)}`);
                    }}
                    className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-600"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <nav className="hidden items-center gap-4 text-xs font-semibold text-slate-600 xl:flex">
          {['apple', 'samsung', 'xiaomi', 'oppo', 'vivo', 'realme'].map((b) => (
            <Link
              key={b}
              to={`/?brand=${b}`}
              className="uppercase tracking-wide hover:text-blue-600 transition-colors"
            >
              {b}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          {/* Hide Cart completely for Admin */}
          {!isAdmin && (
            <Link
              to="/cart"
              className="relative flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <ShoppingCart className="h-4 w-4 text-blue-600" />
              <span className="hidden sm:inline">Giỏ hàng</span>
              {totalCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 text-xs font-bold text-white">
                  {totalCount}
                </span>
              )}
            </Link>
          )}

          {user ? (
            <div className="flex items-center gap-2">
              {isAdmin ? (
                <Link
                  to="/admin"
                  className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-sm font-bold text-white hover:bg-amber-600 transition-colors shadow-xs"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>Bảng quản trị</span>
                </Link>
              ) : (
                <Link
                  to="/orders"
                  className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  title="Đơn hàng của tôi"
                >
                  <Package className="h-4 w-4 text-slate-600" />
                  <span className="hidden sm:inline">Đơn hàng</span>
                </Link>
              )}

              <Link
                to="/profile"
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <UserIcon className="h-4 w-4" />
                <span className="hidden lg:inline max-w-28 truncate">{user.full_name}</span>
              </Link>
              <button
                onClick={handleLogout}
                className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
                title="Đăng xuất"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Đăng nhập
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors shadow-sm"
              >
                Đăng ký
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
