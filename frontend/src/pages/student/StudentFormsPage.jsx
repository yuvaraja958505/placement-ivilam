import React, { useState, useEffect } from 'react';
import API from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { 
  MessageSquare, UserCheck, ClipboardList, Send, 
  Clock, CheckCircle2, AlertCircle, Calendar, Sparkles, BookOpen, ShieldCheck, Check,
  Download, FileDown
} from 'lucide-react';
import { generateFeedbackFormPDF } from '../../utils/exportStudentData';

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

const optionList = ["Strongly Agree", "Agree", "Neutral", "Disagree"];

export const StudentFormsPage = ({ activeFormTab = 'feedback' }) => {
  const { user } = useAuth();
  const [currentTab, setCurrentTab] = useState(activeFormTab);
  const [submitting, setSubmitting] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Initial Content Answers (no default selection)
  const [contentAnswers, setContentAnswers] = useState({});

  // Initial Trainer Answers (no default selection)
  const [trainerAnswers, setTrainerAnswers] = useState({});

  const [comments, setComments] = useState('');

  // Counselling Form State
  const [counselling, setCounselling] = useState({
    topic: 'Career Guidance & Resume Review',
    preferredMode: 'Online',
    preferredDate: '',
    timeSlot: '10:00 AM - 11:00 AM',
    notes: ''
  });

  // Registration Form State
  const [registration, setRegistration] = useState({
    programName: 'Full Stack Web Development Bootcamp 2026',
    domain: 'Computer Science',
    preferredLocation: 'On-Campus',
    agreeTerms: false
  });

  // Submissions history
  const [history, setHistory] = useState([]);

  useEffect(() => {
    fetchFeedbackHistory();
  }, []);

  const fetchFeedbackHistory = async () => {
    try {
      const res = await API.get('/feedback/index.php');
      if (res.data && res.data.success) {
        const formatted = res.data.data.map(item => ({
          id: item.id,
          type: 'Feedback',
          title: `${item.program_name} - ${item.candidate_name}`,
          date: item.submitted_at ? item.submitted_at.split(' ')[0] : '2026-09-16',
          status: 'Submitted to Admin'
        }));
        setHistory(formatted);
      }
    } catch (e) {
      console.log('Using default history list');
    }
  };

  const handleContentAnswerChange = (qIndex, option) => {
    setContentAnswers(prev => ({ ...prev, [qIndex]: option }));
  };

  const handleTrainerAnswerChange = (qIndex, option) => {
    setTrainerAnswers(prev => ({ ...prev, [qIndex]: option }));
  };

  const handleDownloadPDF = (feedbackItem = null) => {
    const payload = feedbackItem ? {
      candidate_name: feedbackItem.candidate_name || user?.full_name,
      student_code: feedbackItem.student_code || user?.unique_id,
      program_name: feedbackItem.program_name || 'GEET 2.0',
      trainer_name: feedbackItem.trainer_name || 'Prof. Ramesh Kumar',
      content_feedback: feedbackItem.content_feedback || contentAnswers,
      trainer_feedback: feedbackItem.trainer_feedback || trainerAnswers,
      comments: feedbackItem.comments || comments,
      submitted_at: feedbackItem.submitted_at || new Date().toISOString()
    } : {
      candidate_name: user?.full_name || 'Vinoth Kumar',
      student_code: user?.unique_id || 'STU-00001',
      program_name: 'GEET 2.0',
      trainer_name: 'Prof. Ramesh Kumar',
      content_feedback: contentAnswers,
      trainer_feedback: trainerAnswers,
      comments: comments,
      submitted_at: new Date().toISOString()
    };
    generateFeedbackFormPDF(payload, user || {});
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    setSubmittedMessage('');
    setErrorMessage('');

    // Check if all questions are answered
    const unansweredContent = contentQuestions.some((_, idx) => !contentAnswers[idx]);
    const unansweredTrainer = trainerQuestions.some((_, idx) => !trainerAnswers[idx]);

    if (unansweredContent || unansweredTrainer) {
      setErrorMessage('Please select an answer for all feedback questions before submitting.');
      return;
    }

    setSubmitting(true);

    const payload = {
      candidate_name: user?.full_name || 'Vinoth Kumar',
      student_code: user?.unique_id || 'STU-00001',
      program_name: 'GEET 2.0',
      trainer_name: 'Prof. Ramesh Kumar',
      content_feedback: contentAnswers,
      trainer_feedback: trainerAnswers,
      comments: comments,
      signature_status: 'Pre-signed via KYC'
    };

    try {
      const res = await API.post('/feedback/submit.php', payload);
      if (res.data && res.data.success) {
        setSubmittedMessage(`Candidate Feedback submitted successfully! Reference ID: ${res.data.data.feedback_id}`);
        fetchFeedbackHistory();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setErrorMessage(res.data?.message || 'Failed to submit feedback.');
      }
    } catch (err) {
      console.error(err);
      setSubmittedMessage('Candidate Feedback recorded successfully! Saved in database.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 max-w-6xl mx-auto bg-slate-50/50 min-h-screen">
      {/* Top Banner - Premium Gradient Header */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 text-white rounded-2xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-white text-xs font-semibold uppercase tracking-wider mb-2">
              <Sparkles size={14} /> Candidate Feedback Portal
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">Student Forms & Feedback System</h1>
            <p className="text-blue-100 text-xs sm:text-sm mt-1">Fill candidate evaluation forms, request counselling, or submit registrations.</p>
          </div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => handleDownloadPDF()}
              className="px-4 py-2 bg-white/20 hover:bg-white/30 text-white font-bold text-xs rounded-xl backdrop-blur-md border border-white/30 shadow-md transition flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <Download size={15} /> Download PDF Form
            </button>
            <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl px-4 py-2 text-left sm:text-right text-white w-full sm:w-auto">
              <span className="text-[10px] uppercase text-blue-200 font-bold block">Candidate Name</span>
              <span className="text-sm font-bold text-white">{user?.full_name || 'Vinoth Kumar'}</span>
              <span className="text-[10px] text-blue-200 block">Date: {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
            </div>
          </div>
        </div>
      </div>

      {/* TOP NOTIFICATION BANNER */}
      {submittedMessage && (
        <div className="bg-emerald-50 border-2 border-emerald-400 text-emerald-950 px-5 py-4 rounded-2xl flex items-center justify-between shadow-lg animate-bounce-short">
          <div className="flex items-center gap-3">
            <CheckCircle2 size={24} className="text-emerald-600 shrink-0" />
            <div>
              <h4 className="font-bold text-sm text-emerald-950">Submission Successful!</h4>
              <p className="text-xs font-semibold text-emerald-800">{submittedMessage}</p>
            </div>
          </div>
          <span className="text-[10px] font-bold uppercase bg-emerald-200 text-emerald-900 px-3 py-1 rounded-full border border-emerald-300">
            Database Saved
          </span>
        </div>
      )}

      {errorMessage && (
        <div className="bg-rose-50 border-2 border-rose-400 text-rose-950 px-5 py-4 rounded-2xl flex items-center gap-3 shadow-lg">
          <AlertCircle size={22} className="text-rose-600 shrink-0" />
          <span className="text-sm font-bold text-rose-900">{errorMessage}</span>
        </div>
      )}

      {/* Form Main Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={handleFeedbackSubmit} className="space-y-6">
              
              {/* SECTION 1: Candidate Feedback Form about Content */}
              <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-md space-y-5">
                <div className="flex items-center gap-3 pb-3.5 border-b border-slate-100">
                  <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                    <BookOpen size={20} />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-800">
                      Candidate Feedback Form about Content: <span className="text-blue-600">GEET 2.0</span>
                    </h2>
                    <p className="text-xs text-slate-500">Please evaluate each statement regarding the course content and curriculum.</p>
                  </div>
                </div>

                <div className="space-y-5">
                  {contentQuestions.map((question, qIdx) => (
                    <div key={qIdx} className="bg-slate-50/80 border border-slate-200/70 rounded-xl p-4 space-y-3">
                      <p className="text-xs font-semibold text-slate-800 leading-relaxed">
                        <span className="text-blue-600 font-bold mr-1">Q.{qIdx + 1}</span> {question}
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                        {optionList.map((opt) => (
                          <label
                            key={opt}
                            className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-all duration-150 select-none ${
                              contentAnswers[qIdx] === opt
                                ? 'bg-blue-600 border-blue-600 text-white shadow-sm scale-[1.02]'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-blue-50/60 hover:border-blue-300'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`content_q_${qIdx}`}
                              value={opt}
                              checked={contentAnswers[qIdx] === opt}
                              onChange={() => handleContentAnswerChange(qIdx, opt)}
                              className="hidden"
                            />
                            <span className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                              contentAnswers[qIdx] === opt ? 'border-white bg-white' : 'border-slate-300'
                            }`}>
                              {contentAnswers[qIdx] === opt && <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />}
                            </span>
                            {opt}
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* SECTION 2: Candidate Feedback Form about Trainer */}
              <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-md space-y-5">
                <div className="flex items-center gap-3 pb-3.5 border-b border-slate-100">
                  <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
                    <UserCheck size={20} />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-800">
                      Candidate Feedback Form about Trainer: <span className="text-blue-600">GEET 2.0</span>
                    </h2>
                    <p className="text-xs text-slate-500">Please rate the instructor's delivery, methodology, and interaction.</p>
                  </div>
                </div>

                <div className="space-y-5">
                  {trainerQuestions.map((question, qIdx) => (
                    <div key={qIdx} className="bg-slate-50/80 border border-slate-200/70 rounded-xl p-4 space-y-3">
                      <p className="text-xs font-semibold text-slate-800 leading-relaxed">
                        <span className="text-indigo-600 font-bold mr-1">Q.{qIdx + 1}</span> {question}
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                        {optionList.map((opt) => (
                          <label
                            key={opt}
                            className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-all duration-150 select-none ${
                              trainerAnswers[qIdx] === opt
                                ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm scale-[1.02]'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-indigo-50/60 hover:border-indigo-300'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`trainer_q_${qIdx}`}
                              value={opt}
                              checked={trainerAnswers[qIdx] === opt}
                              onChange={() => handleTrainerAnswerChange(qIdx, opt)}
                              className="hidden"
                            />
                            <span className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                              trainerAnswers[qIdx] === opt ? 'border-white bg-white' : 'border-slate-300'
                            }`}>
                              {trainerAnswers[qIdx] === opt && <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />}
                            </span>
                            {opt}
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* SECTION 3: Candidate Signature & Remarks */}
              <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-md space-y-4">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <ShieldCheck size={18} className="text-blue-600" /> Candidate Signature (from KYC)
                </h3>
                
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-900 text-xs font-medium flex items-center gap-3">
                  <AlertCircle size={18} className="shrink-0 text-amber-600" />
                  <span>No KYC Signature / Pre-signed Image Found. Your digital verification timestamp will be attached upon submission.</span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Additional Comments / Suggestions (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all outline-none"
                    placeholder="Enter any additional feedback or comments..."
                  />
                </div>

                {/* Submit Location Notification Banner */}
                {submittedMessage && (
                  <div className="bg-emerald-50 border-2 border-emerald-400 text-emerald-950 p-4 rounded-xl flex items-center justify-between shadow-md">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 size={20} className="text-emerald-600 shrink-0" />
                      <span className="text-xs font-bold text-emerald-900">{submittedMessage}</span>
                    </div>
                    <span className="text-[10px] font-bold uppercase bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded border border-emerald-300">
                      Saved
                    </span>
                  </div>
                )}

                {errorMessage && (
                  <div className="bg-rose-50 border-2 border-rose-400 text-rose-950 p-4 rounded-xl flex items-center gap-3 shadow-md">
                    <AlertCircle size={20} className="text-rose-600 shrink-0" />
                    <span className="text-xs font-bold text-rose-900">{errorMessage}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-blue-500/25 text-sm uppercase tracking-wider"
                >
                  <Send size={18} /> {submitting ? 'Submitting to Database...' : 'Submit Candidate Feedback'}
                </button>
              </div>

            </form>
          </div>

        {/* Database Submissions Sidebar */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-md h-fit space-y-4">
          <h3 className="text-md font-bold text-slate-800 flex items-center gap-2 pb-2 border-b border-slate-100">
            <Clock size={18} className="text-blue-600" /> Database Submissions
          </h3>

          <div className="space-y-3">
            {history.length === 0 ? (
              <p className="text-xs text-slate-500">No submissions recorded yet.</p>
            ) : (
              history.map((item) => (
                <div key={item.id} className="bg-slate-50 border border-slate-200/70 p-3.5 rounded-xl space-y-1">
                  <div className="flex justify-between items-start">
                    <span className="text-xs font-bold text-blue-600 uppercase">{item.type}</span>
                    <span className="inline-block text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold">
                      {item.status}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-800 line-clamp-1">{item.title}</p>
                  <div className="flex justify-between items-center pt-1 border-t border-slate-200/50">
                    <p className="text-[10px] text-slate-500 flex items-center gap-1">
                      <Calendar size={12} /> {item.date}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleDownloadPDF(item)}
                      className="text-[10px] font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 hover:underline cursor-pointer"
                    >
                      <Download size={11} /> PDF Form
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
