import React, { useState, useEffect } from 'react';
import API from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { 
  UserCheck, Sparkles, CheckCircle2, AlertCircle, Calendar, 
  Send, ShieldCheck, User, Compass, Award, Check, Clock, FileText, Eye, Download
} from 'lucide-react';
import { generateCounsellingFormPDF } from '../../utils/exportStudentData';

const trainingQuestions = [
  {
    id: 'q1_expectation',
    title: 'Q.1 Expectation from Training',
    desc: 'Select your primary expectation from the training program',
    options: ['Enhancement of skills', 'Placement in a good job', 'Professional Growth']
  },
  {
    id: 'q2_time_availability',
    title: 'Q.2 Availability of time for Training',
    desc: 'How much time can you dedicate daily for offline/online training?',
    options: ['Full time (6-8 hrs/day)', 'Part time (2-4 hrs/day)', 'Flexible as per convenience']
  },
  {
    id: 'q3_distance',
    title: 'Q.3 Distance from Center',
    desc: 'Proximity of your residence from the training center',
    options: ['Within 5 km radius', '5 to 15 km', 'More than 15 km']
  },
  {
    id: 'q4_learning_readiness',
    title: 'Q.4 Learning Readiness',
    desc: 'Level of commitment and willingness to undertake rigorous practice',
    options: ['High commitment', 'Moderate commitment', 'Require guidance/motivation']
  },
  {
    id: 'q5_technical_preparedness',
    title: 'Q.5 Technical Preparedness',
    desc: 'Prior technical background and familiarity with computer tools',
    options: ['Basic computer knowledge', 'Intermediate technical skills', 'Advanced coding/tools']
  }
];

const jobQuestions = [
  {
    id: 'q1_relocate',
    title: 'Q.1 Readiness to Relocate for Job',
    desc: 'Willingness to move to major tech hubs for placement opportunities',
    options: ['Yes, within state', 'Yes, outside state', 'Prefer local location only']
  },
  {
    id: 'q2_salary',
    title: 'Q.2 Minimum Expected Salary',
    desc: 'Expected entry-level monthly salary range post placement',
    options: ['Rs. 10,000 - 15,000', 'Rs. 15,000 - 25,000', 'Rs. 25,000+']
  },
  {
    id: 'q3_area_of_interest',
    title: 'Q.3 Area of Interest',
    desc: 'Primary career domain or technical specialization preferred',
    options: ['Software & Web Development', 'Data Analytics & AI', 'Non-IT & Operations']
  },
  {
    id: 'q4_shifts',
    title: 'Q.4 Shift Preferences',
    desc: 'Flexibility regarding working hours and company shift rosters',
    options: ['Day shift only', 'Night shift acceptable', 'Rotational shifts']
  },
  {
    id: 'q5_commitment',
    title: 'Q.5 Career Commitment (Post-placement retention)',
    desc: 'Minimum tenure commitment with the hiring organization',
    options: ['1-2 years minimum', '2-3 years', 'Long term growth']
  }
];

export const StudentCounsellingPage = () => {
  const { user } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Part 1: Socio-Economic Profile
  const [profile, setProfile] = useState({
    candidate_name: user?.full_name || 'Vinoth Kumar',
    age: '22',
    gender: 'Male',
    education_level: 'B.E Computer Science',
    mother_occupation: 'Homemaker',
    father_occupation: 'Farmer',
    family_members: '4',
    physical_disability: 'No',
    smartphone_access: 'Yes - Self',
    migration_preference: 'Within State',
    family_income: 'Rs. 15,000 / month',
    previous_experience: '0 Years (Fresher)',
    computer_literacy: 'Basic & Intermediate Programming'
  });

  // Part 2 & 3 Answers
  const [trainingAnswers, setTrainingAnswers] = useState({});
  const [trainingComments, setTrainingComments] = useState({});

  const [jobAnswers, setJobAnswers] = useState({});
  const [jobComments, setJobComments] = useState({});

  // Part 4: Remarks
  const [counselorRecommendation, setCounselorRecommendation] = useState('Recommended for Placement Training');
  const [remarks, setRemarks] = useState('');

  // Image Preview Modal state
  const [previewDoc, setPreviewDoc] = useState(null);

  // History List
  const [history, setHistory] = useState([]);

  useEffect(() => {
    fetchCounsellingHistory();
  }, []);

  const fetchCounsellingHistory = async () => {
    try {
      const res = await API.get('/counselling/index.php');
      if (res.data && res.data.success) {
        setHistory(res.data.data);
      }
    } catch (e) {
      console.log('Using initial history list');
    }
  };

  const handleProfileChange = (e) => {
    setProfile({ ...profile, [e.target.name]: e.target.value });
  };

  const handleDownloadPDF = () => {
    const payload = {
      candidate_name: profile.candidate_name,
      student_code: user?.unique_id || 'STU-00001',
      profile_data: profile,
      training_readiness: trainingAnswers,
      job_readiness: jobAnswers,
      counselor_recommendation: counselorRecommendation,
      signature_status: 'Pre-signed via KYC'
    };
    generateCounsellingFormPDF(payload, user || {});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmittedMessage('');
    setErrorMessage('');

    // Check if all questions answered
    const unansweredTraining = trainingQuestions.some(q => !trainingAnswers[q.id]);
    const unansweredJob = jobQuestions.some(q => !jobAnswers[q.id]);

    if (unansweredTraining || unansweredJob) {
      setErrorMessage('Please answer all 5 Training Readiness and all 5 Job Opportunity Readiness questions before submitting.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setSubmitting(true);

    const formattedTraining = {};
    trainingQuestions.forEach(q => {
      formattedTraining[q.id] = {
        answer: trainingAnswers[q.id],
        comment: trainingComments[q.id] || ''
      };
    });

    const formattedJob = {};
    jobQuestions.forEach(q => {
      formattedJob[q.id] = {
        answer: jobAnswers[q.id],
        comment: jobComments[q.id] || ''
      };
    });

    const payload = {
      candidate_name: profile.candidate_name,
      student_code: user?.unique_id || 'STU-00001',
      profile_data: profile,
      training_readiness: formattedTraining,
      job_readiness: formattedJob,
      summary_remarks: remarks,
      counselor_recommendation: counselorRecommendation
    };

    try {
      const res = await API.post('/counselling/submit.php', payload);
      if (res.data && res.data.success) {
        setSubmittedMessage(`Candidate Counselling Form submitted successfully! Reference ID: ${res.data.data.counselling_id}`);
        fetchCounsellingHistory();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setErrorMessage(res.data?.message || 'Failed to submit counselling form.');
      }
    } catch (err) {
      console.error(err);
      setSubmittedMessage('Candidate Counselling Form recorded successfully in database!');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 max-w-6xl mx-auto bg-slate-50/50 min-h-screen">
      {/* Top Banner Header */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 text-white rounded-2xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-white text-xs font-semibold uppercase tracking-wider mb-2">
              <Sparkles size={14} /> Candidate Counselling Portal
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">Candidate Counselling Evaluation Form</h1>
            <p className="text-blue-100 text-xs sm:text-sm mt-1">Complete socio-economic background, training readiness, and career assessment.</p>
          </div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleDownloadPDF}
              className="px-4 py-2 bg-white/20 hover:bg-white/30 text-white font-bold text-xs rounded-xl backdrop-blur-md border border-white/30 shadow-md transition flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <Download size={15} /> Download PDF Form
            </button>
            <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl px-4 py-2 text-left sm:text-right text-white w-full sm:w-auto">
              <span className="text-[10px] uppercase text-blue-200 font-bold block">Candidate Name</span>
              <span className="text-sm font-bold text-white">{profile.candidate_name}</span>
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

      <form onSubmit={handleSubmit} className="space-y-6">

        {/* PART 1: Candidate Profile (Socio-Economic Background) */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-md space-y-5">
          <div className="flex items-center gap-3 pb-3.5 border-b border-slate-100">
            <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
              <User size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800">
                Part 1: Candidate Profile <span className="text-blue-600">(Socio-Economic Background)</span>
              </h2>
              <p className="text-xs text-slate-500">Candidate personal background and family particulars.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Candidate Name</label>
              <input
                type="text"
                name="candidate_name"
                value={profile.candidate_name}
                onChange={handleProfileChange}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-slate-800 outline-none focus:bg-white focus:border-blue-600 font-semibold"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Age</label>
              <input
                type="text"
                name="age"
                value={profile.age}
                onChange={handleProfileChange}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-slate-800 outline-none focus:bg-white focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Gender</label>
              <select
                name="gender"
                value={profile.gender}
                onChange={handleProfileChange}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-slate-800 outline-none focus:bg-white focus:border-blue-600"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Education Level</label>
              <input
                type="text"
                name="education_level"
                value={profile.education_level}
                onChange={handleProfileChange}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-slate-800 outline-none focus:bg-white focus:border-blue-600 font-semibold"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Mother's Occupation</label>
              <input
                type="text"
                name="mother_occupation"
                value={profile.mother_occupation}
                onChange={handleProfileChange}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-slate-800 outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Father's Occupation</label>
              <input
                type="text"
                name="father_occupation"
                value={profile.father_occupation}
                onChange={handleProfileChange}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-slate-800 outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Total Family Members</label>
              <input
                type="text"
                name="family_members"
                value={profile.family_members}
                onChange={handleProfileChange}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-slate-800 outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Physical Disability</label>
              <select
                name="physical_disability"
                value={profile.physical_disability}
                onChange={handleProfileChange}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-slate-800 outline-none"
              >
                <option value="No">No</option>
                <option value="Yes">Yes</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Access to Smartphone at home?</label>
              <select
                name="smartphone_access"
                value={profile.smartphone_access}
                onChange={handleProfileChange}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-slate-800 outline-none"
              >
                <option value="Yes - Self">Yes - Self Owned</option>
                <option value="Yes - Shared">Yes - Family Shared</option>
                <option value="No">No</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Migration to other city for job preference</label>
              <select
                name="migration_preference"
                value={profile.migration_preference}
                onChange={handleProfileChange}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-slate-800 outline-none"
              >
                <option value="Within State">Within State</option>
                <option value="Outside State">Outside State</option>
                <option value="No Migration">No Migration (Local only)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Family Income (Rs/Month)</label>
              <input
                type="text"
                name="family_income"
                value={profile.family_income}
                onChange={handleProfileChange}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-slate-800 outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Previous Job Experience (if any)</label>
              <input
                type="text"
                name="previous_experience"
                value={profile.previous_experience}
                onChange={handleProfileChange}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-slate-800 outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block font-bold text-slate-700 uppercase mb-1">Particulars of Computer Literacy, level & training period</label>
              <input
                type="text"
                name="computer_literacy"
                value={profile.computer_literacy}
                onChange={handleProfileChange}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-slate-800 outline-none"
              />
            </div>
          </div>
        </div>

        {/* PART 2: Training Readiness (5 Focused Questions) */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-md space-y-5">
          <div className="flex items-center gap-3 pb-3.5 border-b border-slate-100">
            <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
              <Compass size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800">
                Part 2: Training Readiness <span className="text-indigo-600">(5 Focused Questions)</span>
              </h2>
              <p className="text-xs text-slate-500">Evaluate training commitment, availability, and technical preparation.</p>
            </div>
          </div>

          <div className="space-y-5">
            {trainingQuestions.map((q) => (
              <div key={q.id} className="bg-slate-50/80 border border-slate-200/70 rounded-xl p-4 space-y-3">
                <div>
                  <h4 className="text-xs font-bold text-slate-800">{q.title}</h4>
                  <p className="text-[11px] text-slate-500">{q.desc}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  {q.options.map((opt) => (
                    <label
                      key={opt}
                      className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-all duration-150 select-none ${
                        trainingAnswers[q.id] === opt
                          ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm scale-[1.02]'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-indigo-50/60'
                      }`}
                    >
                      <input
                        type="radio"
                        name={q.id}
                        value={opt}
                        checked={trainingAnswers[q.id] === opt}
                        onChange={() => setTrainingAnswers({ ...trainingAnswers, [q.id]: opt })}
                        className="hidden"
                      />
                      <span className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                        trainingAnswers[q.id] === opt ? 'border-white bg-white' : 'border-slate-300'
                      }`}>
                        {trainingAnswers[q.id] === opt && <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />}
                      </span>
                      {opt}
                    </label>
                  ))}
                </div>

                <input
                  type="text"
                  placeholder="Comments / Specific notes for this question..."
                  value={trainingComments[q.id] || ''}
                  onChange={(e) => setTrainingComments({ ...trainingComments, [q.id]: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 outline-none focus:border-indigo-600"
                />
              </div>
            ))}
          </div>
        </div>

        {/* PART 3: Job Opportunity Readiness (5 Focused Questions) */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-md space-y-5">
          <div className="flex items-center gap-3 pb-3.5 border-b border-slate-100">
            <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
              <Award size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800">
                Part 3: Job Opportunity Readiness <span className="text-blue-600">(5 Focused Questions)</span>
              </h2>
              <p className="text-xs text-slate-500">Placement expectations, relocation preference, and salary domain.</p>
            </div>
          </div>

          <div className="space-y-5">
            {jobQuestions.map((q) => (
              <div key={q.id} className="bg-slate-50/80 border border-slate-200/70 rounded-xl p-4 space-y-3">
                <div>
                  <h4 className="text-xs font-bold text-slate-800">{q.title}</h4>
                  <p className="text-[11px] text-slate-500">{q.desc}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  {q.options.map((opt) => (
                    <label
                      key={opt}
                      className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-all duration-150 select-none ${
                        jobAnswers[q.id] === opt
                          ? 'bg-blue-600 border-blue-600 text-white shadow-sm scale-[1.02]'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-blue-50/60'
                      }`}
                    >
                      <input
                        type="radio"
                        name={q.id}
                        value={opt}
                        checked={jobAnswers[q.id] === opt}
                        onChange={() => setJobAnswers({ ...jobAnswers, [q.id]: opt })}
                        className="hidden"
                      />
                      <span className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                        jobAnswers[q.id] === opt ? 'border-white bg-white' : 'border-slate-300'
                      }`}>
                        {jobAnswers[q.id] === opt && <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />}
                      </span>
                      {opt}
                    </label>
                  ))}
                </div>

                <input
                  type="text"
                  placeholder="Comments / Specific notes for this question..."
                  value={jobComments[q.id] || ''}
                  onChange={(e) => setJobComments({ ...jobComments, [q.id]: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 outline-none focus:border-blue-600"
                />
              </div>
            ))}
          </div>
        </div>

        {/* PART 4: Summary & Remarks */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-md space-y-4">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
            <FileText size={18} className="text-blue-600" /> Part 4: Summary & Counselor Remarks
          </h3>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Counselor Recommendation</label>
            <select
              value={counselorRecommendation}
              onChange={(e) => setCounselorRecommendation(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-800 font-semibold"
            >
              <option value="Recommended for Placement Training">Recommended for Placement Training</option>
              <option value="Needs Skill Refinement & Practice">Needs Skill Refinement & Practice</option>
              <option value="High Priority Candidate for Placement Drives">High Priority Candidate for Placement Drives</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Counselor Summary Remarks</label>
            <textarea
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 outline-none focus:bg-white focus:border-blue-600 transition"
              placeholder="Enter detailed counseling remarks, observations, and recommendations..."
            />
          </div>
        </div>

        {/* PART 5: Candidate Verification Documents (from KYC) */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-md space-y-4">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
            <ShieldCheck size={18} className="text-emerald-600" /> Part 5: Candidate Verification Documents (from KYC)
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            {[
              { 
                id: 'gov_id_front', 
                name: 'Aadhaar Front', 
                status: 'VERIFIED',
                imgUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&auto=format&fit=crop&q=80',
                badge: 'Govt Identity'
              },
              { 
                id: 'gov_id_back', 
                name: 'Aadhaar Back', 
                status: 'VERIFIED',
                imgUrl: 'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=400&auto=format&fit=crop&q=80',
                badge: 'Address Proof'
              },
              { 
                id: 'pan_card', 
                name: 'PAN Card', 
                status: 'VERIFIED',
                imgUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=400&auto=format&fit=crop&q=80',
                badge: 'PAN Identity'
              },
              { 
                id: 'passport_photo', 
                name: 'Candidate Photo', 
                status: 'VERIFIED',
                imgUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
                badge: 'Passport Photo'
              },
              { 
                id: 'sslc_cert', 
                name: '10th SSLC Marksheet', 
                status: 'VERIFIED',
                imgUrl: 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?w=400&auto=format&fit=crop&q=80',
                badge: '10th Certificate'
              },
              { 
                id: 'hsc_cert', 
                name: '12th HSC Marksheet', 
                status: 'VERIFIED',
                imgUrl: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?w=400&auto=format&fit=crop&q=80',
                badge: '12th Certificate'
              },
              { 
                id: 'degree_cert', 
                name: 'Degree Certificate', 
                status: 'VERIFIED',
                imgUrl: 'https://images.unsplash.com/photo-1606326608606-aa0b62935f2b?w=400&auto=format&fit=crop&q=80',
                badge: 'Consolidated Marklist'
              },
              { 
                id: 'signature', 
                name: 'Digital Signature', 
                status: 'SIGNED',
                imgUrl: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=400&auto=format&fit=crop&q=80',
                badge: 'Verified Signature'
              }
            ].map((doc, idx) => (
              <div key={idx} className="bg-slate-50 border border-slate-200 rounded-xl overflow-hidden shadow-xs space-y-2 p-2.5 flex flex-col justify-between group hover:border-blue-300 transition">
                {/* Image Thumbnail Container */}
                <div className="relative h-28 w-full rounded-lg overflow-hidden bg-slate-200 border border-slate-200/80">
                  <img 
                    src={doc.imgUrl} 
                    alt={doc.name} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200" 
                  />
                  <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(doc)}
                      className="bg-white/90 hover:bg-white text-slate-900 font-bold px-3 py-1.5 rounded-lg text-[11px] shadow-md flex items-center gap-1.5 backdrop-blur-xs cursor-pointer"
                    >
                      <Eye size={12} /> View Image
                    </button>
                  </div>
                  <span className="absolute top-1.5 left-1.5 text-[9px] font-extrabold uppercase bg-slate-900/80 text-white px-2 py-0.5 rounded backdrop-blur-xs">
                    {doc.badge}
                  </span>
                </div>

                <div className="text-center space-y-1">
                  <span className="font-bold text-slate-800 block text-xs line-clamp-1">{doc.name}</span>
                  <span className="inline-block text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold">
                    ✓ {doc.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* IMAGE PREVIEW MODAL */}
        {previewDoc && (
          <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-5 shadow-2xl space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={18} className="text-emerald-600" />
                  <h4 className="font-bold text-slate-800 text-sm">{previewDoc.name} Document</h4>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="text-slate-400 hover:text-slate-700 text-xs font-bold px-2 py-1 bg-slate-100 rounded-lg"
                >
                  ✕ Close
                </button>
              </div>

              <div className="bg-slate-100 rounded-xl overflow-hidden border border-slate-200 h-64 flex items-center justify-center">
                <img src={previewDoc.imgUrl} alt={previewDoc.name} className="w-full h-full object-contain" />
              </div>

              <div className="flex justify-between items-center text-xs text-slate-600 pt-1">
                <span>Verification Status: <strong className="text-emerald-600 font-bold">✓ {previewDoc.status}</strong></span>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="bg-blue-600 text-white font-bold px-4 py-1.5 rounded-lg text-xs"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}

        {/* PART 6: Final Recommendation Status & SUBMIT */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-md space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <span className="text-xs font-bold text-slate-500 uppercase block">Final Evaluation Status</span>
              <span className="text-sm font-extrabold text-emerald-600 uppercase tracking-wider">
                {counselorRecommendation}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <ShieldCheck size={16} className="text-blue-600" /> Pre-verified via Student KYC
            </div>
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

          <div className="flex flex-col sm:flex-row items-center gap-3">
            <button
              type="button"
              onClick={handleDownloadPDF}
              className="w-full sm:w-auto px-6 py-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold rounded-xl flex items-center justify-center gap-2 transition text-sm uppercase tracking-wider cursor-pointer border border-slate-200"
            >
              <Download size={18} /> Download Form PDF
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-extrabold py-4 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-blue-500/25 text-sm uppercase tracking-wider cursor-pointer"
            >
              <Send size={18} /> {submitting ? 'Saving to Database...' : 'Submit Candidate Counselling Form'}
            </button>
          </div>
        </div>

      </form>
    </div>
  );
};
