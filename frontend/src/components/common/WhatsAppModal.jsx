import React, { useState, useEffect } from 'react';
import { MessageSquare, Send, X, Copy, Check, Sparkles, Smartphone, User, ShieldCheck } from 'lucide-react';
import { openWhatsApp, WhatsAppTemplates, cleanPhoneNumber } from '../../utils/whatsapp';

export const WhatsAppModal = ({
  isOpen,
  onClose,
  recipient = {},
  defaultTemplate = 'kycReminder'
}) => {
  const [selectedTemplate, setSelectedTemplate] = useState(defaultTemplate);
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (recipient) {
      setPhone(recipient.mobile || recipient.phone || recipient.alt_mobile || '');
      loadTemplate(selectedTemplate);
    }
  }, [recipient, selectedTemplate]);

  const loadTemplate = (templateKey) => {
    setSelectedTemplate(templateKey);
    let msg = '';
    switch (templateKey) {
      case 'kycReminder':
        msg = WhatsAppTemplates.kycReminder(recipient);
        break;
      case 'placementDriveAlert':
        msg = WhatsAppTemplates.placementDriveAlert(recipient, {
          company_name: 'TCS Digital / Infosys Campus',
          job_role: 'Associate Software Engineer',
          salary_ctc: '₹4,50,000 - ₹7,00,000 PA',
          job_location: 'Chennai / Bangalore / Hybrid'
        });
        break;
      case 'trainingBatchUpdate':
        msg = WhatsAppTemplates.trainingBatchUpdate(recipient);
        break;
      case 'portalCredentials':
        msg = WhatsAppTemplates.portalCredentials(recipient);
        break;
      case 'custom':
        msg = `Hello ${recipient.full_name || 'Student'},\n\n`;
        break;
      default:
        msg = WhatsAppTemplates.kycReminder(recipient);
    }
    setMessage(msg);
  };

  if (!isOpen) return null;

  const handleSend = () => {
    if (!phone) {
      alert('Please enter or verify recipient phone number.');
      return;
    }
    openWhatsApp(phone, message);
    onClose();
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(message);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const cleanNum = cleanPhoneNumber(phone);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-xl w-full p-5 sm:p-6 relative border border-slate-200 animate-in fade-in zoom-in duration-150">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-md shadow-emerald-500/25">
              <MessageSquare size={18} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Send WhatsApp Message</h3>
              <p className="text-[11px] text-slate-500">Official candidate & student messaging</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Recipient Details Pill */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 mb-4 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs">
              {(recipient.full_name || 'S')[0]}
            </div>
            <div>
              <span className="font-bold text-slate-900 block">{recipient.full_name || 'Selected Student'}</span>
              <span className="text-[10px] text-slate-500">{recipient.student_id || recipient.unique_id || 'Student Candidate'}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-white px-2.5 py-1.5 rounded-xl border border-slate-200">
            <Smartphone size={13} className="text-slate-400" />
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Mobile Number"
              className="text-xs font-mono font-bold text-slate-800 outline-none w-28"
            />
          </div>
        </div>

        {/* Template Selector */}
        <div className="space-y-1.5 mb-3">
          <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
            Select Message Template:
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px]">
            {[
              { id: 'kycReminder', label: 'KYC Alert' },
              { id: 'placementDriveAlert', label: 'Job Drive' },
              { id: 'trainingBatchUpdate', label: 'Batch Notice' },
              { id: 'portalCredentials', label: 'Credentials' }
            ].map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => loadTemplate(t.id)}
                className={`py-1.5 px-2 rounded-xl font-bold transition text-center cursor-pointer border ${
                  selectedTemplate === t.id
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-xs'
                    : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-600'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Message Editor */}
        <div className="space-y-1 mb-4">
          <div className="flex justify-between items-center text-[11px]">
            <span className="font-bold text-slate-700">Message Content:</span>
            <button
              type="button"
              onClick={handleCopy}
              className="text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1 cursor-pointer"
            >
              {copied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
              {copied ? 'Copied' : 'Copy Text'}
            </button>
          </div>
          <textarea
            rows={7}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 font-sans outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500 transition leading-relaxed resize-none"
            placeholder="Type your message here..."
          />
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="text-[11px] text-slate-500 flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Target: +{cleanNum || '91...'}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSend}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-md shadow-emerald-500/25 transition flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <Send size={14} /> Open in WhatsApp
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
