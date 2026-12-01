import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import API from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  Building2, UserCheck, GraduationCap, Briefcase, CheckCircle2, Clock,
  ShieldCheck, Link2, ChevronRight, TrendingUp, Sparkles, MapPin, Mail, Phone,
  Award, Users, BookOpen, AlertCircle, ArrowUpRight, Plus, RefreshCw,
  FileText, Download, Upload, ExternalLink, FileUp, Eye, X
} from 'lucide-react';
import { InviteLinkModal } from '../../components/common/InviteLinkModal';

export const CollegeDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteRole, setInviteRole] = useState('student');
  const [agreementUploading, setAgreementUploading] = useState(false);
  const [pdfPreview, setPdfPreview] = useState(null);

  useEffect(() => {
    fetchCollegeDashboard();
  }, []);

  const fetchCollegeDashboard = async () => {
    setLoading(true);
    try {
      const res = await API.get('/college/dashboard.php');
      if (res.data && res.data.success) {
        setData(res.data.data);
      }
    } catch (e) {
      console.error('College dashboard fetch error', e);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenInvite = (role) => {
    setInviteRole(role);
    setShowInviteModal(true);
  };

  const handleUploadAgreement = async (file) => {
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      alert('Only PDF documents (.pdf) are allowed for the Agreement.');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      alert('File size exceeds the 20MB limit.');
      return;
    }

    const formData = new FormData();
    if (data?.college_info?.id) {
      formData.append('college_id', data.college_info.id);
    }
    formData.append('agreement_pdf', file);

    setAgreementUploading(true);
    try {
      const res = await API.post('/colleges/agreement.php', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data.success) {
        alert(res.data.message || 'Agreement uploaded successfully!');
        fetchCollegeDashboard();
      } else {
        alert(res.data.message || 'Failed to upload agreement.');
      }
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Error occurred while uploading agreement.');
    } finally {
      setAgreementUploading(false);
    }
  };

  const handlePreviewPdf = () => {
    const cId = data?.college_info?.id;
    const token = localStorage.getItem('placement_token');
    const viewUrl = `/api/colleges/agreement.php?id=${cId || ''}&view=1&token=${encodeURIComponent(token || '')}`;
    const downloadUrl = `/api/colleges/agreement.php?id=${cId || ''}&download=1&token=${encodeURIComponent(token || '')}`;
    setPdfPreview({
      url: viewUrl,
      downloadUrl: downloadUrl,
      title: `${data?.college_info?.college_name || 'College'} - Institutional Agreement (MOU)`
    });
  };

  const handleDownloadPdf = () => {
    const cId = data?.college_info?.id;
    const token = localStorage.getItem('placement_token');
    const downloadUrl = `/api/colleges/agreement.php?id=${cId || ''}&download=1&token=${encodeURIComponent(token || '')}`;
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = data?.college_info?.agreement_filename || `${data?.college_info?.college_code || 'College'}_Agreement.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <div className="flex items-center gap-3 text-slate-500 text-xs font-semibold">
          <RefreshCw size={18} className="animate-spin text-blue-600" />
          <span>Loading College Analytics & Metrics...</span>
        </div>
      </div>
    );
  }

  const cInfo = data?.college_info || {};
  const m = data?.metrics || {};
  const deptList = data?.department_breakdown || [];
  const trainers = data?.trainers || [];
  const recentStudents = data?.recent_students || [];
  const drives = data?.active_drives || [];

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
              <Building2 size={15} /> College Management Portal
            </div>
            <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight">
              {cInfo.college_name || 'College Dashboard'}
            </h1>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-blue-100 font-medium pt-1">
              <span className="bg-white/10 px-2.5 py-1 rounded-lg border border-white/10 font-mono font-bold">
                ID: {cInfo.college_id || user?.unique_id || 'COL-00005'}
              </span>
              {cInfo.college_code && (
                <>
                  <span>•</span>
                  <span>Code: {cInfo.college_code}</span>
                </>
              )}
              {cInfo.city && (
                <>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <MapPin size={13} /> {cInfo.city}, {cInfo.state}
                  </span>
                </>
              )}
              {cInfo.assigned_staff_name && (
                <>
                  <span>•</span>
                  <span className="bg-emerald-500/20 text-emerald-200 px-2.5 py-0.5 rounded-md font-semibold">
                    Staff Lead: {cInfo.assigned_staff_name}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
            <button
              onClick={() => handleOpenInvite('student')}
              className="flex-1 sm:flex-none justify-center bg-white text-blue-700 hover:bg-blue-50 text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 transition cursor-pointer active:scale-95"
            >
              <Link2 size={16} /> Invite Students
            </button>
            <button
              onClick={() => handleOpenInvite('trainer')}
              className="flex-1 sm:flex-none justify-center bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-bold px-4 py-2.5 rounded-xl backdrop-blur-md flex items-center gap-2 transition cursor-pointer active:scale-95"
            >
              <Plus size={16} /> Invite Trainer
            </button>
          </div>
        </div>
      </div>

      {/* 2. KPI Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {/* Total Trainers */}
        <div 
          onClick={() => navigate('/college/trainers')}
          className="bg-white border border-slate-200/90 p-4 rounded-2xl shadow-xs hover:border-blue-400 hover:shadow-sm transition cursor-pointer group"
        >
          <div className="flex items-center justify-between text-amber-600 mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Trainers</span>
            <UserCheck size={20} className="group-hover:scale-110 transition" />
          </div>
          <p className="text-2xl font-extrabold text-slate-800">{m.total_trainers}</p>
          <span className="text-[11px] text-slate-400 font-medium">Assigned faculty</span>
        </div>

        {/* Total Students */}
        <div 
          onClick={() => navigate('/college/students')}
          className="bg-white border border-slate-200/90 p-4 rounded-2xl shadow-xs hover:border-blue-400 hover:shadow-sm transition cursor-pointer group"
        >
          <div className="flex items-center justify-between text-indigo-600 mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Students</span>
            <GraduationCap size={20} className="group-hover:scale-110 transition" />
          </div>
          <p className="text-2xl font-extrabold text-slate-800">{m.total_students}</p>
          <span className="text-[11px] text-slate-400 font-medium">Total registered</span>
        </div>

        {/* Placed Students */}
        <div 
          onClick={() => navigate('/college/students')}
          className="bg-white border border-slate-200/90 p-4 rounded-2xl shadow-xs hover:border-emerald-400 hover:shadow-sm transition cursor-pointer group"
        >
          <div className="flex items-center justify-between text-emerald-600 mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Placed</span>
            <CheckCircle2 size={20} className="group-hover:scale-110 transition" />
          </div>
          <p className="text-2xl font-extrabold text-emerald-700">{m.placed_students}</p>
          <span className="text-[11px] text-emerald-600 font-semibold">{placementRate}% Placement Rate</span>
        </div>

        {/* Unplaced / Seeking */}
        <div 
          onClick={() => navigate('/college/students')}
          className="bg-white border border-slate-200/90 p-4 rounded-2xl shadow-xs hover:border-blue-400 hover:shadow-sm transition cursor-pointer group"
        >
          <div className="flex items-center justify-between text-blue-600 mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Eligible</span>
            <Users size={20} className="group-hover:scale-110 transition" />
          </div>
          <p className="text-2xl font-extrabold text-slate-800">{m.unplaced_students}</p>
          <span className="text-[11px] text-slate-400 font-medium">Active job seekers</span>
        </div>

        {/* Pending KYC */}
        <div 
          onClick={() => navigate('/college/kyc')}
          className="bg-white border border-slate-200/90 p-4 rounded-2xl shadow-xs hover:border-rose-400 hover:shadow-sm transition cursor-pointer group"
        >
          <div className="flex items-center justify-between text-rose-600 mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Pending KYC</span>
            <Clock size={20} className="group-hover:scale-110 transition" />
          </div>
          <p className="text-2xl font-extrabold text-rose-700">{m.pending_kyc}</p>
          <span className="text-[11px] text-rose-500 font-semibold">Requires review</span>
        </div>

        {/* Active Drives */}
        <div 
          onClick={() => navigate('/college/placements')}
          className="bg-white border border-slate-200/90 p-4 rounded-2xl shadow-xs hover:border-indigo-400 hover:shadow-sm transition cursor-pointer group"
        >
          <div className="flex items-center justify-between text-indigo-600 mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Drives</span>
            <Briefcase size={20} className="group-hover:scale-110 transition" />
          </div>
          <p className="text-2xl font-extrabold text-slate-800">{drives.length}</p>
          <span className="text-[11px] text-indigo-600 font-semibold">Live placement drives</span>
        </div>
      </div>

      {/* 3. Placement Officer & College Details Info Bar */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-blue-50 text-blue-700 rounded-2xl">
            <Award size={24} />
          </div>
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Placement Cell Details</h3>
            <p className="text-sm font-extrabold text-slate-800 mt-0.5">
              TPO: {cInfo.placement_officer || cInfo.contact_person || 'N/A'}
            </p>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-0.5">
              {cInfo.placement_officer_email && (
                <span className="flex items-center gap-1">
                  <Mail size={13} className="text-slate-400" /> {cInfo.placement_officer_email}
                </span>
              )}
              {cInfo.placement_officer_phone && (
                <span className="flex items-center gap-1">
                  <Phone size={13} className="text-slate-400" /> {cInfo.placement_officer_phone}
                </span>
              )}
              {cInfo.affiliation && (
                <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px] font-semibold">
                  {cInfo.affiliation}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/college/reports')}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition cursor-pointer flex items-center gap-1.5"
          >
            <TrendingUp size={15} /> Reports & Analytics
          </button>
        </div>
      </div>

      {/* 3.5. Institutional Agreement / MOU Card */}
      <div className="bg-gradient-to-r from-indigo-50/80 via-white to-slate-50 border border-indigo-100 rounded-3xl p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-indigo-100/80 pb-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600 text-white rounded-2xl shadow-sm">
              <FileText size={20} />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                Institutional Agreement / MOU Document
              </h3>
              <p className="text-xs text-slate-500">
                Official partnership memorandum and agreement between {cInfo.college_name || 'your institution'} and the placement management system.
              </p>
            </div>
          </div>

          {cInfo.agreement_file ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 self-start sm:self-auto">
              <CheckCircle2 size={14} className="text-emerald-600" /> Agreement Active & Verified
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200 self-start sm:self-auto">
              <Clock size={14} className="text-amber-600" /> Agreement Pending
            </span>
          )}
        </div>

        {cInfo.agreement_file ? (
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xs">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="p-3 bg-red-50 text-red-600 rounded-2xl border border-red-100 shrink-0">
                <FileText size={28} />
              </div>
              <div className="min-w-0">
                <p className="font-extrabold text-slate-900 text-sm truncate">
                  {cInfo.agreement_filename || `${cInfo.college_code || 'College'}_Agreement.pdf`}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
                  <span className="font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded border border-red-100 text-[11px]">PDF Document</span>
                  {cInfo.agreement_uploaded_at && (
                    <>
                      <span>•</span>
                      <span>Uploaded on: {new Date(cInfo.agreement_uploaded_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handlePreviewPdf}
                className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold transition flex items-center gap-2 border border-indigo-200 cursor-pointer"
              >
                <Eye size={15} /> View Agreement
              </button>

              <button
                type="button"
                onClick={handleDownloadPdf}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-xs cursor-pointer"
              >
                <Download size={15} /> Download PDF
              </button>

              <label className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-2 border border-slate-200 cursor-pointer">
                <Upload size={15} /> {agreementUploading ? 'Uploading...' : 'Upload Signed Copy'}
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  className="hidden"
                  disabled={agreementUploading}
                  onChange={(e) => {
                    if (e.target.files?.[0]) handleUploadAgreement(e.target.files[0]);
                  }}
                />
              </label>
            </div>
          </div>
        ) : (
          <div className="bg-white/80 border-2 border-dashed border-indigo-200/90 rounded-2xl p-6 text-center space-y-3">
            <div className="w-12 h-12 mx-auto bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center">
              <FileUp size={24} />
            </div>
            <div>
              <h4 className="font-bold text-slate-800 text-sm">No Agreement PDF Uploaded Yet</h4>
              <p className="text-xs text-slate-500 max-w-lg mx-auto mt-0.5">
                Please upload your institution's signed Agreement / Memorandum of Understanding (MOU) in PDF format (up to 20MB). Both administrators and this portal will be able to review and verify your institution.
              </p>
            </div>
            <div>
              <label className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl cursor-pointer shadow-md shadow-indigo-600/20 transition">
                <Upload size={15} />
                <span>{agreementUploading ? 'Uploading Agreement...' : 'Upload Signed Agreement (PDF)'}</span>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  className="hidden"
                  disabled={agreementUploading}
                  onChange={(e) => {
                    if (e.target.files?.[0]) handleUploadAgreement(e.target.files[0]);
                  }}
                />
              </label>
            </div>
          </div>
        )}
      </div>

      {/* 4. Main Two Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left 2 Columns: Department Breakdown & Active Drives */}
        <div className="lg:col-span-2 space-y-6">

          {/* Department Distribution Card */}
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <BookOpen size={18} className="text-blue-600" /> Student Department Distribution
                </h3>
                <p className="text-xs text-slate-500">Breakdown of students across academic branches & departments.</p>
              </div>
              <button
                onClick={() => navigate('/college/students')}
                className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
              >
                View Students <ChevronRight size={14} />
              </button>
            </div>

            {deptList.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center font-medium">No department breakdown available yet.</p>
            ) : (
              <div className="space-y-3">
                {deptList.map((d, i) => {
                  const pct = totalStudentsCount > 0 ? Math.round((d.student_count / totalStudentsCount) * 100) : 0;
                  return (
                    <div key={i} className="space-y-1.5 bg-slate-50/70 p-3 rounded-2xl border border-slate-100">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-extrabold text-slate-800">{d.department_name}</span>
                        <span className="font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100">
                          {d.student_count} Students ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-200/70 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full transition-all duration-500"
                          style={{ width: `${Math.max(pct, 5)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Active Recruitment Drives */}
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Briefcase size={18} className="text-indigo-600" /> Active Placement Drives
                </h3>
                <p className="text-xs text-slate-500">Recruitment opportunities open for your college candidates.</p>
              </div>
              <button
                onClick={() => navigate('/college/placements')}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
              >
                All Drives <ChevronRight size={14} />
              </button>
            </div>

            <div className="space-y-3">
              {drives.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center font-medium">No placement drives currently active.</p>
              ) : (
                drives.map((drive, idx) => (
                  <div key={idx} className="p-4 bg-slate-50/80 border border-slate-200/80 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 hover:bg-slate-100/70 transition">
                    <div className="space-y-1">
                      <h4 className="text-xs font-extrabold text-slate-900">{drive.company_name}</h4>
                      <p className="text-xs font-semibold text-blue-600">{drive.job_role}</p>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 pt-0.5">
                        <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          {drive.salary_ctc || drive.salary_package || 'Competitive'}
                        </span>
                        <span>•</span>
                        <span>{drive.job_location || 'Flexible Location'}</span>
                        {drive.application_deadline && (
                          <>
                            <span>•</span>
                            <span className="text-rose-600 font-semibold">Deadline: {drive.application_deadline}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => navigate('/college/placements')}
                      className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition cursor-pointer shrink-0 flex items-center gap-1"
                    >
                      View Details <ArrowUpRight size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

        {/* Right 1 Column: Trainers List & Recent Students */}
        <div className="space-y-6">

          {/* Assigned Trainers List */}
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <UserCheck size={16} className="text-amber-500" /> Assigned Trainers ({trainers.length})
              </h3>
              <button
                onClick={() => navigate('/college/trainers')}
                className="text-xs font-bold text-amber-600 hover:text-amber-700 cursor-pointer"
              >
                Manage
              </button>
            </div>

            {trainers.length === 0 ? (
              <div className="text-center py-6 space-y-2">
                <p className="text-xs text-slate-400 font-medium">No trainers assigned to your college yet.</p>
                <button
                  onClick={() => handleOpenInvite('trainer')}
                  className="px-3 py-1.5 bg-amber-50 border border-amber-200 text-amber-700 rounded-xl text-xs font-bold hover:bg-amber-100 transition cursor-pointer"
                >
                  + Invite Trainer
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {trainers.map((trn) => (
                  <div key={trn.id} className="p-3 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-extrabold text-slate-800">{trn.full_name}</span>
                      <span className="text-[10px] font-mono bg-amber-100 text-amber-800 px-2 py-0.5 rounded font-bold">
                        {trn.trainer_id}
                      </span>
                    </div>
                    <p className="text-[11px] text-blue-600 font-medium">{trn.specialization || 'Technical Instructor'}</p>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                      <span>{trn.email}</span>
                      <span className="font-bold text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-200">
                        {trn.student_count || 0} Students
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Student Enrollments */}
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <GraduationCap size={16} className="text-indigo-600" /> Recent Students
              </h3>
              <button
                onClick={() => navigate('/college/students')}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
              >
                View All
              </button>
            </div>

            {recentStudents.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center font-medium">No students registered yet.</p>
            ) : (
              <div className="space-y-2.5">
                {recentStudents.map((s) => (
                  <div key={s.id} className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-extrabold text-slate-800">{s.full_name}</h4>
                      <p className="text-[11px] text-slate-500">{s.department || s.course || 'Student'} • {s.student_id}</p>
                    </div>
                    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase ${
                      s.placement_status === 'placed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}>
                      {s.placement_status || 'Eligible'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>

      {/* PDF Document Preview Modal */}
      {pdfPreview && (
        <div className="fixed inset-0 z-60 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-5xl w-full h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="bg-slate-900 text-white p-4 sm:px-6 flex items-center justify-between shrink-0 border-b border-slate-800">
              <div className="flex items-center gap-3 min-w-0 pr-4">
                <div className="p-2 bg-red-500/20 text-red-400 rounded-xl shrink-0">
                  <FileText size={20} />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-sm text-white truncate">{pdfPreview.title}</h3>
                  <span className="text-[11px] text-slate-400 font-medium">Official Agreement Document • PDF Preview</span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={pdfPreview.downloadUrl}
                  download
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs"
                >
                  <Download size={14} /> Download
                </a>
                <a
                  href={pdfPreview.url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
                >
                  <ExternalLink size={13} /> Open Tab
                </a>
                <button
                  onClick={() => setPdfPreview(null)}
                  className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-xl transition cursor-pointer ml-1"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Iframe Preview Body */}
            <div className="flex-1 bg-slate-100 p-2 sm:p-4 overflow-hidden">
              <iframe
                src={pdfPreview.url}
                className="w-full h-full rounded-2xl bg-white shadow-xs border border-slate-200"
                title={pdfPreview.title}
              />
            </div>
          </div>
        </div>
      )}

      <InviteLinkModal
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        defaultRole={inviteRole}
        parentEntityId={cInfo.id}
      />
    </div>
  );
};
