import React, { useState } from 'react';
import {
  Mail, Inbox, Send, Star, Trash2, Edit3, Search, Paperclip,
  CheckCircle2, Clock, User, ShieldCheck, ChevronRight, AlertCircle, ArrowLeft, RefreshCw, MessageSquare
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { openWhatsApp, WhatsAppTemplates } from '../../utils/whatsapp';

export const StudentMailPage = () => {
  const { user } = useAuth();
  const [activeFolder, setActiveFolder] = useState('inbox'); // 'inbox', 'sent', 'starred'
  const [selectedMail, setSelectedMail] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCompose, setShowCompose] = useState(false);

  // Compose form state
  const [composeForm, setComposeForm] = useState({
    recipient: 'Placement Cell',
    subject: '',
    message: ''
  });
  const [sentMsg, setSentMsg] = useState('');

  // Sample emails list
  const [mails, setMails] = useState([
    {
      id: 1,
      folder: 'inbox',
      sender: 'Placement Cell Admin',
      email: 'placements@ivilam.com',
      avatarRole: 'Admin',
      subject: 'Interview Schedule: TCS Campus Recruitment Drive 2026',
      date: '2026-09-16 09:30 AM',
      read: false,
      starred: true,
      preview: 'Dear Student, Your interview for TCS Software Engineer role has been scheduled for tomorrow...',
      body: `Dear Vinoth Kumar,

We are pleased to inform you that your application for the TCS Campus Recruitment Drive 2026 (Software Engineer position) has passed the initial screening.

Interview Details:
- Date: 17th September 2026
- Time: 10:30 AM IST
- Venue: Main Auditorium / Virtual Link 2
- Requirements: Please bring 2 physical copies of your updated resume and college ID proof.

Best Regards,
Placement Cell, Ivilam Corporate Pvt Ltd.`
    },
    {
      id: 2,
      folder: 'inbox',
      sender: 'Dr. Ramesh Kumar (Trainer)',
      email: 'ramesh.k@ivilam.com',
      avatarRole: 'Trainer',
      subject: 'Feedback Evaluation Received & GEET 2.0 Module Review',
      date: '2026-09-15 04:15 PM',
      read: true,
      starred: false,
      preview: 'Thank you for submitting your candidate feedback for the GEET 2.0 module. Your inputs have been recorded...',
      body: `Hi Vinoth,

Thank you for submitting your detailed candidate feedback regarding the GEET 2.0 training module and practical assessment.

We have noted your comments regarding analytical problem-solving tasks. Extra practice sessions will be scheduled during next week's practical hours.

Keep up the great effort!

Regards,
Dr. Ramesh Kumar
Lead Technical Trainer`
    },
    {
      id: 3,
      folder: 'inbox',
      sender: 'System Security & KYC Center',
      email: 'kyc-verify@ivilam.com',
      avatarRole: 'System',
      subject: 'KYC Document Verification Status: Pending Approval',
      date: '2026-09-14 11:45 AM',
      read: true,
      starred: false,
      preview: 'Your submitted Aadhar Card and Resume have been received and are currently under verification by Staff...',
      body: `Hello Vinoth Kumar,

This is an automated notification from the Ivilam KYC Center.

Your submitted documents (Aadhar Card, PAN Card, Resume) have been received. 
Status: PENDING ADMIN/STAFF VERIFICATION.

You will receive an update once your documents are verified.

Thank you,
Ivilam Security & Verification Operations`
    },
    {
      id: 4,
      folder: 'sent',
      sender: 'Me (Vinoth Kumar)',
      email: user?.email || 'student@ivilam.com',
      avatarRole: 'Student',
      subject: 'Request for Counselling Session on Resume Review',
      date: '2026-09-12 02:20 PM',
      read: true,
      starred: false,
      preview: 'Respected Sir, I have submitted the counselling form requesting a resume review session...',
      body: `Respected Sir/Madam,

I have submitted a counselling request form for 1-on-1 resume guidance prior to the upcoming placement drive. 
Kindly let me know the scheduled time slot.

Thank you,
Vinoth Kumar`
    }
  ]);

  const toggleStar = (e, mailId) => {
    e.stopPropagation();
    setMails(mails.map(m => m.id === mailId ? { ...m, starred: !m.starred } : m));
  };

  const handleSelectMail = (mail) => {
    setSelectedMail(mail);
    setMails(mails.map(m => m.id === mail.id ? { ...m, read: true } : m));
  };

  const handleSendCompose = (e) => {
    e.preventDefault();
    if (!composeForm.subject || !composeForm.message) return;

    const newMail = {
      id: Date.now(),
      folder: 'sent',
      sender: `Me (${user?.full_name || 'Vinoth Kumar'})`,
      email: user?.email || 'student@ivilam.com',
      avatarRole: 'Student',
      subject: composeForm.subject,
      date: new Date().toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' }),
      read: true,
      starred: false,
      preview: composeForm.message.slice(0, 80) + '...',
      body: composeForm.message
    };

    setMails([newMail, ...mails]);
    setComposeForm({ recipient: 'Placement Cell', subject: '', message: '' });
    setShowCompose(false);
    setSentMsg('Mail sent successfully!');
    setTimeout(() => setSentMsg(''), 4000);
  };

  const filteredMails = mails.filter(m => {
    const matchesFolder = activeFolder === 'starred' ? m.starred : m.folder === activeFolder;
    const matchesSearch = m.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.sender.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.preview.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFolder && matchesSearch;
  });

  const unreadCount = mails.filter(m => m.folder === 'inbox' && !m.read).length;

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 max-w-6xl mx-auto bg-slate-50/50 min-h-screen">

      {/* Top Header Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-900 text-white rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-white text-xs font-semibold uppercase tracking-wider mb-2">
              <Mail size={14} /> Official Mail Center
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">Student Internal Mail System</h1>
            <p className="text-blue-100 text-xs sm:text-sm mt-1">Communicate with Placement Cell, Trainers, and System Support.</p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap w-full sm:w-auto">
            <button
              onClick={() => openWhatsApp('919876543210', WhatsAppTemplates.studentQueryToTrainer(user, 'Placement Coordinator'))}
              className="flex-1 sm:flex-none justify-center px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl text-xs shadow-md transition flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <MessageSquare size={16} /> WhatsApp Support
            </button>
            <button
              onClick={() => setShowCompose(true)}
              className="flex-1 sm:flex-none justify-center px-5 py-2.5 bg-white text-blue-700 hover:bg-blue-50 font-bold rounded-xl text-xs shadow-md transition flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <Edit3 size={16} /> Compose New Mail
            </button>
          </div>
        </div>
      </div>

      {sentMsg && (
        <div className="bg-emerald-50 border-2 border-emerald-400 text-emerald-950 px-5 py-3.5 rounded-2xl flex items-center gap-2 text-xs font-bold shadow-md">
          <CheckCircle2 size={18} className="text-emerald-600" /> {sentMsg}
        </div>
      )}

      {/* Main Mail Layout */}
      <div className="bg-white border border-slate-200/90 rounded-3xl shadow-xs overflow-hidden grid grid-cols-1 md:grid-cols-4 min-h-[550px]">

        {/* Mail Sidebar Filters */}
        <div className="p-4 border-r border-slate-100 bg-slate-50/50 space-y-4">
          <button
            onClick={() => setShowCompose(true)}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Edit3 size={15} /> Compose
          </button>

          <nav className="space-y-1 text-xs font-semibold">
            <button
              onClick={() => { setActiveFolder('inbox'); setSelectedMail(null); }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition ${activeFolder === 'inbox' ? 'bg-blue-600 text-white font-bold shadow-xs' : 'text-slate-600 hover:bg-slate-200/60'
                }`}
            >
              <div className="flex items-center gap-2.5">
                <Inbox size={16} />
                <span>Inbox</span>
              </div>
              {unreadCount > 0 && (
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${activeFolder === 'inbox' ? 'bg-white text-blue-700' : 'bg-blue-600 text-white'
                  }`}>
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              onClick={() => { setActiveFolder('sent'); setSelectedMail(null); }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition ${activeFolder === 'sent' ? 'bg-blue-600 text-white font-bold shadow-xs' : 'text-slate-600 hover:bg-slate-200/60'
                }`}
            >
              <div className="flex items-center gap-2.5">
                <Send size={16} />
                <span>Sent Items</span>
              </div>
            </button>

            <button
              onClick={() => { setActiveFolder('starred'); setSelectedMail(null); }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition ${activeFolder === 'starred' ? 'bg-blue-600 text-white font-bold shadow-xs' : 'text-slate-600 hover:bg-slate-200/60'
                }`}
            >
              <div className="flex items-center gap-2.5">
                <Star size={16} />
                <span>Starred</span>
              </div>
            </button>
          </nav>

          <div className="pt-4 border-t border-slate-200/80 space-y-2">
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-2">
              <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs">
                <MessageSquare size={16} className="text-emerald-600" />
                <span>WhatsApp Helpdesk</span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Need instant clarification on drive eligibility or counselling?
              </p>
              <button
                type="button"
                onClick={() => openWhatsApp('919876543210', WhatsAppTemplates.studentQueryToTrainer(user, 'Placement Coordinator'))}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
              >
                <MessageSquare size={13} /> Chat with Placement Cell
              </button>
            </div>
          </div>
        </div>

        {/* Mail List & Reader Column */}
        <div className="md:col-span-3 flex flex-col">

          {selectedMail ? (
            /* MAIL READER VIEW */
            <div className="p-6 space-y-6 flex-1 flex flex-col justify-between">
              <div className="space-y-4">
                <button
                  onClick={() => setSelectedMail(null)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-800 transition cursor-pointer"
                >
                  <ArrowLeft size={16} /> Back to {activeFolder}
                </button>

                <div className="border-b border-slate-100 pb-4 space-y-2">
                  <div className="flex items-start justify-between gap-4">
                    <h2 className="text-lg font-bold text-slate-900">{selectedMail.subject}</h2>
                    <button
                      onClick={(e) => toggleStar(e, selectedMail.id)}
                      className="text-amber-400 cursor-pointer p-1"
                    >
                      <Star size={18} fill={selectedMail.starred ? "currentColor" : "none"} />
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-800">{selectedMail.sender}</span>
                      <span className="text-[11px] font-mono text-slate-400">&lt;{selectedMail.email}&gt;</span>
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold">
                        {selectedMail.avatarRole}
                      </span>
                    </div>
                    <span>{selectedMail.date}</span>
                  </div>
                </div>

                <div className="text-xs text-slate-700 font-medium leading-relaxed whitespace-pre-line bg-slate-50/50 border border-slate-100 p-5 rounded-2xl">
                  {selectedMail.body}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center gap-3">
                <button
                  onClick={() => {
                    setComposeForm({
                      recipient: selectedMail.sender,
                      subject: `Re: ${selectedMail.subject}`,
                      message: `\n\n--- On ${selectedMail.date}, ${selectedMail.sender} wrote:\n${selectedMail.body}`
                    });
                    setShowCompose(true);
                  }}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition cursor-pointer"
                >
                  Reply
                </button>
              </div>
            </div>
          ) : (
            /* MAIL LIST VIEW */
            <div className="flex-1 flex flex-col">

              {/* Search Header */}
              <div className="p-4 border-b border-slate-100 bg-white">
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search by subject, sender or content..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              {/* List */}
              <div className="divide-y divide-slate-100 overflow-y-auto max-h-[480px]">
                {filteredMails.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-xs font-medium">
                    No emails found in this category.
                  </div>
                ) : (
                  filteredMails.map((mail) => (
                    <div
                      key={mail.id}
                      onClick={() => handleSelectMail(mail)}
                      className={`p-4 flex items-start justify-between gap-3 cursor-pointer transition hover:bg-blue-50/40 ${!mail.read ? 'bg-blue-50/20 font-semibold' : ''
                        }`}
                    >
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <button
                          onClick={(e) => toggleStar(e, mail.id)}
                          className={`mt-0.5 transition cursor-pointer ${mail.starred ? 'text-amber-400' : 'text-slate-300 hover:text-slate-400'
                            }`}
                        >
                          <Star size={16} fill={mail.starred ? "currentColor" : "none"} />
                        </button>
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className={`text-xs truncate ${!mail.read ? 'text-slate-900 font-extrabold' : 'text-slate-700'}`}>
                              {mail.sender}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono shrink-0">{mail.date}</span>
                          </div>
                          <p className="text-xs text-slate-800 font-bold truncate">{mail.subject}</p>
                          <p className="text-[11px] text-slate-500 truncate">{mail.preview}</p>
                        </div>
                      </div>
                      <ChevronRight size={16} className="text-slate-300 mt-2 shrink-0" />
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

        </div>
      </div>

      {/* Compose Mail Modal */}
      {showCompose && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-5 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Edit3 size={18} className="text-blue-600" /> Compose New Email
              </h3>
              <button onClick={() => setShowCompose(false)} className="text-slate-400 hover:text-slate-600 text-lg font-bold cursor-pointer">×</button>
            </div>

            <form onSubmit={handleSendCompose} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-700 font-semibold block mb-1">To (Recipient)</label>
                <select
                  value={composeForm.recipient}
                  onChange={(e) => setComposeForm({ ...composeForm, recipient: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                >
                  <option value="Placement Cell">Placement Cell (placements@ivilam.com)</option>
                  <option value="Trainer Ramesh">Dr. Ramesh (Lead Trainer)</option>
                  <option value="System Administrator">System Administrator & KYC Support</option>
                </select>
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">Subject *</label>
                <input
                  type="text"
                  required
                  placeholder="Enter email subject"
                  value={composeForm.subject}
                  onChange={(e) => setComposeForm({ ...composeForm, subject: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">Message Body *</label>
                <textarea
                  required
                  rows={5}
                  placeholder="Write your email message here..."
                  value={composeForm.message}
                  onChange={(e) => setComposeForm({ ...composeForm, message: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="pt-2 flex items-center justify-between">
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-md transition cursor-pointer flex items-center gap-2"
                >
                  <Send size={15} /> Send Email
                </button>
                <button
                  type="button"
                  onClick={() => setShowCompose(false)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
