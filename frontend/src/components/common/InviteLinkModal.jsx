import React, { useState, useEffect } from 'react';
import API from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Copy, RefreshCw, Slash, Check, Link2, Share2, Plus, Sparkles, MessageSquare } from 'lucide-react';
import { openWhatsApp, WhatsAppTemplates } from '../../utils/whatsapp';

export const InviteLinkModal = ({ isOpen, onClose, defaultRole = 'college', parentEntityId = null }) => {
  const { user } = useAuth();
  const [links, setLinks] = useState([]);
  const [targetRole, setTargetRole] = useState(defaultRole);
  const [generatedLink, setGeneratedLink] = useState(null);
  const [copiedToken, setCopiedToken] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchLinks();
    }
  }, [isOpen]);

  const fetchLinks = async () => {
    try {
      const res = await API.get('/registration-links/index.php');
      if (res.data.success) {
        setLinks(res.data.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const generateLink = async () => {
    setLoading(true);
    try {
      const res = await API.post('/registration-links/index.php', {
        action: 'create',
        target_role: targetRole,
        parent_entity_id: parentEntityId
      });
      if (res.data.success) {
        const fullUrl = `${window.location.origin}/register/${targetRole}/${res.data.data.token}`;
        setGeneratedLink(fullUrl);
        fetchLinks();
      } else {
        alert(res.data.message);
      }
    } catch (e) {
      alert("Failed to generate link");
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (url, token) => {
    navigator.clipboard.writeText(url);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2500);
  };

  const disableLink = async (id) => {
    await API.post('/registration-links/index.php', { action: 'disable', token_id: id });
    fetchLinks();
  };

  const regenerateLink = async (id) => {
    await API.post('/registration-links/index.php', { action: 'regenerate', token_id: id });
    fetchLinks();
  };

  if (!isOpen) return null;

  // Filter allowed options based on logged-in user role
  const roleOptions = {
    admin: [
      { value: 'staff', label: 'Staff / Sub-Admin' },
      { value: 'college', label: 'College / Vendor' },
      { value: 'trainer', label: 'Trainer' },
      { value: 'student', label: 'Student' }
    ],
    staff: [
      { value: 'college', label: 'College / Vendor' },
      { value: 'trainer', label: 'Trainer' },
      { value: 'student', label: 'Student' }
    ],
    college: [
      { value: 'trainer', label: 'Trainer' },
      { value: 'student', label: 'Student' }
    ],
    trainer: [
      { value: 'student', label: 'Student' }
    ]
  };

  const availableOptions = roleOptions[user?.role] || roleOptions.admin;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-4 sm:p-6 relative border border-slate-200 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 sm:pb-4 mb-4">
          <div className="flex items-center gap-2 text-blue-600">
            <Link2 size={22} />
            <h2 className="text-base sm:text-lg font-bold text-slate-800">Registration Link Generator</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 font-bold cursor-pointer">✕</button>
        </div>

        {/* Action Bar */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-6">
          <label className="text-xs font-semibold text-slate-700 block mb-2">Select Target Role to Invite:</label>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="bg-white border border-slate-300 text-xs rounded-lg px-3 py-2 text-slate-800 font-medium focus:ring-2 focus:ring-blue-500 outline-none"
            >
              {availableOptions.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>

            <button
              onClick={generateLink}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-2 shadow-xs transition"
            >
              <Sparkles size={14} /> {loading ? 'Generating...' : 'Generate Invite Link'}
            </button>
          </div>

          {generatedLink && (
            <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
              <input
                type="text"
                readOnly
                value={generatedLink}
                className="bg-transparent text-xs font-mono text-blue-900 w-full outline-none"
              />
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => copyToClipboard(generatedLink, 'new')}
                  className="bg-blue-600 text-white text-xs px-3 py-1.5 rounded flex items-center gap-1 font-medium hover:bg-blue-700 cursor-pointer"
                >
                  {copiedToken === 'new' ? <Check size={14} /> : <Copy size={14} />} Copy
                </button>
                <button
                  onClick={() => openWhatsApp('', WhatsAppTemplates.inviteRegistration(targetRole, generatedLink))}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs px-3 py-1.5 rounded flex items-center gap-1 font-medium cursor-pointer"
                  title="Share on WhatsApp"
                >
                  <MessageSquare size={14} /> WhatsApp
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Existing Tokens Table */}
        <h3 className="font-bold text-sm text-slate-800 mb-3">Issued Invitation Links</h3>
        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="p-3">Target Role</th>
                <th className="p-3">Invite Token</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {links.length === 0 ? (
                <tr><td colSpan="4" className="p-4 text-center text-slate-400">No links generated yet.</td></tr>
              ) : (
                links.map((link) => {
                  const url = `${window.location.origin}/register/${link.target_role}/${link.token}`;
                  return (
                    <tr key={link.id} className="hover:bg-slate-50">
                      <td className="p-3 font-semibold uppercase text-slate-700">{link.target_role}</td>
                      <td className="p-3 font-mono text-slate-500 text-[11px]">...{link.token.slice(-10)}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          link.status === 'active' ? 'bg-emerald-100 text-emerald-800' :
                          link.status === 'used' ? 'bg-blue-100 text-blue-800' : 'bg-rose-100 text-rose-800'
                        }`}>
                          {link.status}
                        </span>
                      </td>
                      <td className="p-3 text-right space-x-1">
                        <button
                          onClick={() => copyToClipboard(url, link.token)}
                          title="Copy Link"
                          className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded cursor-pointer"
                        >
                          {copiedToken === link.token ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                        </button>
                        <button
                          onClick={() => openWhatsApp('', WhatsAppTemplates.inviteRegistration(link.target_role, url))}
                          title="Share on WhatsApp"
                          className="p-1.5 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded cursor-pointer"
                        >
                          <MessageSquare size={14} />
                        </button>
                        <button
                          onClick={() => regenerateLink(link.id)}
                          title="Regenerate"
                          className="p-1.5 text-slate-600 hover:text-amber-600 hover:bg-amber-50 rounded"
                        >
                          <RefreshCw size={14} />
                        </button>
                        {link.status === 'active' && (
                          <button
                            onClick={() => disableLink(link.id)}
                            title="Disable"
                            className="p-1.5 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded"
                          >
                            <Slash size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
