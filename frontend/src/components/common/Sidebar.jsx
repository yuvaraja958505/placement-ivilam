import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard, GitFork, Users, Building2, UserCheck, GraduationCap,
  Briefcase, Compass, FileCheck, BarChart3, Activity, ShieldCheck, UserPlus,
  ChevronDown, ChevronRight, Wallet, Mail, FileText, LogOut, MessageSquare, FileSpreadsheet, X
} from 'lucide-react';

export const Sidebar = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const role = user?.role || 'student';
  const [openMenus, setOpenMenus] = useState({});

  const roleColors = {
    admin: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    staff: 'bg-blue-100 text-blue-800 border-blue-200',
    college: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    trainer: 'bg-amber-100 text-amber-800 border-amber-200',
    student: 'bg-purple-100 text-purple-800 border-purple-200',
  };

  const handleLinkClick = () => {
    if (onClose) onClose();
  };

  const toggleSubmenu = (menuName) => {
    setOpenMenus(prev => ({ ...prev, [menuName]: !prev[menuName] }));
  };

  const menusByRole = {
    admin: [
      { name: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
      { name: 'Organization Hierarchy', path: '/admin/hierarchy', icon: GitFork },
      { name: 'Staff Management', path: '/admin/staff', icon: Users },
      { name: 'Colleges / Vendors', path: '/admin/colleges', icon: Building2 },
      { name: 'Trainers', path: '/admin/trainers', icon: UserCheck },
      { name: 'Students', path: '/admin/students', icon: GraduationCap },
      { name: 'Import Excel', path: '/admin/import-excel', icon: FileSpreadsheet },
      { name: 'Placement Drives', path: '/admin/placements', icon: Briefcase },
      { name: 'Career Pathways', path: '/admin/careers', icon: Compass },
      { name: 'KYC Document Center', path: '/admin/kyc', icon: FileCheck },
      { 
        name: 'Forms', 
        icon: FileText,
        children: [
          { name: 'Student Feedbacks', path: '/admin/feedbacks', icon: MessageSquare },
          { name: 'Student Counselling', path: '/admin/counselling', icon: UserCheck },
        ]
      },
      { name: 'Analytics & Reports', path: '/admin/reports', icon: BarChart3 },
      { name: 'System Activity Logs', path: '/admin/activity-logs', icon: Activity },
    ],
    staff: [
      { name: 'Dashboard', path: '/staff/dashboard', icon: LayoutDashboard },
      { name: 'My Assigned Colleges', path: '/staff/colleges', icon: Building2 },
      { name: 'Trainers', path: '/staff/trainers', icon: UserCheck },
      { name: 'Students', path: '/staff/students', icon: GraduationCap },
      { name: 'Placement Drives', path: '/staff/placements', icon: Briefcase },
      { name: 'KYC Monitoring', path: '/staff/kyc', icon: FileCheck },
      { 
        name: 'Forms', 
        icon: FileText,
        children: [
          { name: 'Student Feedbacks', path: '/staff/feedbacks', icon: MessageSquare },
          { name: 'Student Counselling', path: '/staff/counselling', icon: UserCheck },
        ]
      },
      { name: 'Placement Reports', path: '/staff/reports', icon: BarChart3 },
    ],
    college: [
      { name: 'Dashboard', path: '/college/dashboard', icon: LayoutDashboard },
      { name: 'My Trainers', path: '/college/trainers', icon: UserCheck },
      { name: 'My Students', path: '/college/students', icon: GraduationCap },
      { name: 'Placement Drives', path: '/college/placements', icon: Briefcase },
      { name: 'KYC Documents', path: '/college/kyc', icon: FileCheck },
      { 
        name: 'Forms', 
        icon: FileText,
        children: [
          { name: 'Student Feedbacks', path: '/college/feedbacks', icon: MessageSquare },
          { name: 'Student Counselling', path: '/college/counselling', icon: UserCheck },
        ]
      },
      { name: 'Campus Reports', path: '/college/reports', icon: BarChart3 },
    ],
    trainer: [
      { name: 'Dashboard', path: '/trainer/dashboard', icon: LayoutDashboard },
      { 
        name: 'My Profile', 
        icon: GraduationCap,
        children: [
          { name: 'Profile Details', path: '/trainer/profile' },
          { name: 'KYC Details', path: '/trainer/kyc' },
        ]
      },
      { name: 'My Students', path: '/trainer/students', icon: GraduationCap },
      { 
        name: 'Forms', 
        icon: FileText,
        children: [
          { name: 'Student Feedbacks', path: '/trainer/feedbacks', icon: MessageSquare },
          { name: 'Student Counselling', path: '/trainer/counselling', icon: UserCheck },
        ]
      },
      { name: 'Placement Drives', path: '/trainer/placements', icon: Briefcase },
      { name: 'Career Guidance', path: '/trainer/careers', icon: Compass },
    ],
    student: [
      { name: 'Dashboard', path: '/student/dashboard', icon: LayoutDashboard },
      { 
        name: 'My Profile', 
        icon: GraduationCap,
        children: [
          { name: 'Profile Details', path: '/student/profile' },
          { name: 'KYC Details', path: '/student/kyc' },
          { name: 'Password Update', path: '/student/password' },
        ]
      },
      { 
        name: 'Forms', 
        icon: FileText,
        children: [
          { name: 'Student Feedbacks', path: '/student/forms/feedback', icon: MessageSquare },
          { name: 'Student Counselling', path: '/student/forms/counselling', icon: UserCheck },
        ]
      },
      { name: 'College Directory', path: '/student/colleges', icon: Building2 },
      { name: 'Wallet History', path: '/student/wallet', icon: Wallet },
      { name: 'Mail System', path: '/student/mail', icon: Mail },
      { name: 'Placement Drives', path: '/student/placements', icon: Briefcase },
      { name: 'Career Mapping', path: '/student/careers', icon: Compass },
    ]
  };

  const navItems = menusByRole[role] || menusByRole.student;

  return (
    <>
      {/* Mobile Drawer Backdrop Overlay */}
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-40 transition-opacity duration-300 md:hidden ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden="true"
      />

      {/* Main Sidebar Element */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 md:w-64 bg-white text-slate-800 flex flex-col justify-between p-4 shadow-2xl md:shadow-xs select-none border-r border-slate-200 md:static md:top-[57px] md:h-[calc(100vh-57px)] md:z-20 md:translate-x-0 transition-transform duration-300 ease-in-out shrink-0 overflow-y-auto ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div>
          {/* Mobile Drawer Header with Close Button (Visible on mobile only) */}
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 md:hidden">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold text-base shadow-sm">
                P
              </div>
              <div>
                <h2 className="font-bold text-slate-800 text-sm leading-tight">Placement Portal</h2>
                <span className={`inline-block px-2 py-0.5 mt-0.5 rounded-full text-[9px] font-semibold uppercase border ${roleColors[role] || 'bg-slate-100 text-slate-700'}`}>
                  {role === 'staff' ? 'Staff Sub-Admin' : role}
                </span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer active:scale-95"
              aria-label="Close navigation"
            >
              <X size={20} />
            </button>
          </div>

          <div className="px-3 py-2 text-[10px] font-extrabold tracking-widest text-slate-400 uppercase border-b border-slate-100 mb-2">
            Navigation Menu
          </div>
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              if (item.children) {
                const isChildActive = item.children.some(c => location.pathname === c.path);
                const isMenuOpen = openMenus[item.name] !== undefined ? openMenus[item.name] : isChildActive;

                return (
                  <div key={item.name} className="space-y-1">
                    <button
                      onClick={() => toggleSubmenu(item.name)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer ${
                        isChildActive 
                          ? 'text-blue-600 font-bold bg-blue-50 border border-blue-200/80 shadow-xs' 
                          : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon size={16} className={isChildActive ? 'text-blue-600' : 'text-slate-500'} />
                        <span>{item.name}</span>
                      </div>
                      {isMenuOpen ? <ChevronDown size={14} className="text-slate-400" /> : <ChevronRight size={14} className="text-slate-400" />}
                    </button>

                    {isMenuOpen && (
                      <div className="pl-3 space-y-1 border-l-2 border-slate-200 ml-4 my-1.5">
                        {item.children.map((child) => {
                          const ChildIcon = child.icon;
                          return (
                            <NavLink
                              key={child.name + child.path}
                              to={child.path}
                              onClick={handleLinkClick}
                              className={({ isActive }) =>
                                `flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all duration-200 ${
                                  isActive
                                    ? 'bg-blue-600 text-white shadow-xs font-bold transform translate-x-0.5'
                                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                                }`
                              }
                            >
                              {ChildIcon && <ChildIcon size={15} className={location.pathname === child.path ? 'text-white' : 'text-slate-500'} />}
                              <span>{child.name}</span>
                            </NavLink>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={handleLinkClick}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-xs font-bold border border-blue-500/20'
                        : 'hover:bg-slate-100 hover:text-slate-900 text-slate-700'
                    }`
                  }
                >
                  <Icon size={16} className={location.pathname === item.path ? 'text-white' : 'text-slate-500'} />
                  <span>{item.name}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 pt-4 border-t border-slate-100">
          <button
            onClick={() => {
              handleLinkClick();
              logout();
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition-all border border-rose-200 cursor-pointer active:scale-95"
          >
            <LogOut size={16} />
            <span>Logout</span>
          </button>

          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-xs">
            <div className="flex items-center gap-2 text-blue-600 font-bold">
              <ShieldCheck size={16} />
              <span>Role Restricted</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
              Access is scoped to <span className="text-slate-800 font-bold uppercase">{role}</span> permissions.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
};
