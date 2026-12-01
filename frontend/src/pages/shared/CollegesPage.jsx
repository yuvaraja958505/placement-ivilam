import React, { useState, useEffect } from 'react';
import API from '../../services/api';
import {
  Building2, Plus, Search, Link2, ShieldCheck, Phone, Mail, MapPin,
  Eye, X, Globe, UserCheck, Briefcase, GraduationCap, Users, Key, AlertCircle, Calendar, CheckCircle2, Clock, XCircle, Filter,
  FileText, Download, Upload, Trash2, ExternalLink, FileUp
} from 'lucide-react';
import { InviteLinkModal } from '../../components/common/InviteLinkModal';
import { useAuth } from '../../context/AuthContext';

export const CollegesPage = () => {
  const { user } = useAuth();
  const [colleges, setColleges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [selectedCollegeId, setSelectedCollegeId] = useState(null);
  const [collegeDetailData, setCollegeDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('overview'); // overview, trainers, students
  const [actionLoading, setActionLoading] = useState(null);
  const [agreementUploading, setAgreementUploading] = useState(false);
  const [pdfPreview, setPdfPreview] = useState(null);

  useEffect(() => {
    fetchColleges();
  }, [search, statusFilter]);

  const fetchColleges = async () => {
    try {
      const res = await API.get(`/colleges/index.php?search=${encodeURIComponent(search)}&status=${encodeURIComponent(statusFilter)}`);
      if (res.data.success) {
        setColleges(res.data.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDetail = async (collegeId) => {
    setSelectedCollegeId(collegeId);
    setDetailLoading(true);
    setActiveTab('overview');
    try {
      const res = await API.get(`/colleges/index.php?id=${collegeId}`);
      if (res.data.success) {
        setCollegeDetailData(res.data.data);
      }
    } catch (e) {
      console.error("Failed to load college details", e);
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDetailModal = () => {
    setSelectedCollegeId(null);
    setCollegeDetailData(null);
  };

  const handleApproveCollege = async (collegeId, collegeName) => {
    if (!window.confirm(`Are you sure you want to approve & verify "${collegeName}"? This will enable college login.`)) return;
    setActionLoading(collegeId);
    try {
      const res = await API.post('/colleges/index.php', { action: 'approve', id: collegeId });
      if (res.data.success) {
        alert(res.data.message);
        fetchColleges();
        if (selectedCollegeId === collegeId) {
          handleOpenDetail(collegeId);
        }
      } else {
        alert(res.data.message);
      }
    } catch (e) {
      alert("Failed to approve college.");
    } finally {
      setActionLoading(null);
    }
  };

  const handleRejectCollege = async (collegeId, collegeName) => {
    const reason = prompt(`Enter rejection reason for "${collegeName}":`, "Registration documents unverified");
    if (!reason) return;
    setActionLoading(collegeId);
    try {
      const res = await API.post('/colleges/index.php', { action: 'reject', id: collegeId, reason });
      if (res.data.success) {
        alert(res.data.message);
        fetchColleges();
        if (selectedCollegeId === collegeId) {
          handleOpenDetail(collegeId);
        }
      } else {
        alert(res.data.message);
      }
    } catch (e) {
      alert("Failed to reject college.");
    } finally {
      setActionLoading(null);
    }
  };

  const handleUploadAgreement = async (collegeId, file) => {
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
    formData.append('college_id', collegeId);
    formData.append('agreement_pdf', file);

    setAgreementUploading(true);
    try {
      const res = await API.post('/colleges/agreement.php', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data.success) {
        alert(res.data.message || 'Agreement uploaded successfully!');
        await handleOpenDetail(collegeId);
        fetchColleges();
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

  const handleDeleteAgreement = async (collegeId) => {
    if (!window.confirm('Are you sure you want to remove this agreement document?')) return;
    try {
      const formData = new FormData();
      formData.append('action', 'delete');
      formData.append('college_id', collegeId);
      const res = await API.post('/colleges/agreement.php', formData);
      if (res.data.success) {
        alert(res.data.message || 'Agreement removed.');
        await handleOpenDetail(collegeId);
        fetchColleges();
      } else {
        alert(res.data.message || 'Failed to remove agreement.');
      }
    } catch (err) {
      console.error(err);
      alert('Error removing agreement.');
    }
  };

  const handlePreviewPdf = (college) => {
    const token = localStorage.getItem('placement_token');
    const viewUrl = `/api/colleges/agreement.php?id=${college.id}&view=1&token=${encodeURIComponent(token || '')}`;
    const downloadUrl = `/api/colleges/agreement.php?id=${college.id}&download=1&token=${encodeURIComponent(token || '')}`;
    setPdfPreview({
      url: viewUrl,
      downloadUrl: downloadUrl,
      title: `${college.college_name} - Institutional Agreement (MOU)`
    });
  };

  const handleDownloadPdf = (college) => {
    const token = localStorage.getItem('placement_token');
    const downloadUrl = `/api/colleges/agreement.php?id=${college.id}&download=1&token=${encodeURIComponent(token || '')}`;
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = college.agreement_filename || `${college.college_code || 'College'}_Agreement.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl mx-auto">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-600">
            <Building2 size={22} />
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              {user?.role === 'student' ? 'Partner Colleges & Campus Directory' : 'Vendor / College Management'}
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {user?.role === 'student' 
              ? 'Explore accredited partner institutions, campus placement facilities, and coordinator details.' 
              : 'Registered colleges, affiliated universities, placement officers, trainers & student counts.'}
          </p>
        </div>

        {['admin', 'staff'].includes(user?.role) && (
          <button
            onClick={() => setShowInviteModal(true)}
            className="w-full sm:w-auto justify-center bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2 rounded-xl flex items-center gap-1.5 shadow-md shadow-emerald-500/20 transition cursor-pointer active:scale-95"
          >
            <Link2 size={16} /> College Invitation Link
          </button>
        )}
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by College Name, Code, City, Email..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500 transition"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter size={15} className="text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="">All Verification Statuses</option>
            <option value="pending">Pending Approval Only</option>
            <option value="verified">Verified & Active Only</option>
            <option value="rejected">Rejected Only</option>
          </select>
        </div>
      </div>

      {/* College Cards Grid */}
      {loading ? (
        <div className="text-center py-12 text-slate-500 text-xs">Loading registered colleges...</div>
      ) : colleges.length === 0 ? (
        <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-slate-500 text-xs">
          No colleges found matching search criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {colleges.map((col) => (
            <div
              key={col.id}
              onClick={() => handleOpenDetail(col.id)}
              className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs hover:border-emerald-500 hover:shadow-md transition space-y-3 cursor-pointer group relative flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      {col.college_id}
                    </span>
                    <h3 className="font-bold text-slate-800 text-sm mt-1 group-hover:text-emerald-700 transition">{col.college_name}</h3>
                    <p className="text-[11px] text-slate-500">{col.affiliation || 'UGC Autonomous'} • {col.university || 'Affiliated University'}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${col.kyc_status === 'verified' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                      {col.kyc_status || 'Pending'}
                    </span>
                    {col.agreement_file ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                        <FileText size={10} className="text-red-500" /> MOU PDF
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-500 border border-slate-200">
                        No MOU
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-xs space-y-1.5 text-slate-600 border-t border-slate-100 pt-3">
                  <p className="flex items-center gap-2">
                    <MapPin size={14} className="text-slate-400 shrink-0" /> {col.city || 'City N/A'}, {col.state || 'State N/A'}
                  </p>
                  <p className="flex items-center gap-2">
                    <Mail size={14} className="text-slate-400 shrink-0" /> {col.email || 'N/A'}
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone size={14} className="text-slate-400 shrink-0" /> {col.contact_number || 'N/A'}
                  </p>
                </div>
              </div>

              <div>
                <div className="bg-slate-50 p-2.5 rounded-xl flex items-center justify-between text-xs font-semibold mt-3">
                  <span className="text-slate-600">{col.total_trainers || 0} Trainers</span>
                  <span className="text-blue-600">{col.total_students || 0} Students</span>
                  <span className="text-emerald-700 font-bold">{col.placed_students || 0} Placed</span>
                </div>

                <div className="flex items-center gap-2 mt-3">
                  {['admin', 'staff'].includes(user?.role) && col.kyc_status !== 'verified' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleApproveCollege(col.id, col.college_name);
                      }}
                      disabled={actionLoading === col.id}
                      className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1 shadow-xs cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 size={14} /> {actionLoading === col.id ? 'Approving...' : 'Approve College'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenDetail(col.id);
                    }}
                    className="flex-1 py-2 bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 border border-emerald-200 cursor-pointer"
                  >
                    <Eye size={14} /> View Details
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* College Full Details Modal */}
      {selectedCollegeId && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in duration-200">

            {/* Modal Header */}
            <div className="bg-slate-900 text-white p-6 flex items-start justify-between relative shrink-0">
              <div className="space-y-1 pr-8">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="bg-emerald-500/20 text-emerald-300 font-mono text-xs font-bold px-2.5 py-0.5 rounded-lg border border-emerald-500/30">
                    {collegeDetailData?.college?.college_id || 'COLLEGE'}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-lg text-xs font-bold uppercase ${collegeDetailData?.college?.kyc_status === 'verified'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}>
                    KYC: {collegeDetailData?.college?.kyc_status || 'Pending'}
                  </span>

                  {['admin', 'staff'].includes(user?.role) && collegeDetailData?.college && collegeDetailData.college.kyc_status !== 'verified' && (
                    <button
                      onClick={() => handleApproveCollege(collegeDetailData.college.id, collegeDetailData.college.college_name)}
                      disabled={actionLoading === collegeDetailData.college.id}
                      className="ml-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs px-3 py-1 rounded-lg flex items-center gap-1 shadow-md transition cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 size={14} /> {actionLoading === collegeDetailData.college.id ? 'Approving...' : 'Approve & Enable Login'}
                    </button>
                  )}
                </div>
                <h3 className="text-xl font-extrabold text-white mt-1">
                  {collegeDetailData?.college?.college_name || 'College Details'}
                </h3>
                <p className="text-xs text-slate-300 flex items-center gap-2">
                  <span>{collegeDetailData?.college?.affiliation || 'UGC Recognized'}</span> •
                  <span>{collegeDetailData?.college?.university || 'Affiliated University'}</span>
                </p>
              </div>

              <button
                onClick={closeDetailModal}
                className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-white/10 transition cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Navigation Tabs */}
            <div className="bg-slate-100 border-b border-slate-200 px-6 pt-3 flex gap-2 shrink-0">
              <button
                onClick={() => setActiveTab('overview')}
                className={`px-4 py-2.5 rounded-t-xl text-xs font-bold flex items-center gap-1.5 transition ${activeTab === 'overview'
                    ? 'bg-white text-emerald-700 border-t-2 border-emerald-600 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                <Building2 size={15} /> College Overview & Contact
              </button>

              <button
                onClick={() => setActiveTab('trainers')}
                className={`px-4 py-2.5 rounded-t-xl text-xs font-bold flex items-center gap-1.5 transition ${activeTab === 'trainers'
                    ? 'bg-white text-emerald-700 border-t-2 border-emerald-600 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                <Briefcase size={15} /> Associated Trainers ({collegeDetailData?.trainers?.length || 0})
              </button>

              <button
                onClick={() => setActiveTab('students')}
                className={`px-4 py-2.5 rounded-t-xl text-xs font-bold flex items-center gap-1.5 transition ${activeTab === 'students'
                    ? 'bg-white text-emerald-700 border-t-2 border-emerald-600 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                <GraduationCap size={15} /> Enrolled Students ({collegeDetailData?.students?.length || 0})
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              {detailLoading ? (
                <div className="text-center py-12 text-slate-500 text-xs font-medium">Loading full details...</div>
              ) : !collegeDetailData ? (
                <div className="text-center py-12 text-slate-500 text-xs">Failed to load detail data.</div>
              ) : (
                <>
                  {/* TAB 1: OVERVIEW & CONTACT */}
                  {activeTab === 'overview' && (
                    <div className="space-y-6">
                      {/* Key Stats Bar */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-2xl">
                          <span className="text-emerald-600 text-[10px] font-bold uppercase tracking-wider block">Total Trainers</span>
                          <span className="text-2xl font-black text-emerald-900">{collegeDetailData.college.total_trainers || 0}</span>
                        </div>
                        <div className="bg-blue-50 border border-blue-100 p-4 rounded-2xl">
                          <span className="text-blue-600 text-[10px] font-bold uppercase tracking-wider block">Total Students</span>
                          <span className="text-2xl font-black text-blue-900">{collegeDetailData.college.total_students || 0}</span>
                        </div>
                        <div className="bg-purple-50 border border-purple-100 p-4 rounded-2xl">
                          <span className="text-purple-600 text-[10px] font-bold uppercase tracking-wider block">Placed Students</span>
                          <span className="text-2xl font-black text-purple-900">{collegeDetailData.college.placed_students || 0}</span>
                        </div>
                        <div className="bg-amber-50 border border-amber-100 p-4 rounded-2xl">
                          <span className="text-amber-600 text-[10px] font-bold uppercase tracking-wider block">Pending KYC</span>
                          <span className="text-2xl font-black text-amber-900">{collegeDetailData.college.pending_kyc || 0}</span>
                        </div>
                      </div>

                      {/* Detailed Info Cards */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                        {/* Basic & Location Info */}
                        <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
                          <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5 border-b border-slate-200 pb-2">
                            <Building2 size={14} className="text-emerald-600" /> Institution & Location Details
                          </h4>

                          <div className="space-y-2 text-xs">
                            <div className="flex justify-between py-1 border-b border-slate-100">
                              <span className="text-slate-500 font-medium">College Code</span>
                              <span className="font-mono font-bold text-slate-800">{collegeDetailData.college.college_code || collegeDetailData.college.college_id}</span>
                            </div>

                            <div className="flex justify-between py-1 border-b border-slate-100">
                              <span className="text-slate-500 font-medium">Principal Name</span>
                              <span className="font-semibold text-slate-800">{collegeDetailData.college.principal_name || 'N/A'}</span>
                            </div>

                            <div className="flex justify-between py-1 border-b border-slate-100">
                              <span className="text-slate-500 font-medium">Established Year</span>
                              <span className="font-semibold text-slate-800">{collegeDetailData.college.establishment_year || 'N/A'}</span>
                            </div>

                            <div className="flex justify-between py-1 border-b border-slate-100">
                              <span className="text-slate-500 font-medium">Assigned Staff</span>
                              <span className="font-semibold text-emerald-700">{collegeDetailData.college.assigned_staff_name || 'Unassigned'}</span>
                            </div>

                            <div className="py-1">
                              <span className="text-slate-500 font-medium block mb-1">Campus Address</span>
                              <span className="font-medium text-slate-800 block bg-white p-2.5 rounded-xl border border-slate-200">
                                {collegeDetailData.college.address || 'Address N/A'}, {collegeDetailData.college.city}, {collegeDetailData.college.state} - {collegeDetailData.college.pincode}
                              </span>
                            </div>

                            {collegeDetailData.college.website && (
                              <div className="py-1">
                                <a
                                  href={collegeDetailData.college.website.startsWith('http') ? collegeDetailData.college.website : `https://${collegeDetailData.college.website}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-emerald-600 hover:underline flex items-center gap-1 font-semibold"
                                >
                                  <Globe size={13} /> {collegeDetailData.college.website}
                                </a>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Placement Cell Info */}
                        <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
                          <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5 border-b border-slate-200 pb-2">
                            <UserCheck size={14} className="text-blue-600" /> Placement Cell & Contact Person
                          </h4>

                          <div className="space-y-2 text-xs">
                            <div className="flex justify-between py-1 border-b border-slate-100">
                              <span className="text-slate-500 font-medium">Placement Officer</span>
                              <span className="font-bold text-slate-800">{collegeDetailData.college.placement_officer || 'N/A'}</span>
                            </div>

                            <div className="flex justify-between py-1 border-b border-slate-100">
                              <span className="text-slate-500 font-medium">Placement Officer Phone</span>
                              <span className="font-mono text-slate-800">{collegeDetailData.college.placement_officer_phone || 'N/A'}</span>
                            </div>

                            <div className="flex justify-between py-1 border-b border-slate-100">
                              <span className="text-slate-500 font-medium">Placement Officer Email</span>
                              <span className="font-medium text-slate-800">{collegeDetailData.college.placement_officer_email || 'N/A'}</span>
                            </div>

                            <div className="flex justify-between py-1 border-b border-slate-100">
                              <span className="text-slate-500 font-medium">Primary Contact Person</span>
                              <span className="font-semibold text-slate-800">{collegeDetailData.college.contact_person || 'N/A'}</span>
                            </div>

                            <div className="flex justify-between py-1 border-b border-slate-100">
                              <span className="text-slate-500 font-medium">General Phone</span>
                              <span className="font-mono text-slate-800">{collegeDetailData.college.contact_number || 'N/A'}</span>
                            </div>

                            <div className="flex justify-between py-1 border-b border-slate-100">
                              <span className="text-slate-500 font-medium">General Email</span>
                              <span className="font-medium text-slate-800">{collegeDetailData.college.email || 'N/A'}</span>
                            </div>
                          </div>
                        </div>

                        {/* Institutional Agreement / MOU Document Card */}
                        <div className="md:col-span-2 bg-gradient-to-br from-indigo-50/70 via-white to-slate-50 p-5 rounded-2xl border border-indigo-100/90 shadow-xs space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-indigo-100/80 pb-3">
                            <div className="flex items-center gap-2.5">
                              <div className="p-2 bg-indigo-600 text-white rounded-xl shadow-xs">
                                <FileText size={18} />
                              </div>
                              <div>
                                <h4 className="font-bold text-slate-900 text-xs sm:text-sm flex items-center gap-2">
                                  Institutional Agreement / MOU Document (PDF)
                                </h4>
                                <p className="text-[11px] text-slate-500">
                                  Official signed agreement and partnership document between the institution and placement portal.
                                </p>
                              </div>
                            </div>

                            {collegeDetailData.college.agreement_file ? (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 self-start sm:self-auto">
                                <CheckCircle2 size={13} className="text-emerald-600" />
                                Agreement Active & Verified
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200 self-start sm:self-auto">
                                <Clock size={13} className="text-amber-600" />
                                Agreement Pending Upload
                              </span>
                            )}
                          </div>

                          {collegeDetailData.college.agreement_file ? (
                            <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xs">
                              <div className="flex items-center gap-3">
                                <div className="p-3 bg-red-50 text-red-600 rounded-xl border border-red-100 shrink-0">
                                  <FileText size={26} />
                                </div>
                                <div className="min-w-0">
                                  <p className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                                    {collegeDetailData.college.agreement_filename || `${collegeDetailData.college.college_code || 'College'}_Agreement.pdf`}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                                    <span className="font-semibold text-red-600 bg-red-50 px-2 py-0.5 rounded border border-red-100">PDF Document</span>
                                    {collegeDetailData.college.agreement_uploaded_at && (
                                      <>
                                        <span>•</span>
                                        <span>Uploaded: {new Date(collegeDetailData.college.agreement_uploaded_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handlePreviewPdf(collegeDetailData.college)}
                                  className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border border-indigo-200 cursor-pointer"
                                >
                                  <Eye size={14} /> Preview PDF
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleDownloadPdf(collegeDetailData.college)}
                                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer"
                                >
                                  <Download size={14} /> Download PDF
                                </button>

                                {['admin', 'staff'].includes(user?.role) && (
                                  <>
                                    <label className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border border-slate-200 cursor-pointer">
                                      <Upload size={14} /> {agreementUploading ? 'Uploading...' : 'Replace PDF'}
                                      <input
                                        type="file"
                                        accept=".pdf,application/pdf"
                                        className="hidden"
                                        disabled={agreementUploading}
                                        onChange={(e) => {
                                          if (e.target.files?.[0]) handleUploadAgreement(collegeDetailData.college.id, e.target.files[0]);
                                        }}
                                      />
                                    </label>

                                    <button
                                      type="button"
                                      onClick={() => handleDeleteAgreement(collegeDetailData.college.id)}
                                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition cursor-pointer"
                                      title="Remove Agreement Document"
                                    >
                                      <Trash2 size={16} />
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="bg-white/90 border-2 border-dashed border-indigo-200 rounded-2xl p-6 text-center space-y-3">
                              <div className="w-12 h-12 mx-auto bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center">
                                <FileUp size={24} />
                              </div>
                              <div>
                                <h5 className="font-bold text-slate-800 text-xs">No Agreement PDF Uploaded Yet</h5>
                                <p className="text-[11px] text-slate-500 max-w-md mx-auto mt-0.5">
                                  Upload the official signed agreement or Memorandum of Understanding (PDF format, up to 20MB). Both administrators and this college will be able to view and download it.
                                </p>
                              </div>

                              {['admin', 'staff'].includes(user?.role) && (
                                <div>
                                  <label className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer shadow-md shadow-indigo-600/20 transition">
                                    <Upload size={14} />
                                    <span>{agreementUploading ? 'Uploading Agreement...' : 'Upload Agreement PDF'}</span>
                                    <input
                                      type="file"
                                      accept=".pdf,application/pdf"
                                      className="hidden"
                                      disabled={agreementUploading}
                                      onChange={(e) => {
                                        if (e.target.files?.[0]) handleUploadAgreement(collegeDetailData.college.id, e.target.files[0]);
                                      }}
                                    />
                                  </label>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                      </div>
                    </div>
                  )}

                  {/* TAB 2: ASSOCIATED TRAINERS */}
                  {activeTab === 'trainers' && (
                    <div className="space-y-4">
                      {collegeDetailData.trainers?.length === 0 ? (
                        <div className="text-center py-10 text-slate-500 text-xs bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                          No trainers currently assigned to this college.
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden bg-white">
                          <div className="bg-slate-100 px-4 py-2.5 text-[11px] font-bold text-slate-600 grid grid-cols-12">
                            <span className="col-span-3">TRAINER NAME & CODE</span>
                            <span className="col-span-3">DOMAIN / EXPERTISE</span>
                            <span className="col-span-4">CONTACT (EMAIL & PHONE)</span>
                            <span className="col-span-2 text-right">STATUS</span>
                          </div>

                          {collegeDetailData.trainers.map((tr) => (
                            <div key={tr.id} className="p-4 grid grid-cols-12 items-center text-xs hover:bg-slate-50 transition">
                              <div className="col-span-3">
                                <span className="font-mono text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                                  {tr.trainer_id}
                                </span>
                                <h5 className="font-bold text-slate-900 mt-1">{tr.full_name}</h5>
                                <p className="text-[11px] text-slate-500">{tr.designation || 'Corporate Trainer'}</p>
                              </div>

                              <div className="col-span-3">
                                <span className="font-semibold text-slate-700">{tr.domain_expertise || tr.specialization || 'Technical Training'}</span>
                                <p className="text-[10px] text-slate-500">{tr.experience_years ? `${tr.experience_years} Yrs Exp` : 'Professional'}</p>
                              </div>

                              <div className="col-span-4 space-y-0.5 text-slate-600">
                                <p className="flex items-center gap-1"><Mail size={12} className="text-slate-400" /> {tr.email || tr.user_email || 'N/A'}</p>
                                <p className="flex items-center gap-1 font-mono"><Phone size={12} className="text-slate-400" /> {tr.mobile || tr.user_phone || 'N/A'}</p>
                              </div>

                              <div className="col-span-2 text-right">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${tr.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                                  }`}>
                                  {tr.status || 'Active'}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 3: ENROLLED STUDENTS */}
                  {activeTab === 'students' && (
                    <div className="space-y-4">
                      {collegeDetailData.students?.length === 0 ? (
                        <div className="text-center py-10 text-slate-500 text-xs bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                          No students enrolled for this college yet.
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden bg-white">
                          <div className="bg-slate-100 px-4 py-2.5 text-[11px] font-bold text-slate-600 grid grid-cols-12">
                            <span className={user?.role === 'admin' ? "col-span-3" : "col-span-4"}>STUDENT NAME & ID</span>
                            <span className={user?.role === 'admin' ? "col-span-3" : "col-span-4"}>DEPARTMENT & DEGREE</span>
                            <span className="col-span-2">CGPA</span>
                            <span className="col-span-2">STATUS</span>
                            {user?.role === 'admin' && <span className="col-span-2 text-right">PASSWORD</span>}
                          </div>

                          {collegeDetailData.students.map((stu) => (
                            <div key={stu.id} className="p-4 grid grid-cols-12 items-center text-xs hover:bg-slate-50 transition">
                              <div className={user?.role === 'admin' ? "col-span-3" : "col-span-4"}>
                                <span className="font-mono text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                                  {stu.student_id}
                                </span>
                                <h5 className="font-bold text-slate-900 mt-1">{stu.full_name}</h5>
                                <p className="text-[11px] text-slate-500">{stu.email}</p>
                              </div>

                              <div className={user?.role === 'admin' ? "col-span-3" : "col-span-4"}>
                                <span className="font-semibold text-slate-800">{stu.department || 'Computer Science'}</span>
                                <p className="text-[10px] text-slate-500">{stu.degree || 'B.E / B.Tech'}</p>
                              </div>

                              <div className="col-span-2">
                                <span className="font-extrabold text-slate-800">{stu.cgpa ? `${stu.cgpa} CGPA` : 'N/A'}</span>
                              </div>

                              <div className="col-span-2">
                                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${stu.placement_status === 'placed'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : stu.placement_status === 'in_process'
                                      ? 'bg-blue-100 text-blue-800'
                                      : 'bg-amber-100 text-amber-800'
                                  }`}>
                                  {stu.placement_status || 'Eligible'}
                                </span>
                              </div>

                              {user?.role === 'admin' && (
                                <div className="col-span-2 text-right">
                                  <span className="font-mono font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded-lg border border-slate-200 text-[11px]">
                                    {stu.plain_password || 'student123'}
                                  </span>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="bg-slate-50 p-4 border-t border-slate-200 flex items-center justify-between shrink-0">
              <div>
                {['admin', 'staff'].includes(user?.role) && collegeDetailData?.college && (
                  <div className="flex items-center gap-2">
                    {collegeDetailData.college.kyc_status !== 'verified' ? (
                      <button
                        onClick={() => handleApproveCollege(collegeDetailData.college.id, collegeDetailData.college.college_name)}
                        disabled={actionLoading === collegeDetailData.college.id}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 size={15} /> {actionLoading === collegeDetailData.college.id ? 'Approving...' : 'Approve & Enable Login'}
                      </button>
                    ) : (
                      <button
                        onClick={() => handleRejectCollege(collegeDetailData.college.id, collegeDetailData.college.college_name)}
                        disabled={actionLoading === collegeDetailData.college.id}
                        className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold transition flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <XCircle size={14} /> Revoke / Deactivate College
                      </button>
                    )}
                  </div>
                )}
              </div>

              <button
                onClick={closeDetailModal}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-semibold transition cursor-pointer"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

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

      {/* Invite Modal */}
      <InviteLinkModal isOpen={showInviteModal} onClose={() => setShowInviteModal(false)} defaultRole="college" />
    </div>
  );
};
