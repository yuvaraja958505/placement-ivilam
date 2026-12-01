import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import API from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  UserCheck, GraduationCap, Briefcase, CheckCircle2, Clock,
  ShieldCheck, Link2, ChevronRight, TrendingUp, Sparkles, MapPin, Mail, Phone,
  Award, Users, BookOpen, AlertCircle, ArrowUpRight, Plus, RefreshCw, MessageSquare, FileText
} from 'lucide-react';
import { InviteLinkModal } from '../../components/common/InviteLinkModal';

export const TrainerDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showInviteModal, setShowInviteModal] = useState(false);

  useEffect(() => {
    fetchTrainerDashboard();
  }, []);

  const fetchTrainerDashboard = async () => {
    setLoading(true);
    try {
      const res = await API.get('/trainer/dashboard.php');
      if (res.data && res.data.success) {
        setData(res.data.data);
      }
    } catch (e) {
      console.error('Trainer dashboard fetch error', e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <div className="flex items-center gap-3 text-slate-500 text-xs font-semibold">
          <RefreshCw size={18} className="animate-spin text-blue-600" />
          <span>Loading Trainer Portal & Analytics...</span>
        </div>
      </div>
    );
  }

  const tInfo = data?.trainer_info || {};
  const m = data?.metrics || {};
  const recentStudents = data?.recent_students || [];
  const recentCounselling = data?.recent_counselling || [];
  const activeDrives = data?.active_drives || [];

  const totalStudentsCount = m.total_students || 0;
  const placedCount = m.placed_students || 0;
  const placementRate = totalStudentsCount > 0 ? Math.round((placedCount / totalStudentsCount) * 100) : 0;

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl mx-auto bg-slate-50/50 min-h-screen">
      
      {/* 1. Header Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-900 rounded-2xl sm:rounded-3xl p-5 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-5 sm:gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-white text-xs font-semibold uppercase tracking-wider">
              <UserCheck size={15} /> Trainer Guidance Portal
            </div>
            <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight">
              Welcome, {tInfo.full_name || user?.username || 'Trainer'}
            </h1>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-blue-100 font-medium pt-1">
              <span className="bg-white/10 px-2.5 py-1 rounded-lg border border-white/10 font-mono font-bold">
                ID: {tInfo.trainer_id || user?.unique_id || 'TRN-00004'}
              </span>
              {tInfo.specialization && (
                <>
                  <span>•</span>
                  <span>Specialization: <strong className="text-white">{tInfo.specialization}</strong></span>
                </>
              )}
              {tInfo.college_name && (
                <>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <MapPin size={13} /> {tInfo.college_name}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
            <button
              onClick={() => setShowInviteModal(true)}
              className="flex-1 sm:flex-none justify-center bg-white text-blue-700 hover:bg-blue-50 text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 transition transform active:scale-95 cursor-pointer"
            >
              <Link2 size={16} /> Generate Student Invite
            </button>
            <button
              onClick={fetchTrainerDashboard}
              className="bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold p-2.5 rounded-xl backdrop-blur-md transition cursor-pointer shrink-0 active:scale-95"
              title="Refresh Data"
            >
              <RefreshCw size={16} />
            </button>
          </div>
        </div>

        {/* Subtle Decorative Background Glow */}
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* 2. Top Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        
        {/* Total Assigned Students */}
        <div className="bg-white border border-slate-200/90 p-4 rounded-2xl shadow-xs hover:border-blue-300 transition group">
          <div className="flex items-center justify-between text-blue-600 mb-2">
            <span className="text-xs font-semibold text-slate-500">My Students</span>
            <div className="p-2 bg-blue-50 rounded-xl group-hover:bg-blue-600 group-hover:text-white transition">
              <GraduationCap size={18} />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900">{totalStudentsCount}</p>
          <span className="text-[10px] text-slate-500 font-medium mt-1 inline-block">Assigned Candidates</span>
        </div>

        {/* Placed Students */}
        <div className="bg-white border border-slate-200/90 p-4 rounded-2xl shadow-xs hover:border-emerald-300 transition group">
          <div className="flex items-center justify-between text-emerald-600 mb-2">
            <span className="text-xs font-semibold text-slate-500">Placed</span>
            <div className="p-2 bg-emerald-50 rounded-xl group-hover:bg-emerald-600 group-hover:text-white transition">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <p className="text-2xl font-black text-emerald-700">{placedCount}</p>
          <span className="text-[10px] text-emerald-600 font-semibold mt-1 inline-block">Secured Offers</span>
        </div>

        {/* Placement Rate */}
        <div className="bg-white border border-slate-200/90 p-4 rounded-2xl shadow-xs hover:border-indigo-300 transition group">
          <div className="flex items-center justify-between text-indigo-600 mb-2">
            <span className="text-xs font-semibold text-slate-500">Success Rate</span>
            <div className="p-2 bg-indigo-50 rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition">
              <TrendingUp size={18} />
            </div>
          </div>
          <p className="text-2xl font-black text-indigo-700">{placementRate}%</p>
          <span className="text-[10px] text-indigo-600 font-semibold mt-1 inline-block">Placement Success</span>
        </div>

        {/* Pending KYC */}
        <div className="bg-white border border-slate-200/90 p-4 rounded-2xl shadow-xs hover:border-amber-300 transition group">
          <div className="flex items-center justify-between text-amber-600 mb-2">
            <span className="text-xs font-semibold text-slate-500">Pending KYC</span>
            <div className="p-2 bg-amber-50 rounded-xl group-hover:bg-amber-600 group-hover:text-white transition">
              <Clock size={18} />
            </div>
          </div>
          <p className="text-2xl font-black text-amber-700">{m.pending_kyc || 0}</p>
          <span className="text-[10px] text-amber-600 font-semibold mt-1 inline-block">Awaiting Approval</span>
        </div>

        {/* Feedbacks */}
        <div className="bg-white border border-slate-200/90 p-4 rounded-2xl shadow-xs hover:border-purple-300 transition group">
          <div className="flex items-center justify-between text-purple-600 mb-2">
            <span className="text-xs font-semibold text-slate-500">Feedbacks</span>
            <div className="p-2 bg-purple-50 rounded-xl group-hover:bg-purple-600 group-hover:text-white transition">
              <MessageSquare size={18} />
            </div>
          </div>
          <p className="text-2xl font-black text-purple-700">{m.total_feedbacks || 0}</p>
          <span className="text-[10px] text-purple-600 font-semibold mt-1 inline-block">Candidate Feedback</span>
        </div>

        {/* Counselling */}
        <div className="bg-white border border-slate-200/90 p-4 rounded-2xl shadow-xs hover:border-cyan-300 transition group">
          <div className="flex items-center justify-between text-cyan-600 mb-2">
            <span className="text-xs font-semibold text-slate-500">Counselling</span>
            <div className="p-2 bg-cyan-50 rounded-xl group-hover:bg-cyan-600 group-hover:text-white transition">
              <FileText size={18} />
            </div>
          </div>
          <p className="text-2xl font-black text-cyan-700">{m.total_counselling || 0}</p>
          <span className="text-[10px] text-cyan-600 font-semibold mt-1 inline-block">Evaluations</span>
        </div>

      </div>

      {/* 3. Main Dashboard Panels (2 Columns) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left Column (2 spans): Assigned Students Table */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <GraduationCap size={18} className="text-blue-600" /> My Assigned Students
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Students currently undergoing training & guidance under your account.</p>
              </div>

              <Link
                to="/trainer/students"
                className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 transition"
              >
                View All <ChevronRight size={14} />
              </Link>
            </div>

            {/* Students Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 uppercase text-[10px] font-extrabold border-b border-slate-100">
                    <th className="py-2.5 px-3">Student Code</th>
                    <th className="py-2.5 px-3">Candidate Name</th>
                    <th className="py-2.5 px-3">College</th>
                    <th className="py-2.5 px-3">Department</th>
                    <th className="py-2.5 px-3">Placement</th>
                    <th className="py-2.5 px-3">KYC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                  {recentStudents.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-400 font-medium">
                        No students assigned yet. Generate invitation link to add candidates.
                      </td>
                    </tr>
                  ) : (
                    recentStudents.map((s) => (
                      <tr key={s.id} className="hover:bg-blue-50/30 transition-colors">
                        <td className="py-3 px-3 font-mono font-bold text-blue-600">{s.student_id}</td>
                        <td className="py-3 px-3 font-bold text-slate-900">{s.full_name}</td>
                        <td className="py-3 px-3 text-slate-600 truncate max-w-[140px]">{s.college_name || 'N/A'}</td>
                        <td className="py-3 px-3 text-slate-600">{s.department || s.course || 'IT/CS'}</td>
                        <td className="py-3 px-3">
                          <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full capitalize ${
                            s.placement_status === 'placed'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}>
                            {s.placement_status || 'eligible'}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full capitalize ${
                            s.kyc_status === 'verified'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}>
                            {s.kyc_status || 'pending'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Counselling Evaluations */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <UserCheck size={18} className="text-cyan-600" /> Recent Counselling Requests
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Candidate counselling evaluation forms submitted by your students.</p>
              </div>

              <Link
                to="/trainer/counselling"
                className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 transition"
              >
                View Forms <ChevronRight size={14} />
              </Link>
            </div>

            <div className="space-y-3">
              {recentCounselling.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No student counselling submissions recorded yet.</p>
              ) : (
                recentCounselling.map((c) => (
                  <div key={c.id} className="p-3 bg-slate-50/80 border border-slate-200/60 rounded-xl flex items-center justify-between gap-4 text-xs hover:border-cyan-200 transition">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-cyan-600 text-[11px]">{c.counselling_id}</span>
                        <span className="font-bold text-slate-900">{c.candidate_name}</span>
                        <span className="text-[10px] text-slate-400 font-mono">({c.student_code})</span>
                      </div>
                      <p className="text-slate-600 text-[11px] mt-1 line-clamp-1">
                        Recommendation: <strong className="text-slate-800">{c.counselor_recommendation || 'Evaluated'}</strong>
                      </p>
                    </div>

                    <Link
                      to="/trainer/counselling"
                      className="bg-white border border-slate-200 text-slate-700 hover:bg-cyan-50 hover:text-cyan-700 hover:border-cyan-300 font-bold px-2.5 py-1 rounded-lg text-[11px] shrink-0 transition"
                    >
                      View
                    </Link>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column (1 span): Quick Links & Active Drives */}
        <div className="space-y-6">

          {/* Quick Action Navigation Grid */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
              <Sparkles size={16} className="text-amber-500" /> Trainer Quick Menu
            </h3>
            
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                to="/trainer/students"
                className="p-3 bg-blue-50/60 hover:bg-blue-100/70 border border-blue-200/60 rounded-xl transition text-left group"
              >
                <GraduationCap size={18} className="text-blue-600 mb-1.5 group-hover:scale-110 transition-transform" />
                <div className="font-bold text-xs text-slate-900">My Students</div>
                <div className="text-[10px] text-slate-500">Manage candidates</div>
              </Link>

              <Link
                to="/trainer/feedbacks"
                className="p-3 bg-purple-50/60 hover:bg-purple-100/70 border border-purple-200/60 rounded-xl transition text-left group"
              >
                <MessageSquare size={18} className="text-purple-600 mb-1.5 group-hover:scale-110 transition-transform" />
                <div className="font-bold text-xs text-slate-900">Feedbacks</div>
                <div className="text-[10px] text-slate-500">Student reviews</div>
              </Link>

              <Link
                to="/trainer/counselling"
                className="p-3 bg-cyan-50/60 hover:bg-cyan-100/70 border border-cyan-200/60 rounded-xl transition text-left group"
              >
                <FileText size={18} className="text-cyan-600 mb-1.5 group-hover:scale-110 transition-transform" />
                <div className="font-bold text-xs text-slate-900">Counselling</div>
                <div className="text-[10px] text-slate-500">Evaluations</div>
              </Link>

              <Link
                to="/trainer/placements"
                className="p-3 bg-emerald-50/60 hover:bg-emerald-100/70 border border-emerald-200/60 rounded-xl transition text-left group"
              >
                <Briefcase size={18} className="text-emerald-600 mb-1.5 group-hover:scale-110 transition-transform" />
                <div className="font-bold text-xs text-slate-900">Placement Drives</div>
                <div className="text-[10px] text-slate-500">Job opportunities</div>
              </Link>
            </div>
          </div>

          {/* Active Placement Drives */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Briefcase size={16} className="text-emerald-600" /> Active Placement Drives
              </h3>
              <Link to="/trainer/placements" className="text-[11px] font-bold text-blue-600 hover:underline">
                View All
              </Link>
            </div>

            <div className="space-y-3">
              {activeDrives.length === 0 ? (
                <p className="text-xs text-slate-400 py-3 text-center">No active placement drives scheduled.</p>
              ) : (
                activeDrives.map((d) => (
                  <div key={d.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200/70 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{d.company_name}</span>
                      <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-800 rounded-full">
                        {d.status || 'Active'}
                      </span>
                    </div>
                    <p className="text-slate-600 text-[11px] mt-1">{d.title || d.job_role}</p>
                    <div className="flex items-center gap-3 text-[10px] text-slate-400 mt-2 font-mono">
                      <span>Drive Date: {d.drive_date || 'TBA'}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

      </div>

      <InviteLinkModal isOpen={showInviteModal} onClose={() => setShowInviteModal(false)} role={user?.role} />
    </div>
  );
};
