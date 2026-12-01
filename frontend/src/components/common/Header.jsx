import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Bell, Search, LogOut, User, Shield, CheckCircle, ChevronDown, Award, Menu, X } from 'lucide-react';
import API from '../../services/api';

export const Header = ({ onToggleMobileMenu, isMobileMenuOpen }) => {
  const { user, logout } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    fetchNotifications();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifMenu(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await API.get('/notifications/index.php');
      if (res.data.success) {
        setNotifications(res.data.data);
      }
    } catch (e) {
      console.error("Notifications fetch error", e);
    }
  };

  const markNotifRead = async () => {
    try {
      await API.post('/notifications/index.php');
      setNotifications(prev => prev.map(n => ({ ...n, is_read: 1 })));
    } catch (e) {}
  };

  const roleColors = {
    admin: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    staff: 'bg-blue-100 text-blue-800 border-blue-200',
    college: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    trainer: 'bg-amber-100 text-amber-800 border-amber-200',
    student: 'bg-purple-100 text-purple-800 border-purple-200',
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between shadow-xs h-[57px]">
      {/* Left: Mobile Hamburger & Branding & Role Title */}
      <div className="flex items-center gap-2 sm:gap-4 min-w-0">
        {/* Mobile Hamburger Toggle Button */}
        <button
          onClick={onToggleMobileMenu}
          className="p-2 -ml-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl md:hidden transition active:scale-95 cursor-pointer shrink-0"
          aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
          title={isMobileMenuOpen ? "Close navigation" : "Open navigation"}
        >
          {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold text-base sm:text-lg shadow-sm shrink-0">
            P
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-slate-800 text-sm sm:text-base leading-tight truncate">Placement Portal</h1>
            <p className="text-[10px] sm:text-xs text-slate-500 hidden sm:block truncate">Student & Career Management</p>
          </div>
        </div>

        <span className={`hidden md:inline-flex px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase border whitespace-nowrap shrink-0 ${roleColors[user?.role] || 'bg-slate-100 text-slate-700'}`}>
          {user?.role === 'staff' ? 'Staff Sub-Admin' : user?.role}
        </span>
      </div>

      {/* Right Actions: Notifications & User Profile */}
      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        {/* Notifications Dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => { setShowNotifMenu(!showNotifMenu); if (!showNotifMenu) markNotifRead(); }}
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition relative cursor-pointer active:scale-95"
            aria-label="Notifications"
          >
            <Bell size={20} />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-rose-500 rounded-full ring-2 ring-white animate-pulse" />
            )}
          </button>

          {showNotifMenu && (
            <div className="fixed sm:absolute top-[58px] sm:top-auto right-2 sm:right-0 mt-2 w-[calc(100vw-1rem)] sm:w-80 max-w-sm bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in slide-in-from-top-2">
              <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-semibold text-sm text-slate-800">Notifications</h3>
                <span className="text-xs text-blue-600 font-medium">Recent Activity</span>
              </div>
              <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <p className="p-4 text-xs text-slate-400 text-center">No notifications right now.</p>
                ) : (
                  notifications.map((n, i) => (
                    <div key={i} className="p-3 hover:bg-slate-50 transition">
                      <p className="text-xs font-semibold text-slate-800">{n.title}</p>
                      <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                      <span className="text-[10px] text-slate-400 mt-1 block">{n.created_at}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile Dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="flex items-center gap-2 p-1 sm:p-1.5 rounded-xl hover:bg-slate-100 transition border border-slate-200 cursor-pointer active:scale-95"
          >
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-xs shrink-0">
              {user?.full_name?.charAt(0) || user?.unique_id?.charAt(0) || 'U'}
            </div>
            <div className="text-left hidden md:block">
              <p className="text-xs font-bold text-slate-800 leading-tight">{user?.full_name || user?.unique_id}</p>
              <p className="text-[10px] font-mono text-slate-500">{user?.unique_id}</p>
            </div>
            <ChevronDown size={14} className="text-slate-400" />
          </button>

          {showProfileMenu && (
            <div className="fixed sm:absolute top-[58px] sm:top-auto right-2 sm:right-0 mt-2 w-60 max-w-[calc(100vw-1rem)] bg-white rounded-2xl shadow-xl border border-slate-200 py-1.5 z-50 animate-in fade-in slide-in-from-top-2">
              <div className="px-4 py-2.5 border-b border-slate-100">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs font-bold text-slate-800 truncate">{user?.full_name || 'User'}</p>
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-semibold uppercase border ${roleColors[user?.role] || 'bg-slate-100 text-slate-700'}`}>
                    {user?.role}
                  </span>
                </div>
                {user?.email && <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>}
                <p className="text-[10px] text-blue-600 font-mono mt-0.5">ID: {user?.unique_id}</p>
              </div>
              <button
                onClick={logout}
                className="w-full text-left px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2 font-medium transition cursor-pointer"
              >
                <LogOut size={14} /> Log Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
