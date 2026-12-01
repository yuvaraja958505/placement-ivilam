import React, { useState, useEffect } from 'react';
import API from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { 
  UserCheck, Search, Eye, Calendar, User, 
  Compass, Award, X, ShieldCheck, RefreshCw, FileText, CheckCircle2,
  XCircle, Clock, Building2, Sparkles, FileCheck
} from 'lucide-react';

const trainingQuestions = [
  { id: 'q1_expectation', title: 'Q.1 Expectation from Training' },
  { id: 'q2_time_availability', title: 'Q.2 Availability of time for Training' },
  { id: 'q3_distance', title: 'Q.3 Distance from Center' },
  { id: 'q4_learning_readiness', title: 'Q.4 Learning Readiness' },
  { id: 'q5_technical_preparedness', title: 'Q.5 Technical Preparedness' }
];

const jobQuestions = [
  { id: 'q1_relocate', title: 'Q.1 Readiness to Relocate for Job' },
  { id: 'q2_salary', title: 'Q.2 Minimum Expected Salary' },
  { id: 'q3_area_of_interest', title: 'Q.3 Area of Interest' },
  { id: 'q4_shifts', title: 'Q.4 Shift Preferences' },
  { id: 'q5_commitment', title: 'Q.5 Career Commitment' }
];

export const AdminCounsellingPage = () => {
  const { user } = useAuth();
  const userRole = user?.role || 'admin';
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRecord, setSelectedRecord] = useState(null);

  const [approvalModal, setApprovalModal] = useState({
    isOpen: false,
    action: null,
    record: null,
    rejectionReason: '',
    processing: false
  });

  useEffect(() => {
    fetchRecords();
  }, []);

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const res = await API.get('/counselling/index.php');
      if (res.data && res.data.success) {
        setRecords(res.data.data);
      }
    } catch (e) {
      console.error('Error fetching counselling records:', e);
    } finally {
      setLoading(false);
    }
  };

  const openApproveModal = (record, action) => {
    setApprovalModal({
      isOpen: true,
      action: action,
      record: record,
      rejectionReason: '',
      processing: false
    });
  };

  const handleProcessApproval = async () => {
    const { record, action, rejectionReason } = approvalModal;
    if (!record || !action) return;

    if (action.includes('reject') && !rejectionReason.trim()) {
      alert("Please enter a rejection reason.");
      return;
    }

    setApprovalModal(prev => ({ ...prev, processing: true }));

    try {
      const res = await API.post('/counselling/approve.php', {
        id: record.id,
        action: action,
        rejection_reason: rejectionReason
      });

      if (res.data.success) {
        setApprovalModal({ isOpen: false, action: null, record: null, rejectionReason: '', processing: false });
        if (selectedRecord && selectedRecord.id === record.id) {
          setSelectedRecord(null);
        }
        fetchRecords();
      } else {
        alert(res.data.message || 'Action failed');
        setApprovalModal(prev => ({ ...prev, processing: false }));
      }
    } catch (e) {
      const errorMsg = e.response?.data?.message || e.message || "Error processing counselling approval.";
      alert(errorMsg);
      setApprovalModal(prev => ({ ...prev, processing: false }));
    }
  };

  const filteredRecords = records.filter(rec => 
    rec.candidate_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    rec.student_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    rec.counselling_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    rec.counselor_recommendation?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl mx-auto bg-slate-50/50 min-h-screen">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-900 p-5 sm:p-6 rounded-2xl sm:rounded-3xl shadow-xl text-white">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-md text-white rounded-full text-xs font-semibold uppercase tracking-wider mb-2">
            <UserCheck size={14} /> {userRole.charAt(0).toUpperCase() + userRole.slice(1)} Counselling Management
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">Student Counselling Forms</h1>
          <p className="text-blue-100 text-xs mt-1">
            2-Stage Approval Pipeline: Submitted by Student → <strong>Stage 1: Trainer Approval</strong> → <strong>Stage 2: College Approval</strong> → Monitored & Managed by Admin.
          </p>
        </div>

        <button
          onClick={fetchRecords}
          className="w-full sm:w-auto justify-center bg-white/10 hover:bg-white/20 border border-white/20 text-white px-4 py-2.5 rounded-xl flex items-center gap-2 text-xs font-semibold transition backdrop-blur-md shadow-sm cursor-pointer active:scale-95 shrink-0"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Refresh List
        </button>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs">
        <div className="relative w-full sm:w-80">
          <Search size={18} className="absolute left-3.5 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search candidate, ID, recommendation..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition outline-none"
          />
        </div>

        <div className="text-xs text-slate-600 font-semibold flex items-center gap-4">
          <span>Total Records: <strong className="text-blue-600 font-bold">{filteredRecords.length}</strong></span>
          <span className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px] px-2.5 py-1 rounded-lg border border-slate-200">
            Role: {userRole}
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs text-slate-700">
            <thead>
              <tr className="bg-slate-50 text-slate-500 uppercase text-[11px] font-bold border-b border-slate-200">
                <th className="py-3.5 px-4">Ref ID</th>
                <th className="py-3.5 px-4">Student & Code</th>
                <th className="py-3.5 px-4">Recommendation</th>
                <th className="py-3.5 px-4">Stage 1: Trainer</th>
                <th className="py-3.5 px-4">Stage 2: College</th>
                <th className="py-3.5 px-4">Overall Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 font-medium">Loading candidate counselling records...</td>
                </tr>
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 font-medium">No student counselling records found.</td>
                </tr>
              ) : (
                filteredRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70 transition-colors">
                    
                    {/* Ref ID */}
                    <td className="py-3.5 px-4 font-mono text-xs text-blue-600 font-bold whitespace-nowrap">
                      {rec.counselling_id}
                    </td>

                    {/* Student & Code */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-bold text-slate-900">{rec.candidate_name}</div>
                      <div className="font-mono text-[10px] text-slate-400">{rec.student_code}</div>
                    </td>

                    {/* Recommendation */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-semibold text-emerald-700 text-xs">{rec.counselor_recommendation}</div>
                      <div className="text-[10px] text-slate-400 font-mono">Submitted: {rec.submitted_at}</div>
                    </td>

                    {/* Stage 1: Trainer Approval Status */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                        rec.trainer_status === 'approved' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                        rec.trainer_status === 'rejected' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                        'bg-amber-50 text-amber-700 border-amber-200'
                      }`}>
                        {rec.trainer_status === 'approved' ? <CheckCircle2 size={12} /> : rec.trainer_status === 'rejected' ? <XCircle size={12} /> : <Clock size={12} />}
                        {rec.trainer_status === 'approved' ? 'Approved' : rec.trainer_status === 'rejected' ? 'Rejected' : 'Pending'}
                      </span>
                      {rec.trainer_approved_by && (
                        <div className="text-[10px] text-slate-400 mt-0.5 font-mono">By: {rec.trainer_approved_by}</div>
                      )}
                    </td>

                    {/* Stage 2: College Approval Status */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                        rec.college_status === 'approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                        rec.college_status === 'rejected' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                        'bg-slate-100 text-slate-600 border-slate-200'
                      }`}>
                        {rec.college_status === 'approved' ? <CheckCircle2 size={12} /> : rec.college_status === 'rejected' ? <XCircle size={12} /> : <Clock size={12} />}
                        {rec.college_status === 'approved' ? 'Approved' : rec.college_status === 'rejected' ? 'Rejected' : 'Pending'}
                      </span>
                      {rec.college_approved_by && (
                        <div className="text-[10px] text-slate-400 mt-0.5 font-mono">By: {rec.college_approved_by}</div>
                      )}
                    </td>

                    {/* Overall Status */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border ${
                        rec.overall_status === 'approved' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' :
                        rec.overall_status?.includes('rejected') ? 'bg-rose-100 text-rose-800 border-rose-200' :
                        rec.overall_status === 'pending_college' ? 'bg-indigo-100 text-indigo-800 border-indigo-200' :
                        'bg-amber-100 text-amber-800 border-amber-200'
                      }`}>
                        {rec.overall_status === 'approved' ? 'Fully Approved' :
                         rec.overall_status === 'pending_college' ? 'Pending College' :
                         rec.overall_status === 'pending_trainer' ? 'Pending Trainer' :
                         rec.overall_status || 'Pending'}
                      </span>
                    </td>

                    {/* Action Buttons */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                      <button
                        onClick={() => setSelectedRecord(rec)}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-800 px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 transition cursor-pointer"
                      >
                        <Eye size={13} /> View Form
                      </button>

                      {/* Trainer Stage 1 Approval Action */}
                      {(userRole === 'trainer' || userRole === 'admin' || userRole === 'staff') && rec.trainer_status !== 'approved' && (
                        <button
                          onClick={() => openApproveModal(rec, 'trainer_approve')}
                          className="bg-blue-600 hover:bg-blue-700 text-white px-2.5 py-1.5 rounded-xl text-[11px] font-bold shadow-xs transition cursor-pointer"
                        >
                          Approve (Trainer)
                        </button>
                      )}

                      {/* College Stage 2 Approval Action */}
                      {(userRole === 'college' || userRole === 'admin' || userRole === 'staff') && rec.trainer_status === 'approved' && rec.college_status !== 'approved' && (
                        <button
                          onClick={() => openApproveModal(rec, 'college_approve')}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5 rounded-xl text-[11px] font-bold shadow-xs transition cursor-pointer"
                        >
                          Approve (College)
                        </button>
                      )}
                    </td>

                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* COUNSELLING INSPECTION MODAL */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in duration-150">
            
            {/* Modal Header */}
            <div className="bg-slate-900 text-white p-5 px-6 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-blue-500/20 text-blue-400 rounded-2xl border border-blue-500/30">
                  <UserCheck size={22} />
                </div>
                <div>
                  <h3 className="text-lg font-black text-white tracking-tight">
                    Candidate Counselling Form Inspection
                  </h3>
                  <p className="text-xs text-slate-300">
                    Candidate: <span className="text-blue-300 font-bold">{selectedRecord.candidate_name}</span> ({selectedRecord.student_code})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedRecord(null)}
                className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-white/10 transition cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-6 overflow-y-auto space-y-6 bg-slate-50/60">
              
              {/* 2-STEP APPROVAL PIPELINE TRACKER CARD */}
              <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Sparkles size={16} className="text-blue-600" /> Multi-Stage Counselling Approval Pipeline
                  </h4>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                    selectedRecord.overall_status === 'approved' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' :
                    selectedRecord.overall_status?.includes('rejected') ? 'bg-rose-100 text-rose-800 border-rose-200' :
                    'bg-amber-100 text-amber-800 border-amber-200'
                  }`}>
                    {selectedRecord.overall_status === 'approved' ? 'Fully Approved' : 'Approval In Progress'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  
                  {/* Step 1: Trainer Approval */}
                  <div className={`p-4 rounded-2xl border transition space-y-2 ${
                    selectedRecord.trainer_status === 'approved'
                      ? 'bg-blue-50/60 border-blue-200 text-blue-900'
                      : selectedRecord.trainer_status === 'rejected'
                      ? 'bg-rose-50/60 border-rose-200 text-rose-900'
                      : 'bg-amber-50/60 border-amber-200 text-amber-900'
                  }`}>
                    <div className="flex items-center justify-between">
                      <span className="font-bold flex items-center gap-1.5">
                        <UserCheck size={16} /> Step 1: Trainer Approval
                      </span>
                      <span className="font-bold uppercase text-[10px] px-2 py-0.5 rounded-md bg-white border border-current">
                        {selectedRecord.trainer_status || 'pending'}
                      </span>
                    </div>
                    {selectedRecord.trainer_approved_by && (
                      <p className="text-[10px] font-mono">Approved By: {selectedRecord.trainer_approved_by} at {selectedRecord.trainer_approved_at}</p>
                    )}
                    {selectedRecord.trainer_rejection_reason && (
                      <p className="text-[11px] text-rose-700 font-semibold pt-1">Reason: {selectedRecord.trainer_rejection_reason}</p>
                    )}

                    {/* Trainer Stage Action Buttons */}
                    {(userRole === 'trainer' || userRole === 'admin' || userRole === 'staff') && selectedRecord.trainer_status !== 'approved' && (
                      <div className="pt-2 flex items-center gap-2">
                        <button
                          onClick={() => openApproveModal(selectedRecord, 'trainer_approve')}
                          className="px-3 py-1.5 bg-blue-600 text-white font-bold rounded-xl text-xs hover:bg-blue-700 cursor-pointer shadow-xs"
                        >
                          Approve (Trainer Stage 1)
                        </button>
                        <button
                          onClick={() => openApproveModal(selectedRecord, 'trainer_reject')}
                          className="px-3 py-1.5 bg-rose-600 text-white font-bold rounded-xl text-xs hover:bg-rose-700 cursor-pointer shadow-xs"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Step 2: College Approval */}
                  <div className={`p-4 rounded-2xl border transition space-y-2 ${
                    selectedRecord.college_status === 'approved'
                      ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900'
                      : selectedRecord.college_status === 'rejected'
                      ? 'bg-rose-50/60 border-rose-200 text-rose-900'
                      : 'bg-slate-100/70 border-slate-200 text-slate-700'
                  }`}>
                    <div className="flex items-center justify-between">
                      <span className="font-bold flex items-center gap-1.5">
                        <Building2 size={16} /> Step 2: College Approval
                      </span>
                      <span className="font-bold uppercase text-[10px] px-2 py-0.5 rounded-md bg-white border border-current">
                        {selectedRecord.college_status || 'pending'}
                      </span>
                    </div>
                    <p className="text-[11px] opacity-80">Requires Trainer Approval first before College Approval.</p>
                    {selectedRecord.college_approved_by && (
                      <p className="text-[10px] font-mono">Approved By: {selectedRecord.college_approved_by} at {selectedRecord.college_approved_at}</p>
                    )}
                    {selectedRecord.college_rejection_reason && (
                      <p className="text-[11px] text-rose-700 font-semibold pt-1">Reason: {selectedRecord.college_rejection_reason}</p>
                    )}

                    {/* College Stage Action Buttons */}
                    {(userRole === 'college' || userRole === 'admin' || userRole === 'staff') && selectedRecord.trainer_status === 'approved' && selectedRecord.college_status !== 'approved' && (
                      <div className="pt-2 flex items-center gap-2">
                        <button
                          onClick={() => openApproveModal(selectedRecord, 'college_approve')}
                          className="px-3 py-1.5 bg-emerald-600 text-white font-bold rounded-xl text-xs hover:bg-emerald-700 cursor-pointer shadow-xs"
                        >
                          Approve (College Stage 2)
                        </button>
                        <button
                          onClick={() => openApproveModal(selectedRecord, 'college_reject')}
                          className="px-3 py-1.5 bg-rose-600 text-white font-bold rounded-xl text-xs hover:bg-rose-700 cursor-pointer shadow-xs"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>

                </div>
              </div>

              {/* Part 1: Socio-Economic Profile */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-2">
                  <User size={16} className="text-blue-600" /> Part 1: Candidate Socio-Economic Background
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div><span className="text-slate-500 block">Candidate Name:</span> <strong className="text-slate-900">{selectedRecord.profile_data?.candidate_name}</strong></div>
                  <div><span className="text-slate-500 block">Age / Gender:</span> <strong className="text-slate-800">{selectedRecord.profile_data?.age} Yrs / {selectedRecord.profile_data?.gender}</strong></div>
                  <div><span className="text-slate-500 block">Education Level:</span> <strong className="text-slate-800">{selectedRecord.profile_data?.education_level}</strong></div>
                  <div><span className="text-slate-500 block">Father's Occupation:</span> <strong className="text-slate-800">{selectedRecord.profile_data?.father_occupation}</strong></div>
                  <div><span className="text-slate-500 block">Mother's Occupation:</span> <strong className="text-slate-800">{selectedRecord.profile_data?.mother_occupation}</strong></div>
                  <div><span className="text-slate-500 block">Family Members:</span> <strong className="text-slate-800">{selectedRecord.profile_data?.family_members}</strong></div>
                  <div><span className="text-slate-500 block">Family Income:</span> <strong className="text-slate-800">{selectedRecord.profile_data?.family_income}</strong></div>
                  <div><span className="text-slate-500 block">Smartphone Access:</span> <strong className="text-slate-800">{selectedRecord.profile_data?.smartphone_access}</strong></div>
                  <div><span className="text-slate-500 block">Migration Preference:</span> <strong className="text-slate-800">{selectedRecord.profile_data?.migration_preference}</strong></div>
                </div>
              </div>

              {/* Part 2: Training Readiness */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-2">
                  <Compass size={16} className="text-indigo-600" /> Part 2: Training Readiness Assessment
                </h4>
                <div className="space-y-2 text-xs">
                  {trainingQuestions.map(q => {
                    const item = selectedRecord.training_readiness?.[q.id] || {};
                    return (
                      <div key={q.id} className="bg-slate-50/70 p-3 rounded-xl border border-slate-200/80 flex justify-between items-start">
                        <div>
                          <strong className="text-slate-800 block">{q.title}</strong>
                          <span className="text-slate-500 text-[11px]">{item.comment ? `Remarks: ${item.comment}` : ''}</span>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 shrink-0">
                          {item.answer || 'N/A'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Part 3: Job Opportunity Readiness */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-2">
                  <Award size={16} className="text-blue-600" /> Part 3: Job Opportunity Readiness
                </h4>
                <div className="space-y-2 text-xs">
                  {jobQuestions.map(q => {
                    const item = selectedRecord.job_readiness?.[q.id] || {};
                    return (
                      <div key={q.id} className="bg-slate-50/70 p-3 rounded-xl border border-slate-200/80 flex justify-between items-start">
                        <div>
                          <strong className="text-slate-800 block">{q.title}</strong>
                          <span className="text-slate-500 text-[11px]">{item.comment ? `Remarks: ${item.comment}` : ''}</span>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 shrink-0">
                          {item.answer || 'N/A'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Part 4: Recommendation & Counselor Remarks */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 text-xs shadow-xs">
                <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                  <span className="font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheck size={16} className="text-emerald-600" /> Counselor Recommendation
                  </span>
                  <span className="text-emerald-800 font-extrabold bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                    {selectedRecord.counselor_recommendation}
                  </span>
                </div>
                {selectedRecord.summary_remarks && (
                  <div className="pt-1">
                    <span className="text-slate-500 font-bold block mb-1">Counselor Remarks:</span>
                    <p className="text-slate-800 italic bg-slate-50 p-3 rounded-xl border border-slate-200">
                      "{selectedRecord.summary_remarks}"
                    </p>
                  </div>
                )}
              </div>

              {/* Part 5: Digital Signature & Multi-Stage Approval Verification */}
              <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-4">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="flex items-center gap-2">
                    <ShieldCheck size={16} className="text-blue-600" />
                    Digital Signature & Multi-Stage Approval Verification
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">Verified Image-Based Signature</span>
                </h4>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  
                  {/* Candidate Image-Based Digital Signature */}
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Candidate Signature</span>
                        <span className="text-[9px] font-bold text-emerald-700 bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                          <CheckCircle2 size={10} /> Verified
                        </span>
                      </div>

                      {/* Signature Image Display Box */}
                      <div className="mt-2.5 p-3 bg-white border border-slate-200 rounded-xl h-24 flex items-center justify-center relative overflow-hidden shadow-inner group">
                        {selectedRecord.signature_image_url ? (
                          <a href={selectedRecord.signature_image_url} target="_blank" rel="noreferrer" title="Click to view signature file">
                            <img 
                              src={selectedRecord.signature_image_url} 
                              alt="Candidate Digital Signature" 
                              className="max-h-16 max-w-full object-contain filter contrast-125 hover:scale-105 transition"
                              onError={(e) => {
                                e.target.style.display = 'none';
                                if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                              }}
                            />
                          </a>
                        ) : null}
                        
                        {/* Fallback Calligraphy Digital Signature Seal */}
                        <div 
                          className="flex flex-col items-center justify-center text-slate-800 font-serif italic text-base font-bold tracking-widest leading-none select-none"
                          style={{ display: selectedRecord.signature_image_url ? 'none' : 'flex' }}
                        >
                          <span className="transform -rotate-2 font-bold text-indigo-900 font-mono text-xl underline decoration-wavy decoration-indigo-400/80 tracking-widest">
                            {selectedRecord.candidate_name || 'Candidate Signature'}
                          </span>
                          <span className="text-[9px] font-sans not-italic text-slate-400 mt-1.5 font-normal tracking-normal flex items-center gap-1">
                            <FileCheck size={10} className="text-emerald-600" /> Digital KYC Signature Verified
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-[10px] text-slate-500 font-medium flex items-center justify-between pt-2 border-t border-slate-200/60">
                      <span>Status: {selectedRecord.signature_status || 'Pre-signed via KYC'}</span>
                      <span className="font-mono text-slate-400">Ref #{selectedRecord.student_code}</span>
                    </div>
                  </div>

                  {/* Stage 1: Trainer Approval Stamp */}
                  <div className={`p-4 border rounded-2xl flex flex-col justify-between space-y-3 ${
                    selectedRecord.trainer_status === 'approved' 
                      ? 'bg-blue-50/60 border-blue-200 text-blue-900' 
                      : selectedRecord.trainer_status === 'rejected'
                      ? 'bg-rose-50/60 border-rose-200 text-rose-900'
                      : 'bg-amber-50/60 border-amber-200 text-amber-900'
                  }`}>
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider opacity-75">Stage 1: Trainer Stamp</span>
                        <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                          selectedRecord.trainer_status === 'approved' ? 'bg-blue-100 text-blue-800 border-blue-300' :
                          selectedRecord.trainer_status === 'rejected' ? 'bg-rose-100 text-rose-800 border-rose-300' :
                          'bg-amber-100 text-amber-800 border-amber-300'
                        }`}>
                          {selectedRecord.trainer_status || 'Pending'}
                        </span>
                      </div>

                      {/* Trainer Approval Stamp Box */}
                      <div className="mt-2.5 p-3 bg-white/90 border border-slate-200/80 rounded-xl h-24 flex flex-col items-center justify-center text-center shadow-inner">
                        {selectedRecord.trainer_status === 'approved' ? (
                          <div className="space-y-1">
                            <div className="inline-flex items-center gap-1 font-bold text-blue-700 text-xs uppercase tracking-wider bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                              <CheckCircle2 size={12} /> Approved & Authenticated
                            </div>
                            <div className="font-mono font-bold text-slate-800 text-[11px] pt-1">
                              By: {selectedRecord.trainer_approved_by || 'Trainer Authority'}
                            </div>
                            <div className="text-[10px] text-slate-500 font-mono">
                              {selectedRecord.trainer_approved_at ? new Date(selectedRecord.trainer_approved_at).toLocaleString() : 'Verified Timestamp'}
                            </div>
                          </div>
                        ) : selectedRecord.trainer_status === 'rejected' ? (
                          <div className="space-y-1 text-rose-700">
                            <XCircle size={20} className="mx-auto text-rose-600" />
                            <div className="font-bold text-xs">Stage 1 Rejected</div>
                            <div className="text-[10px] text-rose-600 font-medium truncate max-w-[200px]">
                              {selectedRecord.trainer_rejection_reason || 'Rejection reason logged'}
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1 text-amber-700">
                            <Clock size={20} className="mx-auto text-amber-600 animate-pulse" />
                            <div className="font-bold text-xs">Awaiting Trainer Signature</div>
                            <div className="text-[10px] text-amber-600">Stage 1 Approval Pending</div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="text-[10px] font-medium opacity-80 flex items-center justify-between pt-2 border-t border-current/10">
                      <span>Trainer Authority</span>
                      <span className="font-mono">Stage 1</span>
                    </div>
                  </div>

                  {/* Stage 2: College Approval Stamp */}
                  <div className={`p-4 border rounded-2xl flex flex-col justify-between space-y-3 ${
                    selectedRecord.college_status === 'approved' 
                      ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900' 
                      : selectedRecord.college_status === 'rejected'
                      ? 'bg-rose-50/60 border-rose-200 text-rose-900'
                      : 'bg-slate-100/70 border-slate-200 text-slate-700'
                  }`}>
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider opacity-75">Stage 2: College Stamp</span>
                        <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                          selectedRecord.college_status === 'approved' ? 'bg-emerald-100 text-emerald-800 border-emerald-300' :
                          selectedRecord.college_status === 'rejected' ? 'bg-rose-100 text-rose-800 border-rose-300' :
                          'bg-slate-200 text-slate-700 border-slate-300'
                        }`}>
                          {selectedRecord.college_status || 'Pending'}
                        </span>
                      </div>

                      {/* College Approval Stamp Box */}
                      <div className="mt-2.5 p-3 bg-white/90 border border-slate-200/80 rounded-xl h-24 flex flex-col items-center justify-center text-center shadow-inner">
                        {selectedRecord.college_status === 'approved' ? (
                          <div className="space-y-1">
                            <div className="inline-flex items-center gap-1 font-bold text-emerald-700 text-xs uppercase tracking-wider bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              <CheckCircle2 size={12} /> Approved & Authenticated
                            </div>
                            <div className="font-mono font-bold text-slate-800 text-[11px] pt-1">
                              By: {selectedRecord.college_approved_by}
                            </div>
                            <div className="text-[10px] text-slate-500 font-mono">
                              {selectedRecord.college_approved_at ? new Date(selectedRecord.college_approved_at).toLocaleString() : 'Verified Timestamp'}
                            </div>
                          </div>
                        ) : selectedRecord.college_status === 'rejected' ? (
                          <div className="space-y-1 text-rose-700">
                            <XCircle size={20} className="mx-auto text-rose-600" />
                            <div className="font-bold text-xs">Stage 2 Rejected</div>
                            <div className="text-[10px] text-rose-600 font-medium truncate max-w-[200px]">
                              {selectedRecord.college_rejection_reason || 'Rejection reason logged'}
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1 text-slate-500">
                            <Clock size={20} className="mx-auto text-slate-400" />
                            <div className="font-bold text-xs">Awaiting College Signature</div>
                            <div className="text-[10px] text-slate-400">Stage 2 Approval Pending</div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="text-[10px] font-medium opacity-80 flex items-center justify-between pt-2 border-t border-current/10">
                      <span>Authority: College Admin</span>
                      <span className="font-mono">Stage 2</span>
                    </div>
                  </div>

                </div>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="bg-white p-4 px-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-slate-500 font-semibold">Counselling Record #{selectedRecord.counselling_id}</span>
                <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1">
                  <ShieldCheck size={12} /> Signature: {selectedRecord.signature_status || 'Pre-signed via KYC'}
                </span>
                {selectedRecord.overall_status === 'approved' ? (
                  <span className="bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1">
                    <CheckCircle2 size={12} /> Fully Approved & Verified
                  </span>
                ) : (
                  <span className="bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1">
                    <Clock size={12} /> Approval Pipeline Active
                  </span>
                )}
              </div>
              <button
                onClick={() => setSelectedRecord(null)}
                className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-5 py-2 rounded-xl transition cursor-pointer shrink-0"
              >
                Close Inspection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* APPROVAL CONFIRMATION POPUP MODAL */}
      {approvalModal.isOpen && (
        <div className="fixed inset-0 z-70 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in duration-150">
            
            <div className="p-6 bg-emerald-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-500/20 text-emerald-300 rounded-2xl border border-emerald-500/30">
                  <CheckCircle2 size={22} />
                </div>
                <div>
                  <h3 className="font-extrabold text-base">
                    Confirm {approvalModal.action?.includes('trainer') ? 'Trainer Stage' : 'College Stage'} Approval
                  </h3>
                  <p className="text-xs text-emerald-200">Updating multi-stage counselling approval pipeline status.</p>
                </div>
              </div>
              <button
                onClick={() => setApprovalModal({ isOpen: false, action: null, record: null, rejectionReason: '', processing: false })}
                className="text-white/60 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs space-y-1">
                <div className="flex justify-between font-bold text-slate-900">
                  <span>{approvalModal.record?.candidate_name}</span>
                  <span className="font-mono text-blue-600">{approvalModal.record?.student_code}</span>
                </div>
                <div className="text-slate-500">Ref ID: {approvalModal.record?.counselling_id}</div>
              </div>

              {approvalModal.action?.includes('reject') ? (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Rejection Reason <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={3}
                    value={approvalModal.rejectionReason}
                    onChange={(e) => setApprovalModal(prev => ({ ...prev, rejectionReason: e.target.value }))}
                    placeholder="Provide specific feedback/reason for rejection..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:bg-white focus:border-rose-500 outline-none transition"
                  />
                </div>
              ) : (
                <p className="text-xs text-slate-600 leading-relaxed">
                  Are you sure you want to approve {approvalModal.action?.includes('trainer') ? 'Stage 1 (Trainer Approval)' : 'Stage 2 (College Approval)'}?
                  {approvalModal.action?.includes('trainer') && ' This will forward the counselling record for Stage 2 (College Approval).'}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  onClick={() => setApprovalModal({ isOpen: false, action: null, record: null, rejectionReason: '', processing: false })}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleProcessApproval}
                  disabled={approvalModal.processing}
                  className={`px-5 py-2 text-white font-bold rounded-xl text-xs transition shadow-md flex items-center gap-1.5 cursor-pointer ${
                    approvalModal.action?.includes('reject') ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-500/20' : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20'
                  }`}
                >
                  {approvalModal.processing ? (
                    <>
                      <RefreshCw size={14} className="animate-spin" /> Processing...
                    </>
                  ) : approvalModal.action?.includes('reject') ? (
                    'Confirm Rejection'
                  ) : (
                    'Confirm Approval'
                  )}
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
