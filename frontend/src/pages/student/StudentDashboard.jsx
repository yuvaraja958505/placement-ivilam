import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import API from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  GraduationCap, ShieldCheck, Briefcase, Wallet, FileText, Lock,
  CheckCircle2, Clock, ArrowRight, UserCheck, AlertCircle, Building2,
  ChevronRight, Sparkles, Mail, User, BookOpen, Download, MessageSquare
} from 'lucide-react';
import { downloadStudentPDFFile } from '../../utils/exportStudentData';
import { openWhatsApp, WhatsAppTemplates } from '../../utils/whatsapp';

export const StudentDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [student, setStudent] = useState(null);
  const [placements, setPlacements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStudentDashboardData();
  }, []);

  const fetchStudentDashboardData = async () => {
    try {
      const res = await API.get('/students/index.php');
      if (res.data && res.data.success && res.data.data) {
        const sData = Array.isArray(res.data.data) ? res.data.data[0] : res.data.data;
        setStudent(sData);
      }
    } catch (e) {
      console.log('Error loading student profile for dashboard', e);
    }

    try {
      const pRes = await API.get('/placements/index.php');
      if (pRes.data && pRes.data.success && pRes.data.data) {
        setPlacements(pRes.data.data.slice(0, 3));
      }
    } catch (e) {
      console.log('Error loading placements', e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-xs text-slate-500 font-semibold">Loading student dashboard...</div>;
  }

  const studentName = student?.full_name || user?.full_name || 'Student';
  const studentCode = student?.student_id || user?.unique_id || 'STU-00003';
  const kycStatus = student?.kyc_status || 'pending';
  const placementStatus = student?.placement_status || 'Eligible';

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl mx-auto bg-slate-50/50 min-h-screen">

      {/* 1. Student Welcome Header Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-900 text-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-5 sm:gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-white text-xs font-semibold uppercase tracking-wider">
              <GraduationCap size={15} /> Student Dashboard
            </div>
            <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-white">
              Welcome back, {studentName}! 👋
            </h1>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-blue-100 font-medium pt-1">
              <span className="bg-white/10 px-2.5 py-1 rounded-lg border border-white/10 font-mono font-bold">
                ID: {studentCode}
              </span>
              <span>•</span>
              <span>Dept: {student?.department || 'Computer Science'}</span>
              <span>•</span>
              <span>College: {student?.college_name || 'Ivilam Academy'}</span>
            </div>
          </div>

          {/* Quick Header Buttons */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
            <button
              onClick={() => navigate('/student/profile')}
              className="flex-1 sm:flex-none justify-center px-4 py-2.5 bg-white text-blue-700 hover:bg-blue-50 font-bold rounded-xl text-xs shadow-md transition flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <User size={15} /> My Profile
            </button>
            <button
              onClick={() => navigate('/student/wallet')}
              className="flex-1 sm:flex-none justify-center px-4 py-2.5 bg-white/15 hover:bg-white/25 border border-white/20 text-white font-bold rounded-xl text-xs backdrop-blur-md transition flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <Wallet size={15} /> Wallet Balance
            </button>
            <button
              onClick={() => openWhatsApp(student?.trainer_phone || '919876543210', WhatsAppTemplates.studentQueryToTrainer(student || user, student?.trainer_name || 'Placement Coordinator'))}
              className="flex-1 sm:flex-none justify-center px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 border border-emerald-400 text-white font-bold rounded-xl text-xs shadow-md transition flex items-center gap-2 cursor-pointer active:scale-95"
              title="Chat with Placement Cell / Trainer on WhatsApp"
            >
              <MessageSquare size={15} /> WhatsApp Support
            </button>
          </div>
        </div>
      </div>

      {/* 2. Top Stats Overview Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">

        {/* Card 1: KYC Verification Status */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex items-center justify-between hover:border-blue-300 transition">
          <div className="space-y-1">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">KYC Status</span>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold capitalize ${kycStatus === 'approved' || kycStatus === 'verified'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-amber-50 text-amber-700 border border-amber-200'
              }`}>
              {kycStatus === 'approved' || kycStatus === 'verified' ? <CheckCircle2 size={13} /> : <Clock size={13} />}
              {kycStatus}
            </span>
          </div>
          <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl">
            <ShieldCheck size={22} />
          </div>
        </div>

        {/* Card 2: Placement Eligibility */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex items-center justify-between hover:border-blue-300 transition">
          <div className="space-y-1">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Placement Status</span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
              <CheckCircle2 size={13} /> {placementStatus}
            </span>
          </div>
          <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl">
            <Briefcase size={22} />
          </div>
        </div>

        {/* Card 3: Training Progress */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex items-center justify-between hover:border-blue-300 transition">
          <div className="space-y-1">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Training Program</span>
            <span className="text-sm font-extrabold text-slate-800 block">GEET 2.0 Module</span>
            <span className="text-[11px] text-emerald-600 font-semibold">Active & Attending</span>
          </div>
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
            <BookOpen size={22} />
          </div>
        </div>

        {/* Card 4: Wallet Balance */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex items-center justify-between hover:border-blue-300 transition">
          <div className="space-y-1">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Stipends & Wallet</span>
            <span className="text-lg font-extrabold text-slate-900 font-mono block">₹5,250.00</span>
            <span className="text-[11px] text-slate-400 font-medium">Updated today</span>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
            <Wallet size={22} />
          </div>
        </div>

      </div>

      {/* 3. Main Dashboard Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left Section (2 Cols): Active Placement Drives & Forms */}
        <div className="lg:col-span-2 space-y-6">

          {/* Active Placement Drives Card */}
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Briefcase size={18} className="text-blue-600" /> Active Placement Drives
                </h3>
                <p className="text-xs text-slate-500">Recruitment drives available for your course & batch.</p>
              </div>
              <button
                onClick={() => navigate('/student/placements')}
                className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
              >
                View All Drives <ChevronRight size={14} />
              </button>
            </div>

            <div className="space-y-3">
              {[
                { company: 'Tata Consultancy Services (TCS)', role: 'Software Engineer Trainee', package: '₹4.50 - ₹7.00 LPA', location: 'Chennai / Hyderabad', deadline: '24 Sep 2026' },
                { company: 'Infosys Campus Drive 2026', role: 'Systems Engineer', package: '₹5.00 LPA', location: 'Coimbatore / Bangalore', deadline: '28 Sep 2026' },
                { company: 'Wipro NTH Off-Campus Drive', role: 'Project Engineer', package: '₹4.20 LPA', location: 'Pan India', deadline: '05 Oct 2026' }
              ].map((drive, idx) => (
                <div key={idx} className="p-4 bg-slate-50/80 border border-slate-200/80 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 hover:bg-slate-100/70 transition">
                  <div className="space-y-1">
                    <h4 className="text-xs font-extrabold text-slate-900">{drive.company}</h4>
                    <p className="text-xs font-semibold text-blue-600">{drive.role}</p>
                    <div className="flex items-center gap-3 text-[11px] text-slate-500 pt-0.5">
                      <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        {drive.package}
                      </span>
                      <span>•</span>
                      <span>{drive.location}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => navigate('/student/placements')}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition cursor-pointer shrink-0"
                  >
                    Apply Now
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Candidate Feedback & Counselling Quick Links */}
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <FileText size={18} className="text-indigo-600" /> Student Forms & Support
              </h3>
              <button
                type="button"
                onClick={() => downloadStudentPDFFile(student || user)}
                className="text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition cursor-pointer"
              >
                <Download size={13} /> Download Student Form (PDF)
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div
                onClick={() => navigate('/student/forms/feedback')}
                className="p-4 bg-gradient-to-br from-blue-50 to-indigo-50/50 border border-blue-200/80 rounded-2xl cursor-pointer hover:shadow-md transition space-y-2 group"
              >
                <div className="p-2.5 bg-blue-600 text-white rounded-xl w-fit group-hover:scale-105 transition">
                  <FileText size={18} />
                </div>
                <h4 className="text-xs font-bold text-slate-900">Candidate Feedback Form</h4>
                <p className="text-[11px] text-slate-500 leading-relaxed">Submit evaluation about GEET 2.0 content and trainer methodology.</p>
                <span className="text-xs font-bold text-blue-600 inline-flex items-center gap-1 group-hover:translate-x-1 transition">
                  Fill Feedback <ArrowRight size={13} />
                </span>
              </div>

              <div
                onClick={() => navigate('/student/forms/counselling')}
                className="p-4 bg-gradient-to-br from-indigo-50 to-purple-50/50 border border-indigo-200/80 rounded-2xl cursor-pointer hover:shadow-md transition space-y-2 group"
              >
                <div className="p-2.5 bg-indigo-600 text-white rounded-xl w-fit group-hover:scale-105 transition">
                  <UserCheck size={18} />
                </div>
                <h4 className="text-xs font-bold text-slate-900">Candidate Counselling Form</h4>
                <p className="text-[11px] text-slate-500 leading-relaxed">Schedule 1-on-1 career guidance & resume evaluation session.</p>
                <span className="text-xs font-bold text-indigo-600 inline-flex items-center gap-1 group-hover:translate-x-1 transition">
                  Request Session <ArrowRight size={13} />
                </span>
              </div>
            </div>
          </div>

        </div>

        {/* Right Section (1 Col): Profile Completion & Quick Actions */}
        <div className="space-y-6">

          {/* Profile Completion Meter */}
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Sparkles size={16} className="text-amber-500" /> Profile Completion
            </h3>

            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-700">Completion Status</span>
                <span className="font-extrabold text-blue-600">85%</span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-blue-600 rounded-full w-[85%]" />
              </div>
            </div>

            <div className="space-y-2 text-xs pt-1">
              <div className="flex items-center gap-2 text-emerald-700 font-semibold">
                <CheckCircle2 size={15} /> Personal Details Updated
              </div>
              <div className="flex items-center gap-2 text-emerald-700 font-semibold">
                <CheckCircle2 size={15} /> Bank Account Details Saved
              </div>
              <div className="flex items-center gap-2 text-amber-700 font-semibold">
                <Clock size={15} /> KYC Proofs Pending Verification
              </div>
            </div>

            <button
              onClick={() => navigate('/student/profile')}
              className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition cursor-pointer"
            >
              Update Profile Details
            </button>
          </div>

          {/* Quick Shortcuts Box */}
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Quick Shortcuts</h3>

            <div className="space-y-1.5 text-xs">
              <button
                onClick={() => navigate('/student/password')}
                className="w-full flex items-center justify-between p-3 bg-slate-50 hover:bg-blue-50 rounded-xl font-semibold text-slate-700 hover:text-blue-700 transition cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Lock size={16} className="text-slate-500" />
                  <span>Change Password</span>
                </div>
                <ChevronRight size={14} />
              </button>

              <button
                onClick={() => navigate('/student/mail')}
                className="w-full flex items-center justify-between p-3 bg-slate-50 hover:bg-blue-50 rounded-xl font-semibold text-slate-700 hover:text-blue-700 transition cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Mail size={16} className="text-slate-500" />
                  <span>Mail System</span>
                </div>
                <ChevronRight size={14} />
              </button>

              <button
                onClick={() => navigate('/student/kyc')}
                className="w-full flex items-center justify-between p-3 bg-slate-50 hover:bg-blue-50 rounded-xl font-semibold text-slate-700 hover:text-blue-700 transition cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <ShieldCheck size={16} className="text-slate-500" />
                  <span>KYC Proofs & Documents</span>
                </div>
                <ChevronRight size={14} />
              </button>

              <button
                onClick={() => openWhatsApp(student?.trainer_phone || '919876543210', WhatsAppTemplates.studentQueryToTrainer(student || user, student?.trainer_name || 'Placement Coordinator'))}
                className="w-full flex items-center justify-between p-3 bg-emerald-50 hover:bg-emerald-100 rounded-xl font-semibold text-emerald-800 transition cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <MessageSquare size={16} className="text-emerald-600" />
                  <span>WhatsApp Coordinator Support</span>
                </div>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
