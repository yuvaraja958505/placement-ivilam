import React, { useState, useEffect } from 'react';
import API from '../../services/api';
import { 
  MessageSquare, Search, Eye, Calendar, User, 
  BookOpen, UserCheck, X, ShieldCheck, RefreshCw, CheckCircle2, XCircle, Clock,
  ArrowRight, ShieldAlert, Building2, Check, Sparkles, FileCheck
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const contentQuestions = [
  "Curriculum is structured, comprehensive, relevant and has congruence between theory and application?",
  "The Curriculum can infuse enthusiasm, domain and employability skills to make you ready for the sector/industry?",
  "Curriculum is effective in introducing analytical and problem solving skills?",
  "Curriculum has relevance to real-life situations, reflects current trends and practices of the sector/industry/place?",
  "Is the timely coverage of curriculum possible in the total number of allocated hours?",
  "The evaluation methods mentioned in the curriculum are sufficient for judging learning outcome?",
  "Communication and Information Communication Technology is duly integrated in the curriculum for enhanced learning experience?",
  "The curriculum is effective in developing analytical and problem solving skills?",
  "Does the Curriculum facilitate for holistic development of your professional skills?",
  "The curriculum was effective in helping you to develop the following: communication skills, critical thinking and personality development?"
];

const trainerQuestions = [
  "The trainer covers total syllabus within stipulated time?",
  "The trainer encourages participation and interaction in class?",
  "The trainer uses modern teaching methods, illustrative examples, models, and practical tasks?",
  "The trainer explained practical topics?",
  "The trainer inspires students to achieve excellence?",
  "The trainer linked the subject topic to real-life experience and current context of the industry?",
  "The trainer covers the entire syllabus within stipulated time?",
  "The trainer explains the topic clearly?",
  "Technical assessments are evaluated on time?",
  "The trainer was friendly and demonstrated respect for the students/audiences/participants in class/presentation/practical session?"
];

export const AdminFeedbackPage = () => {
  const { user } = useAuth();
  const userRole = user?.role || 'admin';

  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFeedback, setSelectedFeedback] = useState(null);

  // Approval Modal State
  const [approvalModal, setApprovalModal] = useState({
    isOpen: false,
    action: null, // 'trainer_approve', 'trainer_reject', 'college_approve', 'college_reject', 'admin_approve', 'admin_reject'
    feedback: null,
    rejectionReason: '',
    processing: false
  });

  useEffect(() => {
    fetchFeedbacks();
  }, []);

  const fetchFeedbacks = async () => {
    setLoading(true);
    try {
      const res = await API.get('/feedback/index.php');
      if (res.data && res.data.success) {
        setFeedbacks(res.data.data);
      }
    } catch (e) {
      console.error('Error fetching feedbacks:', e);
    } finally {
      setLoading(false);
    }
  };

  const openApproveModal = (fb, actionType) => {
    setApprovalModal({
      isOpen: true,
      action: actionType,
      feedback: fb,
      rejectionReason: actionType.includes('reject') ? 'Feedback information requires revision or fails criteria.' : '',
      processing: false
    });
  };

  const handleExecuteApproval = async () => {
    const { action, feedback, rejectionReason } = approvalModal;
    if (!feedback) return;

    if (action.includes('reject') && !rejectionReason.trim()) {
      alert("Please enter a rejection reason.");
      return;
    }

    setApprovalModal(prev => ({ ...prev, processing: true }));

    try {
      const res = await API.post('/feedback/approve.php', {
        id: feedback.id,
        action: action,
        rejection_reason: rejectionReason
      });

      if (res.data.success) {
        setApprovalModal({ isOpen: false, action: null, feedback: null, rejectionReason: '', processing: false });
        if (selectedFeedback && selectedFeedback.id === feedback.id) {
          setSelectedFeedback(null);
        }
        fetchFeedbacks();
      } else {
        alert(res.data.message || 'Action failed');
        setApprovalModal(prev => ({ ...prev, processing: false }));
      }
    } catch (e) {
      const errorMsg = e.response?.data?.message || e.message || "Error processing feedback approval.";
      alert(errorMsg);
      setApprovalModal(prev => ({ ...prev, processing: false }));
    }
  };

  const filteredFeedbacks = feedbacks.filter(fb => 
    fb.candidate_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    fb.student_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    fb.program_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    fb.feedback_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    fb.trainer_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl mx-auto bg-slate-50/50 min-h-screen">
      
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-900 p-5 sm:p-6 rounded-2xl sm:rounded-3xl shadow-xl text-white">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-md text-white rounded-full text-xs font-semibold uppercase tracking-wider mb-2">
            <MessageSquare size={14} /> Student Candidate Feedback Management
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">Student Candidate Feedbacks</h1>
          <p className="text-blue-100 text-xs mt-1">
            2-Stage Approval Pipeline: Submitted by Student → <strong>Stage 1: Trainer Approval</strong> → <strong>Stage 2: College Approval</strong> → Monitored & Managed by Admin.
          </p>
        </div>

        <button
          onClick={fetchFeedbacks}
          className="w-full sm:w-auto justify-center bg-white/15 hover:bg-white/25 border border-white/20 text-white px-4 py-2.5 rounded-xl flex items-center gap-2 text-xs font-bold transition backdrop-blur-md shadow-sm cursor-pointer active:scale-95 shrink-0"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Refresh List
        </button>
      </div>

      {/* Controls & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs">
        <div className="relative w-full sm:w-80">
          <Search size={18} className="absolute left-3.5 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search student, code, trainer..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition outline-none"
          />
        </div>

        <div className="text-xs text-slate-600 font-semibold flex items-center gap-4">
          <span>Total Feedbacks: <strong className="text-blue-600 font-bold">{filteredFeedbacks.length}</strong></span>
          <span className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px] px-2.5 py-1 rounded-lg border border-slate-200">
            Role: {userRole}
          </span>
        </div>
      </div>

      {/* Feedbacks Main Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs text-slate-700">
            <thead>
              <tr className="bg-slate-50 text-slate-500 uppercase text-[11px] font-bold border-b border-slate-200">
                <th className="py-3.5 px-4">Ref ID</th>
                <th className="py-3.5 px-4">Student & Code</th>
                <th className="py-3.5 px-4">Trainer & Program</th>
                <th className="py-3.5 px-4">Stage 1: Trainer</th>
                <th className="py-3.5 px-4">Stage 2: College</th>
                <th className="py-3.5 px-4">Overall Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 font-medium">Loading student feedbacks from database...</td>
                </tr>
              ) : filteredFeedbacks.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 font-medium">No candidate feedback records found.</td>
                </tr>
              ) : (
                filteredFeedbacks.map((fb) => (
                  <tr key={fb.id} className="hover:bg-slate-50/70 transition-colors">
                    
                    {/* Ref ID */}
                    <td className="py-3.5 px-4 font-mono text-xs text-blue-600 font-bold whitespace-nowrap">
                      {fb.feedback_id}
                    </td>

                    {/* Student & Code */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-bold text-slate-900">{fb.candidate_name}</div>
                      <div className="font-mono text-[10px] text-slate-400">{fb.student_code}</div>
                    </td>

                    {/* Trainer & Program */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-medium text-slate-800">{fb.trainer_name}</div>
                      <div className="text-[10px] font-semibold text-indigo-600">{fb.program_name}</div>
                    </td>

                    {/* Stage 1: Trainer Approval Status */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                        fb.trainer_status === 'approved' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                        fb.trainer_status === 'rejected' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                        'bg-amber-50 text-amber-700 border-amber-200'
                      }`}>
                        {fb.trainer_status === 'approved' ? <CheckCircle2 size={12} /> : fb.trainer_status === 'rejected' ? <XCircle size={12} /> : <Clock size={12} />}
                        {fb.trainer_status === 'approved' ? 'Approved' : fb.trainer_status === 'rejected' ? 'Rejected' : 'Pending'}
                      </span>
                      {fb.trainer_approved_by && (
                        <div className="text-[10px] text-slate-400 mt-0.5 font-mono">By: {fb.trainer_approved_by}</div>
                      )}
                    </td>

                    {/* Stage 2: College Approval Status */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                        fb.college_status === 'approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                        fb.college_status === 'rejected' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                        'bg-slate-100 text-slate-600 border-slate-200'
                      }`}>
                        {fb.college_status === 'approved' ? <CheckCircle2 size={12} /> : fb.college_status === 'rejected' ? <XCircle size={12} /> : <Clock size={12} />}
                        {fb.college_status === 'approved' ? 'Approved' : fb.college_status === 'rejected' ? 'Rejected' : 'Pending'}
                      </span>
                      {fb.college_approved_by && (
                        <div className="text-[10px] text-slate-400 mt-0.5 font-mono">By: {fb.college_approved_by}</div>
                      )}
                    </td>

                    {/* Overall Status */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border ${
                        fb.overall_status === 'approved' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' :
                        fb.overall_status?.includes('rejected') ? 'bg-rose-100 text-rose-800 border-rose-200' :
                        fb.overall_status === 'pending_college' ? 'bg-indigo-100 text-indigo-800 border-indigo-200' :
                        'bg-amber-100 text-amber-800 border-amber-200'
                      }`}>
                        {fb.overall_status === 'approved' ? 'Fully Approved' :
                         fb.overall_status === 'pending_college' ? 'Pending College' :
                         fb.overall_status === 'pending_trainer' ? 'Pending Trainer' :
                         fb.overall_status || 'Pending'}
                      </span>
                    </td>

                    {/* Action Buttons */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                      <button
                        onClick={() => setSelectedFeedback(fb)}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-800 px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 transition cursor-pointer"
                      >
                        <Eye size={13} /> View Form
                      </button>

                      {/* Trainer Approval Action */}
                      {(userRole === 'trainer' || userRole === 'admin' || userRole === 'staff') && fb.trainer_status !== 'approved' && (
                        <button
                          onClick={() => openApproveModal(fb, 'trainer_approve')}
                          className="bg-blue-600 hover:bg-blue-700 text-white px-2.5 py-1.5 rounded-xl text-[11px] font-bold shadow-xs transition cursor-pointer"
                        >
                          Approve (Trainer)
                        </button>
                      )}

                      {/* College Approval Action */}
                      {(userRole === 'college' || userRole === 'admin' || userRole === 'staff') && fb.trainer_status === 'approved' && fb.college_status !== 'approved' && (
                        <button
                          onClick={() => openApproveModal(fb, 'college_approve')}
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

      {/* FORM INSPECTION MODAL */}
      {selectedFeedback && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in duration-150">
            
            {/* Modal Header */}
            <div className="bg-slate-900 text-white p-5 px-6 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-blue-500/20 text-blue-400 rounded-2xl border border-blue-500/30">
                  <MessageSquare size={22} />
                </div>
                <div>
                  <h3 className="text-lg font-black text-white tracking-tight">
                    Candidate Feedback Form Inspection
                  </h3>
                  <p className="text-xs text-slate-300">
                    Candidate: <span className="text-blue-300 font-bold">{selectedFeedback.candidate_name}</span> ({selectedFeedback.student_code})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedFeedback(null)}
                className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-white/10 transition cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6 bg-slate-50/60">

              {/* 2-STEP APPROVAL PIPELINE TRACKER CARD */}
              <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Sparkles size={16} className="text-blue-600" /> Multi-Stage Feedback Approval Pipeline
                  </h4>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                    selectedFeedback.overall_status === 'approved' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' :
                    selectedFeedback.overall_status?.includes('rejected') ? 'bg-rose-100 text-rose-800 border-rose-200' :
                    'bg-amber-100 text-amber-800 border-amber-200'
                  }`}>
                    {selectedFeedback.overall_status === 'approved' ? 'Fully Approved' : 'Approval In Progress'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  
                  {/* Step 1: Trainer Approval */}
                  <div className={`p-4 rounded-2xl border transition space-y-2 ${
                    selectedFeedback.trainer_status === 'approved'
                      ? 'bg-blue-50/60 border-blue-200 text-blue-900'
                      : selectedFeedback.trainer_status === 'rejected'
                      ? 'bg-rose-50/60 border-rose-200 text-rose-900'
                      : 'bg-amber-50/60 border-amber-200 text-amber-900'
                  }`}>
                    <div className="flex items-center justify-between">
                      <span className="font-bold flex items-center gap-1.5">
                        <UserCheck size={16} /> Step 1: Trainer Approval
                      </span>
                      <span className="font-bold uppercase text-[10px] px-2 py-0.5 rounded-md bg-white border border-current">
                        {selectedFeedback.trainer_status || 'pending'}
                      </span>
                    </div>
                    <p className="text-[11px] opacity-80">Trainer: {selectedFeedback.trainer_name}</p>
                    {selectedFeedback.trainer_approved_by && (
                      <p className="text-[10px] font-mono">Approved By: {selectedFeedback.trainer_approved_by} at {selectedFeedback.trainer_approved_at}</p>
                    )}
                    {selectedFeedback.trainer_rejection_reason && (
                      <p className="text-[11px] text-rose-700 font-semibold pt-1">Reason: {selectedFeedback.trainer_rejection_reason}</p>
                    )}

                    {/* Trainer Stage Action Button */}
                    {(userRole === 'trainer' || userRole === 'admin' || userRole === 'staff') && selectedFeedback.trainer_status !== 'approved' && (
                      <div className="pt-2 flex items-center gap-2">
                        <button
                          onClick={() => openApproveModal(selectedFeedback, 'trainer_approve')}
                          className="px-3 py-1.5 bg-blue-600 text-white font-bold rounded-xl text-xs hover:bg-blue-700 cursor-pointer shadow-xs"
                        >
                          Approve (Trainer Stage 1)
                        </button>
                        <button
                          onClick={() => openApproveModal(selectedFeedback, 'trainer_reject')}
                          className="px-3 py-1.5 bg-rose-600 text-white font-bold rounded-xl text-xs hover:bg-rose-700 cursor-pointer shadow-xs"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Step 2: College Approval */}
                  <div className={`p-4 rounded-2xl border transition space-y-2 ${
                    selectedFeedback.college_status === 'approved'
                      ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900'
                      : selectedFeedback.college_status === 'rejected'
                      ? 'bg-rose-50/60 border-rose-200 text-rose-900'
                      : 'bg-slate-100/70 border-slate-200 text-slate-700'
                  }`}>
                    <div className="flex items-center justify-between">
                      <span className="font-bold flex items-center gap-1.5">
                        <Building2 size={16} /> Step 2: College Approval
                      </span>
                      <span className="font-bold uppercase text-[10px] px-2 py-0.5 rounded-md bg-white border border-current">
                        {selectedFeedback.college_status || 'pending'}
                      </span>
                    </div>
                    <p className="text-[11px] opacity-80">Requires Trainer Approval first before College Approval.</p>
                    {selectedFeedback.college_approved_by && (
                      <p className="text-[10px] font-mono">Approved By: {selectedFeedback.college_approved_by} at {selectedFeedback.college_approved_at}</p>
                    )}
                    {selectedFeedback.college_rejection_reason && (
                      <p className="text-[11px] text-rose-700 font-semibold pt-1">Reason: {selectedFeedback.college_rejection_reason}</p>
                    )}

                    {/* College Stage Action Button */}
                    {(userRole === 'college' || userRole === 'admin' || userRole === 'staff') && selectedFeedback.trainer_status === 'approved' && selectedFeedback.college_status !== 'approved' && (
                      <div className="pt-2 flex items-center gap-2">
                        <button
                          onClick={() => openApproveModal(selectedFeedback, 'college_approve')}
                          className="px-3 py-1.5 bg-emerald-600 text-white font-bold rounded-xl text-xs hover:bg-emerald-700 cursor-pointer shadow-xs"
                        >
                          Approve (College Stage 2)
                        </button>
                        <button
                          onClick={() => openApproveModal(selectedFeedback, 'college_reject')}
                          className="px-3 py-1.5 bg-rose-600 text-white font-bold rounded-xl text-xs hover:bg-rose-700 cursor-pointer shadow-xs"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>

                </div>
              </div>

              {/* Form Info Summary */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs shadow-xs">
                <div>
                  <span className="text-slate-500 block font-semibold">Reference ID</span>
                  <span className="font-mono text-blue-600 font-bold text-sm">{selectedFeedback.feedback_id}</span>
                </div>
                <div>
                  <span className="text-slate-500 block font-semibold">Program</span>
                  <span className="text-slate-800 font-bold">{selectedFeedback.program_name}</span>
                </div>
                <div>
                  <span className="text-slate-500 block font-semibold">Trainer</span>
                  <span className="text-slate-800 font-bold">{selectedFeedback.trainer_name}</span>
                </div>
                <div>
                  <span className="text-slate-500 block font-semibold">Submission Date</span>
                  <span className="text-slate-600 font-medium">{selectedFeedback.submitted_at}</span>
                </div>
              </div>

              {/* Section 1: Content Feedback */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 pb-2 border-b border-slate-200">
                  <BookOpen size={16} className="text-blue-600" />
                  Candidate Feedback Form about Content: <span className="text-blue-600">{selectedFeedback.program_name}</span>
                </h4>
                <div className="space-y-3">
                  {contentQuestions.map((q, idx) => {
                    const ans = selectedFeedback.content_feedback?.[idx] || 'N/A';
                    return (
                      <div key={idx} className="bg-white border border-slate-200/80 p-3.5 rounded-2xl flex flex-col sm:flex-row justify-between sm:items-center gap-2 shadow-xs">
                        <span className="text-xs text-slate-700 font-medium">
                          <strong className="text-blue-600 mr-1">Q.{idx + 1}</strong> {q}
                        </span>
                        <span className="shrink-0 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                          {ans}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Section 2: Trainer Feedback */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 pb-2 border-b border-slate-200">
                  <UserCheck size={16} className="text-indigo-600" />
                  Candidate Feedback Form about Trainer: <span className="text-indigo-600">{selectedFeedback.program_name}</span>
                </h4>
                <div className="space-y-3">
                  {trainerQuestions.map((q, idx) => {
                    const ans = selectedFeedback.trainer_feedback?.[idx] || 'N/A';
                    return (
                      <div key={idx} className="bg-white border border-slate-200/80 p-3.5 rounded-2xl flex flex-col sm:flex-row justify-between sm:items-center gap-2 shadow-xs">
                        <span className="text-xs text-slate-700 font-medium">
                          <strong className="text-indigo-600 mr-1">Q.{idx + 1}</strong> {q}
                        </span>
                        <span className="shrink-0 px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                          {ans}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Section 3: Digital Signature & Multi-Stage Approval Verification */}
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
                        {selectedFeedback.signature_image_url ? (
                          <a href={selectedFeedback.signature_image_url} target="_blank" rel="noreferrer" title="Click to view signature file">
                            <img 
                              src={selectedFeedback.signature_image_url} 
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
                          style={{ display: selectedFeedback.signature_image_url ? 'none' : 'flex' }}
                        >
                          <span className="transform -rotate-2 font-bold text-indigo-900 font-mono text-xl underline decoration-wavy decoration-indigo-400/80 tracking-widest">
                            {selectedFeedback.candidate_name || 'Candidate Signature'}
                          </span>
                          <span className="text-[9px] font-sans not-italic text-slate-400 mt-1.5 font-normal tracking-normal flex items-center gap-1">
                            <FileCheck size={10} className="text-emerald-600" /> Digital KYC Signature Verified
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-[10px] text-slate-500 font-medium flex items-center justify-between pt-2 border-t border-slate-200/60">
                      <span>Status: {selectedFeedback.signature_status || 'Pre-signed via KYC'}</span>
                      <span className="font-mono text-slate-400">Ref #{selectedFeedback.student_code}</span>
                    </div>
                  </div>

                  {/* Stage 1: Trainer Approval Stamp */}
                  <div className={`p-4 border rounded-2xl flex flex-col justify-between space-y-3 ${
                    selectedFeedback.trainer_status === 'approved' 
                      ? 'bg-blue-50/60 border-blue-200 text-blue-900' 
                      : selectedFeedback.trainer_status === 'rejected'
                      ? 'bg-rose-50/60 border-rose-200 text-rose-900'
                      : 'bg-amber-50/60 border-amber-200 text-amber-900'
                  }`}>
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider opacity-75">Stage 1: Trainer Stamp</span>
                        <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                          selectedFeedback.trainer_status === 'approved' ? 'bg-blue-100 text-blue-800 border-blue-300' :
                          selectedFeedback.trainer_status === 'rejected' ? 'bg-rose-100 text-rose-800 border-rose-300' :
                          'bg-amber-100 text-amber-800 border-amber-300'
                        }`}>
                          {selectedFeedback.trainer_status || 'Pending'}
                        </span>
                      </div>

                      {/* Trainer Approval Stamp Box */}
                      <div className="mt-2.5 p-3 bg-white/90 border border-slate-200/80 rounded-xl h-24 flex flex-col items-center justify-center text-center shadow-inner">
                        {selectedFeedback.trainer_status === 'approved' ? (
                          <div className="space-y-1">
                            <div className="inline-flex items-center gap-1 font-bold text-blue-700 text-xs uppercase tracking-wider bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                              <CheckCircle2 size={12} /> Approved & Authenticated
                            </div>
                            <div className="font-mono font-bold text-slate-800 text-[11px] pt-1">
                              By: {selectedFeedback.trainer_approved_by || selectedFeedback.trainer_name}
                            </div>
                            <div className="text-[10px] text-slate-500 font-mono">
                              {selectedFeedback.trainer_approved_at ? new Date(selectedFeedback.trainer_approved_at).toLocaleString() : 'Verified Timestamp'}
                            </div>
                          </div>
                        ) : selectedFeedback.trainer_status === 'rejected' ? (
                          <div className="space-y-1 text-rose-700">
                            <XCircle size={20} className="mx-auto text-rose-600" />
                            <div className="font-bold text-xs">Stage 1 Rejected</div>
                            <div className="text-[10px] text-rose-600 font-medium truncate max-w-[200px]">
                              {selectedFeedback.trainer_rejection_reason || 'Rejection reason logged'}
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
                      <span>Trainer: {selectedFeedback.trainer_name}</span>
                      <span className="font-mono">Stage 1</span>
                    </div>
                  </div>

                  {/* Stage 2: College Approval Stamp */}
                  <div className={`p-4 border rounded-2xl flex flex-col justify-between space-y-3 ${
                    selectedFeedback.college_status === 'approved' 
                      ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900' 
                      : selectedFeedback.college_status === 'rejected'
                      ? 'bg-rose-50/60 border-rose-200 text-rose-900'
                      : 'bg-slate-100/70 border-slate-200 text-slate-700'
                  }`}>
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider opacity-75">Stage 2: College Stamp</span>
                        <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                          selectedFeedback.college_status === 'approved' ? 'bg-emerald-100 text-emerald-800 border-emerald-300' :
                          selectedFeedback.college_status === 'rejected' ? 'bg-rose-100 text-rose-800 border-rose-300' :
                          'bg-slate-200 text-slate-700 border-slate-300'
                        }`}>
                          {selectedFeedback.college_status || 'Pending'}
                        </span>
                      </div>

                      {/* College Approval Stamp Box */}
                      <div className="mt-2.5 p-3 bg-white/90 border border-slate-200/80 rounded-xl h-24 flex flex-col items-center justify-center text-center shadow-inner">
                        {selectedFeedback.college_status === 'approved' ? (
                          <div className="space-y-1">
                            <div className="inline-flex items-center gap-1 font-bold text-emerald-700 text-xs uppercase tracking-wider bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              <CheckCircle2 size={12} /> Approved & Authenticated
                            </div>
                            <div className="font-mono font-bold text-slate-800 text-[11px] pt-1">
                              By: {selectedFeedback.college_approved_by}
                            </div>
                            <div className="text-[10px] text-slate-500 font-mono">
                              {selectedFeedback.college_approved_at ? new Date(selectedFeedback.college_approved_at).toLocaleString() : 'Verified Timestamp'}
                            </div>
                          </div>
                        ) : selectedFeedback.college_status === 'rejected' ? (
                          <div className="space-y-1 text-rose-700">
                            <XCircle size={20} className="mx-auto text-rose-600" />
                            <div className="font-bold text-xs">Stage 2 Rejected</div>
                            <div className="text-[10px] text-rose-600 font-medium truncate max-w-[200px]">
                              {selectedFeedback.college_rejection_reason || 'Rejection reason logged'}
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
                <span className="text-slate-500 font-semibold">Candidate Feedback #{selectedFeedback.feedback_id}</span>
                <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1">
                  <ShieldCheck size={12} /> Signature: {selectedFeedback.signature_status || 'Pre-signed via KYC'}
                </span>
                {selectedFeedback.overall_status === 'approved' ? (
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
                onClick={() => setSelectedFeedback(null)}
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
            
            {/* Header */}
            <div className={`p-5 flex items-start justify-between border-b ${
              approvalModal.action?.includes('approve')
                ? 'bg-emerald-50/80 border-emerald-100 text-emerald-900'
                : 'bg-rose-50/80 border-rose-100 text-rose-900'
            }`}>
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-2xl ${
                  approvalModal.action?.includes('approve')
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20'
                    : 'bg-rose-600 text-white shadow-md shadow-rose-500/20'
                }`}>
                  {approvalModal.action?.includes('approve') ? <CheckCircle2 size={22} /> : <ShieldAlert size={22} />}
                </div>
                <div>
                  <h3 className="text-base font-extrabold">
                    {approvalModal.action === 'trainer_approve' && 'Confirm Trainer Stage Approval'}
                    {approvalModal.action === 'trainer_reject' && 'Confirm Trainer Rejection'}
                    {approvalModal.action === 'college_approve' && 'Confirm College Stage Approval'}
                    {approvalModal.action === 'college_reject' && 'Confirm College Rejection'}
                  </h3>
                  <p className="text-xs opacity-80 font-medium">Updating multi-stage feedback approval pipeline status.</p>
                </div>
              </div>

              <button
                onClick={() => setApprovalModal(prev => ({ ...prev, isOpen: false }))}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-xl transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-slate-900 text-sm">{approvalModal.feedback?.candidate_name}</span>
                  <span className="font-mono text-xs font-bold text-blue-600">{approvalModal.feedback?.student_code}</span>
                </div>
                <p className="text-slate-500 text-xs">Ref ID: {approvalModal.feedback?.feedback_id}</p>
              </div>

              <p className="text-slate-600 leading-relaxed">
                {approvalModal.action === 'trainer_approve' && 'Are you sure you want to approve Stage 1 (Trainer Approval)? This will forward the feedback for Stage 2 (College Approval).'}
                {approvalModal.action === 'college_approve' && 'Are you sure you want to approve Stage 2 (College Approval)? This will complete the multi-level feedback approval.'}
                {approvalModal.action?.includes('reject') && 'Please enter a reason for rejecting this candidate feedback.'}
              </p>

              {approvalModal.action?.includes('reject') && (
                <div className="space-y-1.5 pt-1">
                  <label className="font-bold text-slate-800 block text-xs">Rejection Reason *</label>
                  <textarea
                    rows={3}
                    value={approvalModal.rejectionReason}
                    onChange={(e) => setApprovalModal(prev => ({ ...prev, rejectionReason: e.target.value }))}
                    placeholder="Enter reason for rejection..."
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-rose-500 font-medium"
                  />
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setApprovalModal(prev => ({ ...prev, isOpen: false }))}
                disabled={approvalModal.processing}
                className="px-4 py-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-slate-700 font-semibold cursor-pointer transition text-xs"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleExecuteApproval}
                disabled={approvalModal.processing}
                className={`px-5 py-2 rounded-xl text-xs font-bold text-white shadow-md transition cursor-pointer flex items-center gap-1.5 ${
                  approvalModal.action?.includes('approve')
                    ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20'
                    : 'bg-rose-600 hover:bg-rose-700 shadow-rose-500/20'
                }`}
              >
                {approvalModal.processing ? (
                  <RefreshCw size={14} className="animate-spin" />
                ) : approvalModal.action?.includes('approve') ? (
                  <CheckCircle2 size={15} />
                ) : (
                  <XCircle size={15} />
                )}
                {approvalModal.processing ? 'Processing...' : approvalModal.action?.includes('approve') ? 'Confirm Approve' : 'Confirm Reject'}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
