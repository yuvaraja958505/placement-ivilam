import React, { useState, useEffect } from 'react';
import API from '../../services/api';
import { 
  FileCheck, Upload, CheckCircle2, XCircle, Clock, Eye, AlertCircle, 
  Search, ShieldCheck, GraduationCap, UserCheck, Building2, RefreshCw, X, FileText,
  User, Check, Phone, Mail, Building, Tag, ShieldAlert, Sparkles, AlertTriangle
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const KYCManagementPage = () => {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Role & Filter state
  const [activeRoleTab, setActiveRoleTab] = useState('student'); // 'student', 'trainer', 'college'
  const [filterStatus, setFilterStatus] = useState('');
  const [search, setSearch] = useState('');

  // Profile View Modal State
  const [selectedProfile, setSelectedProfile] = useState(null);

  // Upload Modal inside Profile View
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [docName, setDocName] = useState('Aadhaar / Gov ID Card');
  const [docCode, setDocCode] = useState('gov_id');
  const [uploading, setUploading] = useState(false);

  // Confirmation Popup Modal State
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    actionType: null, // 'verify_profile' | 'reject_profile' | 'verify_doc' | 'reject_doc'
    targetId: null,   // user_id or kyc_id
    targetName: '',   // e.g. "Rahul Sharma"
    targetCode: '',   // e.g. "STU-00003"
    docTitle: '',     // Document name if doc action
    rejectionReason: '',
    processing: false
  });

  useEffect(() => {
    fetchKYC();
  }, [activeRoleTab, filterStatus]);

  const fetchKYC = async () => {
    setLoading(true);
    try {
      let url = `/kyc/index.php?status=${encodeURIComponent(filterStatus)}`;
      if (activeRoleTab) {
        url += `&target_role=${encodeURIComponent(activeRoleTab)}`;
      }
      const res = await API.get(url);
      if (res.data.success) {
        setRecords(res.data.data || []);
      }
    } catch (e) {
      console.error('Failed to fetch KYC records:', e);
    } finally {
      setLoading(false);
    }
  };

  // Group records by User ID / Profile Owner
  const groupedProfilesMap = {};
  records.forEach((rec) => {
    const userId = rec.user_id;
    if (!groupedProfilesMap[userId]) {
      groupedProfilesMap[userId] = {
        user_id: rec.user_id,
        owner_name: rec.owner_name || rec.unique_id,
        owner_code: rec.owner_code || rec.unique_id,
        user_role: rec.user_role || activeRoleTab,
        email: rec.email || '',
        mobile: rec.mobile || '',
        college_name: rec.college_name || '',
        department: rec.department || rec.specialization || '',
        degree: rec.degree || rec.qualification || '',
        profile_kyc_status: rec.profile_kyc_status || 'pending',
        docs: [],
        latest_date: rec.uploaded_at
      };
    }
    groupedProfilesMap[userId].docs.push(rec);
    if (new Date(rec.uploaded_at) > new Date(groupedProfilesMap[userId].latest_date)) {
      groupedProfilesMap[userId].latest_date = rec.uploaded_at;
    }
  });

  const groupedProfiles = Object.values(groupedProfilesMap);

  // Sync selectedProfile state if updated
  useEffect(() => {
    if (selectedProfile) {
      const updated = groupedProfiles.find(p => p.user_id === selectedProfile.user_id);
      if (updated) setSelectedProfile(updated);
    }
  }, [records]);

  // Open Confirmation Modals
  const openApproveProfileModal = (prof) => {
    setConfirmModal({
      isOpen: true,
      actionType: 'verify_profile',
      targetId: prof.user_id,
      targetName: prof.owner_name,
      targetCode: prof.owner_code,
      docTitle: '',
      rejectionReason: '',
      processing: false
    });
  };

  const openRejectProfileModal = (prof) => {
    setConfirmModal({
      isOpen: true,
      actionType: 'reject_profile',
      targetId: prof.user_id,
      targetName: prof.owner_name,
      targetCode: prof.owner_code,
      docTitle: '',
      rejectionReason: 'Uploaded KYC document image/text is unclear or invalid.',
      processing: false
    });
  };

  const openApproveDocModal = (doc, prof) => {
    setConfirmModal({
      isOpen: true,
      actionType: 'verify_doc',
      targetId: doc.id,
      targetName: prof?.owner_name || 'Profile',
      targetCode: prof?.owner_code || doc.kyc_id,
      docTitle: `${doc.document_name} (${doc.kyc_id})`,
      rejectionReason: '',
      processing: false
    });
  };

  const openRejectDocModal = (doc, prof) => {
    setConfirmModal({
      isOpen: true,
      actionType: 'reject_doc',
      targetId: doc.id,
      targetName: prof?.owner_name || 'Profile',
      targetCode: prof?.owner_code || doc.kyc_id,
      docTitle: `${doc.document_name} (${doc.kyc_id})`,
      rejectionReason: 'Document file is unreadable, blurred, or incorrect.',
      processing: false
    });
  };

  // Execute Confirmation Action
  const handleExecuteConfirmation = async () => {
    const { actionType, targetId, rejectionReason } = confirmModal;
    
    if ((actionType === 'reject_profile' || actionType === 'reject_doc') && !rejectionReason.trim()) {
      alert("Please provide a rejection reason.");
      return;
    }

    setConfirmModal(prev => ({ ...prev, processing: true }));

    try {
      let payload = {};
      if (actionType === 'verify_profile') {
        payload = { user_id: targetId, action: 'verify_profile' };
      } else if (actionType === 'reject_profile') {
        payload = { user_id: targetId, action: 'reject_profile', rejection_reason: rejectionReason };
      } else if (actionType === 'verify_doc') {
        payload = { kyc_id: targetId, action: 'verify' };
      } else if (actionType === 'reject_doc') {
        payload = { kyc_id: targetId, action: 'reject', rejection_reason: rejectionReason };
      }

      const res = await API.post('/kyc/verify.php', payload);
      if (res.data.success) {
        setConfirmModal({ isOpen: false, actionType: null, targetId: null, targetName: '', targetCode: '', docTitle: '', rejectionReason: '', processing: false });
        fetchKYC();
      } else {
        alert(res.data.message || 'Operation failed.');
        setConfirmModal(prev => ({ ...prev, processing: false }));
      }
    } catch (e) {
      alert("Action execution failed.");
      setConfirmModal(prev => ({ ...prev, processing: false }));
    }
  };

  // Handle Document Upload
  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) return alert("Please select a PDF or Image file to upload.");

    const formData = new FormData();
    formData.append('document_file', selectedFile);
    formData.append('document_name', docName);
    formData.append('doc_type_code', docCode);
    if (selectedProfile) {
      formData.append('target_user_id', selectedProfile.user_id);
    }

    setUploading(true);
    try {
      const res = await API.post('/kyc/upload.php', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data.success) {
        alert("KYC Document uploaded successfully!");
        setShowUploadModal(false);
        setSelectedFile(null);
        fetchKYC();
      } else {
        alert(res.data.message);
      }
    } catch (e) {
      alert("Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  // Filter profiles by search
  const filteredProfiles = groupedProfiles.filter(profile => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      profile.owner_name?.toLowerCase().includes(q) ||
      profile.owner_code?.toLowerCase().includes(q) ||
      profile.email?.toLowerCase().includes(q) ||
      profile.college_name?.toLowerCase().includes(q) ||
      profile.docs.some(d => d.document_name?.toLowerCase().includes(q) || d.kyc_id?.toLowerCase().includes(q))
    );
  });

  // Calculate Metrics
  const totalProfilesCount = groupedProfiles.length;
  const totalDocsCount = records.length;
  const verifiedProfilesCount = groupedProfiles.filter(p => p.profile_kyc_status === 'verified').length;
  const pendingProfilesCount = groupedProfiles.filter(p => p.profile_kyc_status === 'pending').length;
  const rejectedProfilesCount = groupedProfiles.filter(p => p.profile_kyc_status === 'rejected').length;

  const isAdminOrStaff = ['admin', 'staff'].includes(user?.role);

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl mx-auto">
      
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-200 p-4 sm:p-5 rounded-2xl shadow-xs">
        <div>
          <div className="flex items-center gap-2.5 text-rose-600">
            <FileCheck size={24} className="p-1 bg-rose-50 rounded-lg text-rose-600 border border-rose-200" />
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">KYC Profile Verification & Upload Center</h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Grouped Profile ID verification view. View, upload, approve, or reject KYC document profiles for Students, Trainers, and Colleges.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchKYC}
            className="p-2.5 text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
            title="Refresh List"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Role Navigation Tabs (Student, Trainer, College) */}
      <div className="flex items-center justify-between gap-4 flex-wrap bg-white border border-slate-200 p-3 rounded-2xl shadow-xs">
        <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-xl text-xs font-bold">
          <button
            onClick={() => setActiveRoleTab('student')}
            className={`px-4 py-2 rounded-lg transition flex items-center gap-2 ${
              activeRoleTab === 'student' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <GraduationCap size={16} /> Student KYC Profiles
          </button>
          <button
            onClick={() => setActiveRoleTab('trainer')}
            className={`px-4 py-2 rounded-lg transition flex items-center gap-2 ${
              activeRoleTab === 'trainer' ? 'bg-amber-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserCheck size={16} /> Trainer KYC Profiles
          </button>
          <button
            onClick={() => setActiveRoleTab('college')}
            className={`px-4 py-2 rounded-lg transition flex items-center gap-2 ${
              activeRoleTab === 'college' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 size={16} /> College KYC Profiles
          </button>
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-2">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:bg-white focus:ring-2 focus:ring-rose-500"
          >
            <option value="">All Verification Statuses</option>
            <option value="pending">Pending Profile Review</option>
            <option value="verified">Verified (Approved) Profiles</option>
            <option value="rejected">Rejected Profiles</option>
          </select>
        </div>
      </div>

      {/* KPI Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1 font-medium">
            <span>Total Profiles / Docs</span>
            <FileText size={16} className="text-slate-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{totalProfilesCount} <span className="text-xs font-normal text-slate-500">({totalDocsCount} files)</span></p>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1 font-medium">
            <span>Verified & Approved</span>
            <CheckCircle2 size={16} className="text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-600">{verifiedProfilesCount}</p>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1 font-medium">
            <span>Pending Review</span>
            <Clock size={16} className="text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-amber-600">{pendingProfilesCount}</p>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1 font-medium">
            <span>Rejected Profiles</span>
            <XCircle size={16} className="text-rose-600" />
          </div>
          <p className="text-2xl font-bold text-rose-600">{rejectedProfilesCount}</p>
        </div>
      </div>

      {/* Search Input */}
      <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs flex items-center justify-between gap-4">
        <div className="relative w-full sm:w-96">
          <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${activeRoleTab.toUpperCase()} Profile ID, Name, College, Document...`}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-rose-500"
          />
        </div>
      </div>

      {/* GROUPED PROFILE KYC TABLE */}
      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-500 font-semibold space-y-2">
          <RefreshCw size={24} className="animate-spin text-rose-600 mx-auto" />
          <p>Loading {activeRoleTab} KYC Profile records...</p>
        </div>
      ) : filteredProfiles.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center space-y-4 max-w-lg mx-auto shadow-xs">
          <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto border border-rose-200">
            <FileCheck size={32} />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">No {activeRoleTab.toUpperCase()} Profile KYC Records Found</h3>
            <p className="text-xs text-slate-500 mt-1">
              {search || filterStatus
                ? `No ${activeRoleTab} KYC profiles match your active search or filters.`
                : `There are currently no KYC profiles submitted for ${activeRoleTab}s.`}
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Profile ID & Owner</th>
                  <th className="px-4 py-3">Role & Entity</th>
                  <th className="px-4 py-3">Uploaded Proofs & Documents</th>
                  <th className="px-4 py-3">Latest Upload</th>
                  <th className="px-4 py-3">Overall Profile Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProfiles.map((prof) => (
                  <tr key={prof.user_id} className="hover:bg-rose-50/40 transition">
                    
                    {/* Profile ID & Owner */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center font-bold text-sm shrink-0">
                          {prof.owner_name?.charAt(0) || 'U'}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                            {prof.owner_name}
                            <span className="font-mono text-[11px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md">
                              {prof.owner_code}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">{prof.email}</div>
                        </div>
                      </div>
                    </td>

                    {/* Role & Entity */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                        {prof.user_role}
                      </span>
                      {prof.college_name && (
                        <div className="text-[11px] text-slate-600 font-medium mt-1 flex items-center gap-1">
                          <Building size={12} className="text-slate-400" /> {prof.college_name}
                        </div>
                      )}
                    </td>

                    {/* Uploaded Documents List */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className="bg-rose-100 text-rose-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-rose-200 shrink-0">
                          {prof.docs.length} Proofs Uploaded
                        </span>
                        {prof.docs.slice(0, 2).map((doc, idx) => (
                          <span key={idx} className="bg-slate-100 text-slate-700 text-[10px] px-1.5 py-0.5 rounded font-medium border border-slate-200 truncate max-w-[150px]" title={doc.document_name}>
                            {doc.document_name}
                          </span>
                        ))}
                        {prof.docs.length > 2 && (
                          <span 
                            className="bg-slate-100 text-slate-600 text-[10px] px-1.5 py-0.5 rounded font-semibold border border-slate-200 shrink-0 cursor-help" 
                            title={prof.docs.map(d => d.document_name).join(', ')}
                          >
                            +{prof.docs.length - 2} more
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Latest Upload Date */}
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap text-[11px]">
                      {prof.latest_date ? new Date(prof.latest_date).toLocaleDateString() : 'N/A'}
                    </td>

                    {/* Profile Status */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border ${
                        prof.profile_kyc_status === 'verified' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' :
                        prof.profile_kyc_status === 'rejected' ? 'bg-rose-100 text-rose-800 border-rose-200' : 'bg-amber-100 text-amber-800 border-amber-200'
                      }`}>
                        {prof.profile_kyc_status || 'pending'}
                      </span>
                    </td>

                    {/* Action Buttons */}
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                      <button
                        onClick={() => setSelectedProfile(prof)}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-3 py-1.5 rounded-xl shadow-xs transition inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Eye size={14} /> View Profile KYC ({prof.docs.length})
                      </button>

                      {isAdminOrStaff && prof.profile_kyc_status !== 'verified' && (
                        <button
                          onClick={() => openApproveProfileModal(prof)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3 py-1.5 rounded-xl shadow-xs transition cursor-pointer"
                        >
                          Approve Profile
                        </button>
                      )}

                      {isAdminOrStaff && prof.profile_kyc_status !== 'rejected' && (
                        <button
                          onClick={() => openRejectProfileModal(prof)}
                          className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold px-3 py-1.5 rounded-xl shadow-xs transition cursor-pointer"
                        >
                          Reject Profile
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-slate-50 px-4 py-3 border-t border-slate-200 text-xs text-slate-500 font-semibold flex items-center justify-between">
            <span>Showing {filteredProfiles.length} KYC Profile IDs ({records.length} total document files)</span>
            <span className="font-mono text-[11px] text-slate-400">Aggregated View: Profile ID</span>
          </div>
        </div>
      )}

      {/* FULL PROFILE KYC DETAIL & VERIFICATION MODAL */}
      {selectedProfile && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in duration-200">
            
            {/* Modal Header Banner */}
            <div className="bg-slate-900 text-white p-6 flex items-start justify-between relative shrink-0">
              <div className="space-y-1.5 pr-8">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="bg-indigo-500/20 text-indigo-300 font-mono text-xs font-bold px-2.5 py-0.5 rounded-lg border border-indigo-500/30">
                    {selectedProfile.owner_code}
                  </span>
                  <span className="bg-slate-700 text-slate-200 text-xs font-bold uppercase px-2.5 py-0.5 rounded-lg">
                    {selectedProfile.user_role} PROFILE
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-lg text-xs font-bold uppercase ${
                    selectedProfile.profile_kyc_status === 'verified' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                    selectedProfile.profile_kyc_status === 'rejected' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                    'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  }`}>
                    KYC Status: {selectedProfile.profile_kyc_status || 'Pending'}
                  </span>
                </div>
                
                <h2 className="text-xl font-black tracking-tight">{selectedProfile.owner_name}</h2>
                
                <div className="flex items-center gap-4 text-xs text-slate-300 flex-wrap pt-1">
                  {selectedProfile.email && (
                    <span className="flex items-center gap-1"><Mail size={13} className="text-indigo-400" /> {selectedProfile.email}</span>
                  )}
                  {selectedProfile.mobile && (
                    <span className="flex items-center gap-1"><Phone size={13} className="text-indigo-400" /> {selectedProfile.mobile}</span>
                  )}
                  {selectedProfile.college_name && (
                    <span className="flex items-center gap-1"><Building size={13} className="text-indigo-400" /> {selectedProfile.college_name}</span>
                  )}
                </div>
              </div>

              <button 
                onClick={() => setSelectedProfile(null)}
                className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-white/10 transition cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body & Documents */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 bg-slate-50">

              {/* Action Bar for Admin/Staff inside Modal */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Profile Verification Actions</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">Approve or Reject the entire profile KYC after reviewing all submitted proof documents.</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowUploadModal(true)}
                    className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload size={14} /> Upload Doc to Profile
                  </button>

                  {isAdminOrStaff && selectedProfile.profile_kyc_status !== 'verified' && (
                    <button
                      onClick={() => openApproveProfileModal(selectedProfile)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 size={15} /> Approve Profile KYC
                    </button>
                  )}

                  {isAdminOrStaff && selectedProfile.profile_kyc_status !== 'rejected' && (
                    <button
                      onClick={() => openRejectProfileModal(selectedProfile)}
                      className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <XCircle size={15} /> Reject Profile KYC
                    </button>
                  )}
                </div>
              </div>

              {/* Uploaded Documents Grid */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <FileText size={16} className="text-indigo-600" /> Uploaded KYC Proof Documents ({selectedProfile.docs.length})
                  </h3>
                  <span className="text-xs text-slate-500 font-medium">Profile ID: #{selectedProfile.user_id}</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedProfile.docs.map((doc) => (
                    <div 
                      key={doc.id}
                      className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3 flex flex-col justify-between hover:border-indigo-300 transition"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between">
                          <div>
                            <span className="font-mono text-[10px] text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded font-bold">
                              {doc.kyc_id}
                            </span>
                            <h4 className="font-bold text-slate-900 text-xs mt-1.5">{doc.document_name}</h4>
                            <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded inline-block mt-0.5">
                              {doc.doc_type_code}
                            </span>
                          </div>

                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                            doc.status === 'verified' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' :
                            doc.status === 'rejected' ? 'bg-rose-100 text-rose-800 border-rose-200' : 'bg-amber-100 text-amber-800 border-amber-200'
                          }`}>
                            {doc.status}
                          </span>
                        </div>

                        <div className="text-[11px] text-slate-500 space-y-0.5 pt-1">
                          <p><span className="font-semibold text-slate-700">Filename:</span> <span className="font-mono text-slate-800">{doc.original_filename}</span></p>
                          <p><span className="font-semibold text-slate-700">Uploaded:</span> {doc.uploaded_at ? new Date(doc.uploaded_at).toLocaleString() : 'N/A'}</p>
                          {doc.status === 'rejected' && doc.rejection_reason && (
                            <p className="text-rose-600 font-semibold pt-1">Rejection Reason: {doc.rejection_reason}</p>
                          )}
                        </div>
                      </div>

                      {/* File Preview & Individual Document Approve / Reject Actions */}
                      <div className="pt-3 border-t border-slate-100 flex flex-col gap-2.5">
                        <a
                          href={doc.file_path}
                          target="_blank"
                          rel="noreferrer"
                          className="w-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold py-1.5 px-3 rounded-xl transition inline-flex items-center justify-center gap-1.5"
                        >
                          <Eye size={14} /> Open & View File
                        </a>

                        {isAdminOrStaff && (
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              onClick={() => openApproveDocModal(doc, selectedProfile)}
                              disabled={doc.status === 'verified'}
                              className={`flex-1 py-1.5 px-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                                doc.status === 'verified'
                                  ? 'bg-emerald-50 text-emerald-600 border border-emerald-200 opacity-80 cursor-default'
                                  : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                              }`}
                            >
                              <CheckCircle2 size={14} /> {doc.status === 'verified' ? 'Approved' : 'Approve Document'}
                            </button>

                            <button
                              onClick={() => openRejectDocModal(doc, selectedProfile)}
                              disabled={doc.status === 'rejected'}
                              className={`flex-1 py-1.5 px-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                                doc.status === 'rejected'
                                  ? 'bg-rose-50 text-rose-600 border border-rose-200 opacity-80 cursor-default'
                                  : 'bg-rose-600 hover:bg-rose-700 text-white shadow-xs'
                              }`}
                            >
                              <XCircle size={14} /> {doc.status === 'rejected' ? 'Rejected' : 'Reject Document'}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="bg-slate-100 px-6 py-4 border-t border-slate-200 flex items-center justify-between shrink-0 text-xs">
              <span className="text-slate-500 font-semibold">Viewing Profile ID #{selectedProfile.user_id} ({selectedProfile.owner_name})</span>
              <button
                onClick={() => setSelectedProfile(null)}
                className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-5 py-2 rounded-xl transition cursor-pointer"
              >
                Close Profile KYC View
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION POPUP MODAL */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 z-70 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in duration-150">
            
            {/* Header */}
            <div className={`p-5 flex items-start justify-between border-b ${
              confirmModal.actionType?.includes('verify')
                ? 'bg-emerald-50/80 border-emerald-100 text-emerald-900'
                : 'bg-rose-50/80 border-rose-100 text-rose-900'
            }`}>
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-2xl ${
                  confirmModal.actionType?.includes('verify')
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20'
                    : 'bg-rose-600 text-white shadow-md shadow-rose-500/20'
                }`}>
                  {confirmModal.actionType?.includes('verify') ? <CheckCircle2 size={22} /> : <ShieldAlert size={22} />}
                </div>
                <div>
                  <h3 className="text-base font-extrabold">
                    {confirmModal.actionType === 'verify_profile' && 'Confirm Profile KYC Approval'}
                    {confirmModal.actionType === 'reject_profile' && 'Confirm Profile KYC Rejection'}
                    {confirmModal.actionType === 'verify_doc' && 'Confirm Document Approval'}
                    {confirmModal.actionType === 'reject_doc' && 'Confirm Document Rejection'}
                  </h3>
                  <p className="text-xs opacity-80 font-medium">Please review details before confirming this verification status update.</p>
                </div>
              </div>

              <button
                onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-xl transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Content Details */}
            <div className="p-6 space-y-4 text-xs">
              
              {/* Target Info Summary Card */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-slate-900 text-sm">{confirmModal.targetName}</span>
                  <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md">
                    {confirmModal.targetCode}
                  </span>
                </div>

                {confirmModal.docTitle && (
                  <div className="pt-1.5 border-t border-slate-200/80 flex items-center gap-2 text-slate-700 font-semibold">
                    <FileText size={14} className="text-indigo-600" />
                    <span>Document: {confirmModal.docTitle}</span>
                  </div>
                )}
              </div>

              {/* Action Prompt Description */}
              <p className="text-slate-600 text-xs leading-relaxed">
                {confirmModal.actionType === 'verify_profile' && (
                  <>Are you sure you want to approve and mark the entire KYC profile for <strong className="text-slate-900">{confirmModal.targetName}</strong> as <span className="text-emerald-700 font-bold uppercase">Verified</span>? All uploaded documents under this profile will be marked verified.</>
                )}
                {confirmModal.actionType === 'reject_profile' && (
                  <>Are you sure you want to reject the KYC profile for <strong className="text-slate-900">{confirmModal.targetName}</strong>? Please provide a reason below for the user.</>
                )}
                {confirmModal.actionType === 'verify_doc' && (
                  <>Are you sure you want to approve <strong className="text-slate-900">{confirmModal.docTitle}</strong> as <span className="text-emerald-700 font-bold uppercase">Verified</span>?</>
                )}
                {confirmModal.actionType === 'reject_doc' && (
                  <>Are you sure you want to reject <strong className="text-slate-900">{confirmModal.docTitle}</strong>? Please enter feedback/reason for rejection.</>
                )}
              </p>

              {/* Rejection Reason Field (if rejection action) */}
              {(confirmModal.actionType === 'reject_profile' || confirmModal.actionType === 'reject_doc') && (
                <div className="space-y-1.5 pt-1">
                  <label className="font-bold text-slate-800 block text-xs">Rejection Feedback / Reason *</label>
                  <textarea
                    rows={3}
                    value={confirmModal.rejectionReason}
                    onChange={(e) => setConfirmModal(prev => ({ ...prev, rejectionReason: e.target.value }))}
                    placeholder="Enter reason why this document or profile is rejected..."
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-rose-500 font-medium"
                  />
                </div>
              )}

            </div>

            {/* Footer Buttons */}
            <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                disabled={confirmModal.processing}
                className="px-4 py-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-slate-700 font-semibold cursor-pointer transition text-xs"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleExecuteConfirmation}
                disabled={confirmModal.processing}
                className={`px-5 py-2 rounded-xl text-xs font-bold text-white shadow-md transition cursor-pointer flex items-center gap-1.5 ${
                  confirmModal.actionType?.includes('verify')
                    ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20'
                    : 'bg-rose-600 hover:bg-rose-700 shadow-rose-500/20'
                }`}
              >
                {confirmModal.processing ? (
                  <RefreshCw size={14} className="animate-spin" />
                ) : confirmModal.actionType?.includes('verify') ? (
                  <CheckCircle2 size={15} />
                ) : (
                  <XCircle size={15} />
                )}
                {confirmModal.processing ? 'Processing...' : confirmModal.actionType?.includes('verify') ? 'Confirm Approve' : 'Confirm Reject'}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* UPLOAD MODAL INSIDE PROFILE */}
      {showUploadModal && (
        <div className="fixed inset-0 z-60 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Upload KYC Document</h3>
                {selectedProfile && (
                  <p className="text-xs text-indigo-600 font-semibold mt-0.5">Target Profile: {selectedProfile.owner_name} ({selectedProfile.owner_code})</p>
                )}
              </div>
              <button onClick={() => setShowUploadModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpload} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Document Type *</label>
                <select
                  value={docName}
                  onChange={(e) => {
                    setDocName(e.target.value);
                    setDocCode(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '_'));
                  }}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                >
                  {activeRoleTab === 'student' && (
                    <>
                      <option value="Aadhaar / Gov ID Card">Aadhaar / Government ID Card</option>
                      <option value="College Student ID Card">College Student ID Card</option>
                      <option value="10th SSLC Certificate">10th SSLC Certificate</option>
                      <option value="12th HSC / Diploma Marksheet">12th HSC / Diploma Marksheet</option>
                      <option value="Semester Consolidated Marksheet">Semester Consolidated Marksheet</option>
                      <option value="Graduation Certificate">Graduation Certificate</option>
                      <option value="Student Resume">Updated Student Resume (PDF)</option>
                      <option value="Experience Certificate">Experience Certificate</option>
                      <option value="Digital Signature">Digital Signature</option>
                    </>
                  )}
                  {activeRoleTab === 'trainer' && (
                    <>
                      <option value="Government ID Proof">Government ID Proof (Aadhaar/PAN)</option>
                      <option value="Highest Qualification Certificate">Highest Qualification Certificate</option>
                      <option value="Experience Certificate">Experience Certificate Letter</option>
                      <option value="Trainer Certification">Technical Trainer Certification</option>
                      <option value="Digital Signature">Digital Signature</option>
                    </>
                  )}
                  {activeRoleTab === 'college' && (
                    <>
                      <option value="College Registration Certificate">College Registration Certificate</option>
                      <option value="University Affiliation Letter">University Affiliation Letter</option>
                      <option value="Principal Approval Letter">Principal Approval Letter</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Select Document File (PDF, JPG, PNG) *</label>
                <input
                  type="file"
                  required
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => setSelectedFile(e.target.files[0])}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setShowUploadModal(false)} className="px-4 py-2 bg-slate-100 rounded-xl text-slate-700 font-semibold">
                  Cancel
                </button>
                <button type="submit" disabled={uploading} className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-md shadow-indigo-500/20">
                  {uploading ? 'Uploading...' : 'Submit Document to Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
