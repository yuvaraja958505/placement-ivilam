import React, { useState, useEffect } from 'react';
import API from '../../services/api';
import {
  Users, Building2, UserCheck, GraduationCap, Compass, Briefcase,
  CheckCircle2, Clock, Link2, TrendingUp, AlertCircle, Sparkles
} from 'lucide-react';
import { InviteLinkModal } from '../../components/common/InviteLinkModal';

export const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showInviteModal, setShowInviteModal] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const res = await API.get('/admin/dashboard.php');
      if (res.data.success) {
        setData(res.data.data);
      }
    } catch (e) {
      console.error("Dashboard fetch error", e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-slate-500 text-xs font-semibold">Loading system analytics...</div>;
  }

  const m = data?.metrics || {};

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl mx-auto">
      {/* Top Banner & Quick Actions */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl p-4 sm:p-6 text-white shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="bg-white/20 text-blue-100 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border border-white/20">
            System Administration
          </span>
          <h2 className="text-lg sm:text-xl font-bold mt-2">Student Placement & Hierarchy Management</h2>
          <p className="text-blue-100 text-xs mt-1">Real-time overview of staff, colleges, trainers, student onboarding, and placements.</p>
        </div>

        <button
          onClick={() => setShowInviteModal(true)}
          className="w-full sm:w-auto justify-center bg-white text-blue-700 hover:bg-blue-50 text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 transition cursor-pointer shrink-0 active:scale-95"
        >
          <Link2 size={16} /> Generate Invitation Link
        </button>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs hover:border-blue-300 transition">
          <div className="flex items-center justify-between text-blue-600 mb-2">
            <span className="text-xs font-semibold text-slate-500">Total Staff</span>
            <Users size={18} />
          </div>
          <p className="text-xl font-extrabold text-slate-800">{m.total_staff}</p>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs hover:border-blue-300 transition">
          <div className="flex items-center justify-between text-emerald-600 mb-2">
            <span className="text-xs font-semibold text-slate-500">Colleges</span>
            <Building2 size={18} />
          </div>
          <p className="text-xl font-extrabold text-slate-800">{m.total_colleges}</p>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs hover:border-blue-300 transition">
          <div className="flex items-center justify-between text-amber-600 mb-2">
            <span className="text-xs font-semibold text-slate-500">Trainers</span>
            <UserCheck size={18} />
          </div>
          <p className="text-xl font-extrabold text-slate-800">{m.total_trainers}</p>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs hover:border-blue-300 transition">
          <div className="flex items-center justify-between text-indigo-600 mb-2">
            <span className="text-xs font-semibold text-slate-500">Total Students</span>
            <GraduationCap size={18} />
          </div>
          <p className="text-xl font-extrabold text-slate-800">{m.total_students}</p>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs hover:border-blue-300 transition">
          <div className="flex items-center justify-between text-emerald-600 mb-2">
            <span className="text-xs font-semibold text-slate-500">Placed Students</span>
            <CheckCircle2 size={18} />
          </div>
          <p className="text-xl font-extrabold text-emerald-700">{m.placed_students}</p>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs hover:border-blue-300 transition">
          <div className="flex items-center justify-between text-rose-600 mb-2">
            <span className="text-xs font-semibold text-slate-500">Pending KYC</span>
            <Clock size={18} />
          </div>
          <p className="text-xl font-extrabold text-rose-700">{m.pending_kyc}</p>
        </div>
      </div>

      {/* Visual Breakdowns Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Students per College Table Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
            <Building2 size={16} className="text-blue-600" /> College Distribution
          </h3>
          <div className="space-y-3">
            {data?.charts?.students_by_college?.map((c, i) => (
              <div key={i} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl text-xs">
                <span className="font-semibold text-slate-700 truncate">{c.college_name}</span>
                <span className="bg-blue-100 text-blue-800 font-bold px-2.5 py-0.5 rounded-full">
                  {c.student_count} Students
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* System Activity Stream */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
            <TrendingUp size={16} className="text-indigo-600" /> Recent System Audit Logs
          </h3>
          <div className="space-y-3 max-h-72 overflow-y-auto">
            {data?.recent_activities?.map((act, i) => (
              <div key={i} className="p-3 border-l-2 border-blue-500 bg-slate-50 rounded-r-xl text-xs">
                <div className="flex items-center justify-between text-slate-500 text-[10px]">
                  <span className="font-bold text-slate-700 uppercase">{act.action}</span>
                  <span>{act.created_at}</span>
                </div>
                <p className="text-slate-800 text-xs mt-1">{act.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <InviteLinkModal isOpen={showInviteModal} onClose={() => setShowInviteModal(false)} />
    </div>
  );
};
