import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  PaperPlaneTilt,
  EnvelopeSimple,
  CheckCircle,
  WarningCircle,
  ArrowsClockwise,
  Eye,
  Trash,
  UsersThree,
  Sparkle,
  LockSimple
} from '@phosphor-icons/react';
import { API_URL } from '../../config';

const DEFAULT_SENDER_EMAIL = 'fajimi.adebayo@sourcelinelimited.com';
const DEFAULT_SENDER_NAME = 'Fajimi Adebayo — Sourceline Limited';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const EMAIL_TEMPLATES = [
  {
    id: 'blank',
    label: 'Blank',
    subject: '',
    message: ''
  },
  {
    id: 'quote_followup',
    label: 'Quotation Follow-Up',
    subject: 'Follow-Up on Your Survey Quotation — Sourceline Limited',
    message:
      'Thank you for reaching out to Sourceline Limited regarding your land surveying requirements.\n\nPlease find our follow-up regarding the project scope, timeline, and statutory deliverables. Kindly let us know if you would like us to schedule a site inspection or clarify any item on the quotation.\n\nWe look forward to working with you.'
  },
  {
    id: 'site_inspection',
    label: 'Site Inspection Confirmation',
    subject: 'Site Inspection Schedule Confirmation — Sourceline Limited',
    message:
      'This is to confirm our scheduled field survey inspection with your representative.\n\nOur SURCON-registered survey team will arrive with GNSS/Total Station equipment as agreed. Please ensure site access and boundary beacons or landmarks are accessible on arrival.\n\nFeel free to reply directly to this email or call +234 803 461 8227 for any last-minute updates.'
  },
  {
    id: 'plan_ready',
    label: 'Survey Plan Ready',
    subject: 'Your Survey Deliverables Are Ready — Sourceline Limited',
    message:
      'We are pleased to inform you that your survey computation, CAD drawing, and signed plan deliverables are now ready.\n\nKindly reply with your preferred collection or dispatch arrangement so our office in Sangotedo, Lagos can coordinate handover promptly.'
  }
];

function parseEmails(raw) {
  if (!raw || typeof raw !== 'string') return [];
  const seen = new Set();
  const list = [];
  for (const part of raw.split(/[,;\r\n]+/)) {
    const cleaned = part.trim().toLowerCase();
    if (!cleaned || seen.has(cleaned)) continue;
    seen.add(cleaned);
    list.push(cleaned);
  }
  return list;
}

const EmailCenter = () => {
  const [searchParams] = useSearchParams();

  const [config, setConfig] = useState({
    senderEmail: DEFAULT_SENDER_EMAIL,
    senderName: DEFAULT_SENDER_NAME,
    provider: 'Resend',
    configured: true
  });
  const [history, setHistory] = useState([]);
  const [leads, setLeads] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [toInput, setToInput] = useState(() => searchParams.get('to') || '');
  const [ccInput, setCcInput] = useState('');
  const [bccInput, setBccInput] = useState('');
  const [showCcBcc, setShowCcBcc] = useState(false);
  const [recipientName, setRecipientName] = useState(() => searchParams.get('name') || '');
  const [subject, setSubject] = useState(() => searchParams.get('subject') || '');
  const [message, setMessage] = useState('');
  const [branded, setBranded] = useState(true);
  const [showPreview, setShowPreview] = useState(false);
  const [activeTemplate, setActiveTemplate] = useState('blank');

  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const parsedTo = useMemo(() => parseEmails(toInput), [toInput]);
  const parsedCc = useMemo(() => parseEmails(ccInput), [ccInput]);
  const parsedBcc = useMemo(() => parseEmails(bccInput), [bccInput]);

  const fetchEmailData = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    const headers = { Authorization: `Bearer ${token}` };

    setLoadingHistory(true);
    try {
      const [cfgRes, histRes, contactsRes, subsRes] = await Promise.all([
        fetch(`${API_URL}/email/config`, { headers }).catch(() => null),
        fetch(`${API_URL}/email/history`, { headers }).catch(() => null),
        fetch(`${API_URL}/contact`, { headers }).catch(() => null),
        fetch(`${API_URL}/newsletter`, { headers }).catch(() => null)
      ]);

      if (cfgRes && cfgRes.ok) {
        const cfg = await cfgRes.json();
        setConfig((prev) => ({
          ...prev,
          ...cfg,
          senderEmail: cfg.senderEmail || DEFAULT_SENDER_EMAIL,
          senderName: cfg.senderName || DEFAULT_SENDER_NAME
        }));
      }

      if (histRes && histRes.ok) {
        const histData = await histRes.json();
        setHistory(Array.isArray(histData) ? histData : []);
      }

      if (contactsRes && contactsRes.ok) {
        const contactsData = await contactsRes.json();
        if (Array.isArray(contactsData)) {
          const uniqueLeads = [];
          const seen = new Set();
          contactsData.forEach((c) => {
            const email = (c.email || '').trim().toLowerCase();
            if (email && EMAIL_REGEX.test(email) && !seen.has(email)) {
              seen.add(email);
              uniqueLeads.push({ name: c.name || email, email });
            }
          });
          setLeads(uniqueLeads);
        }
      }

      if (subsRes && subsRes.ok) {
        const subsData = await subsRes.json();
        if (Array.isArray(subsData)) {
          const activeSubs = subsData
            .filter((s) => s.email && s.is_active !== false && EMAIL_REGEX.test(s.email.trim()))
            .map((s) => s.email.trim().toLowerCase());
          setSubscribers([...new Set(activeSubs)]);
        }
      }
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchEmailData();
  }, []);

  const appendRecipient = (currentValue, emailToAdd) => {
    const existing = parseEmails(currentValue);
    if (existing.includes(emailToAdd.toLowerCase())) return currentValue;
    return [...existing, emailToAdd.toLowerCase()].join(', ');
  };

  const handleSelectLead = (e) => {
    const value = e.target.value;
    if (!value) return;
    const picked = leads.find((l) => l.email === value);
    setToInput((prev) => appendRecipient(prev, value));
    if (picked && !recipientName && parsedTo.length === 0) {
      setRecipientName(picked.name);
    }
    e.target.value = '';
  };

  const handleAddAllSubscribersBcc = () => {
    if (subscribers.length === 0) return;
    setShowCcBcc(true);
    setBccInput((prev) => {
      const merged = new Set([...parseEmails(prev), ...subscribers]);
      return [...merged].join(', ');
    });
    setSuccessMsg(`Added ${subscribers.length} active subscriber(s) to BCC.`);
  };

  const handleApplyTemplate = (tpl) => {
    setActiveTemplate(tpl.id);
    setSubject(tpl.subject);
    setMessage(tpl.message);
  };

  const handleClearForm = () => {
    setToInput('');
    setCcInput('');
    setBccInput('');
    setRecipientName('');
    setSubject('');
    setMessage('');
    setActiveTemplate('blank');
    setErrorMsg('');
    setSuccessMsg('');
  };

  const handleSend = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (parsedTo.length === 0) {
      setErrorMsg('Please enter at least one recipient email address in "To".');
      return;
    }

    const allRecipients = [...parsedTo, ...parsedCc, ...parsedBcc];
    const invalid = allRecipients.filter((em) => !EMAIL_REGEX.test(em));
    if (invalid.length > 0) {
      setErrorMsg(`Invalid email address(es): ${invalid.join(', ')}`);
      return;
    }

    if (new Set(allRecipients).size > 50) {
      setErrorMsg('A maximum of 50 unique recipients is allowed per email.');
      return;
    }

    if (!subject.trim()) {
      setErrorMsg('Please enter an email subject.');
      return;
    }

    if (!message.trim()) {
      setErrorMsg('Please enter an email message.');
      return;
    }

    setSending(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/email/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          to: parsedTo,
          cc: parsedCc,
          bcc: parsedBcc,
          recipientName: recipientName.trim(),
          subject: subject.trim(),
          message: message.trim(),
          branded
        })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.message || `Failed to send email (HTTP ${res.status}).`);
        return;
      }

      if (data.data) {
        setHistory((prev) => [data.data, ...prev].slice(0, 50));
      }
      setSuccessMsg(
        `Email "${subject.trim()}" sent from ${config.senderEmail} to ${parsedTo.join(', ')}.`
      );
      setSubject('');
      setMessage('');
      setActiveTemplate('blank');
    } catch {
      setErrorMsg('Network error while contacting the email server. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2.5">
            <PaperPlaneTilt className="text-primary h-7 w-7" weight="fill" />
            Admin Email Center
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Compose and send official Sourceline Limited emails directly from{' '}
            <span className="font-mono font-semibold text-gray-800">{config.senderEmail}</span>.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchEmailData}
          className="inline-flex items-center gap-2 px-3.5 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition self-start sm:self-auto cursor-pointer"
        >
          <ArrowsClockwise className={`h-4 w-4 ${loadingHistory ? 'animate-spin' : ''}`} />
          Refresh Status
        </button>
      </div>

      {/* Sender & Provider Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <LockSimple className="h-5 w-5" weight="bold" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
              Locked Sender Address
            </span>
            <p className="text-sm font-bold text-gray-900 font-mono truncate">{config.senderEmail}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center gap-4">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
              config.configured ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
            }`}
          >
            {config.configured ? (
              <CheckCircle className="h-6 w-6" weight="fill" />
            ) : (
              <WarningCircle className="h-6 w-6" weight="fill" />
            )}
          </div>
          <div>
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
              Delivery Provider ({config.provider})
            </span>
            <p
              className={`text-sm font-bold mt-0.5 ${
                config.configured ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {config.configured ? 'Configured & Ready' : 'API Key Not Configured'}
            </p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <EnvelopeSimple className="h-6 w-6" weight="bold" />
          </div>
          <div>
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
              Sent This Session
            </span>
            <p className="text-2xl font-bold text-gray-900">{history.length}</p>
          </div>
        </div>
      </div>

      {/* Feedback Alerts */}
      {errorMsg && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 text-sm flex items-start gap-3"
        >
          <WarningCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" weight="fill" />
          <div className="flex-1">{errorMsg}</div>
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          aria-live="polite"
          className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-start gap-3"
        >
          <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" weight="fill" />
          <div className="flex-1">{successMsg}</div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Compose Email Form */}
        <form
          onSubmit={handleSend}
          noValidate
          className="lg:col-span-7 bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden"
        >
          <div className="p-5 border-b border-gray-100 bg-gray-50/70 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-gray-900">Compose Email</h2>
              <p className="text-xs text-gray-500">Replies go directly to {config.senderEmail}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPreview((p) => !p)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                  showPreview
                    ? 'bg-gray-900 text-white border-gray-900'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                {showPreview ? 'Hide Preview' : 'Preview'}
              </button>
              <button
                type="button"
                onClick={handleClearForm}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-gray-500 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                title="Clear form"
              >
                <Trash className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-4">
            {/* Quick Templates */}
            <div>
              <span className="text-xs font-semibold text-gray-600 flex items-center gap-1.5 mb-2">
                <Sparkle className="h-3.5 w-3.5 text-primary" weight="fill" />
                Quick Templates:
              </span>
              <div className="flex flex-wrap gap-2">
                {EMAIL_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleApplyTemplate(tpl)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                      activeTemplate === tpl.id
                        ? 'bg-primary text-white border-primary'
                        : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Pick Recipients from Leads & Subscribers */}
            {(leads.length > 0 || subscribers.length > 0) && (
              <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 flex flex-wrap items-center gap-2 text-xs">
                <UsersThree className="h-4 w-4 text-gray-500 shrink-0" />
                {leads.length > 0 && (
                  <select
                    aria-label="Add recipient from inquiry leads"
                    defaultValue=""
                    onChange={handleSelectLead}
                    className="border border-gray-300 rounded-lg px-2.5 py-1.5 bg-white text-gray-700 font-medium text-xs"
                  >
                    <option value="">+ Add from Inquiry Leads ({leads.length})</option>
                    {leads.map((lead) => (
                      <option key={lead.email} value={lead.email}>
                        {lead.name} ({lead.email})
                      </option>
                    ))}
                  </select>
                )}
                {subscribers.length > 0 && (
                  <button
                    type="button"
                    onClick={handleAddAllSubscribersBcc}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-gray-300 text-gray-700 hover:bg-gray-100 font-semibold transition cursor-pointer"
                  >
                    + BCC All Subscribers ({subscribers.length})
                  </button>
                )}
              </div>
            )}

            {/* Locked Sender Display */}
            <div>
              <label htmlFor="email-from" className="block text-xs font-semibold text-gray-700 mb-1">
                From (Sender)
              </label>
              <input
                id="email-from"
                type="text"
                readOnly
                value={`${config.senderName} <${config.senderEmail}>`}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-100 text-gray-700 font-mono text-xs cursor-not-allowed"
              />
            </div>

            {/* To & Optional CC/BCC */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="email-to" className="block text-xs font-semibold text-gray-700">
                  To (comma-separated)
                </label>
                <div className="flex items-center gap-3 text-xs">
                  {parsedTo.length > 0 && (
                    <span className="text-gray-500 font-mono">{parsedTo.length} recipient(s)</span>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowCcBcc((v) => !v)}
                    className="text-primary font-semibold hover:underline cursor-pointer"
                  >
                    {showCcBcc ? 'Hide CC/BCC' : '+ CC / BCC'}
                  </button>
                </div>
              </div>
              <input
                id="email-to"
                type="text"
                value={toInput}
                onChange={(e) => setToInput(e.target.value)}
                placeholder="client@example.com, partner@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            {showCcBcc && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="email-cc" className="block text-xs font-semibold text-gray-700 mb-1">
                    CC (Optional)
                  </label>
                  <input
                    id="email-cc"
                    type="text"
                    value={ccInput}
                    onChange={(e) => setCcInput(e.target.value)}
                    placeholder="cc@example.com"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
                <div>
                  <label htmlFor="email-bcc" className="block text-xs font-semibold text-gray-700 mb-1">
                    BCC (Optional)
                  </label>
                  <input
                    id="email-bcc"
                    type="text"
                    value={bccInput}
                    onChange={(e) => setBccInput(e.target.value)}
                    placeholder="bcc@example.com"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>
            )}

            {/* Recipient Greeting Name & Subject */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="email-recipient-name" className="block text-xs font-semibold text-gray-700 mb-1">
                  Recipient Name (Optional)
                </label>
                <input
                  id="email-recipient-name"
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="e.g. Mr. Adewale"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-300 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="email-subject" className="block text-xs font-semibold text-gray-700 mb-1">
                  Subject
                </label>
                <input
                  id="email-subject"
                  type="text"
                  maxLength={200}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Enter email subject..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
            </div>

            {/* Message Body */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="email-message" className="block text-xs font-semibold text-gray-700">
                  Message
                </label>
                <span className="text-[11px] text-gray-400 font-mono">
                  {message.length.toLocaleString()} / 20,000
                </span>
              </div>
              <textarea
                id="email-message"
                rows={8}
                maxLength={20000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your official message here..."
                className="w-full p-3.5 rounded-xl border border-gray-300 text-sm text-gray-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            {/* Branded Signature Toggle */}
            <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={branded}
                onChange={(e) => setBranded(e.target.checked)}
                className="rounded border-gray-300 text-primary focus:ring-primary"
              />
              Include Sourceline Limited branded header &amp; official CEO signature
            </label>

            {/* Live Preview Panel */}
            {showPreview && (
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                  Email Preview
                </div>
                <div className="bg-white rounded-lg border border-gray-200 overflow-hidden text-sm">
                  {branded && (
                    <div className="bg-[#000440] px-4 py-3">
                      <div className="text-white font-bold text-base">Sourceline Limited</div>
                      <div className="text-[#FF6806] text-xs font-semibold">
                        {subject.trim() || '(No Subject)'}
                      </div>
                    </div>
                  )}
                  <div className="p-4 text-gray-800 space-y-3 whitespace-pre-line">
                    {recipientName.trim() && (
                      <p>
                        Dear <strong>{recipientName.trim()}</strong>,
                      </p>
                    )}
                    <p>{message.trim() || '(Message body preview)'}</p>
                    {branded && (
                      <div className="pt-3 border-t border-gray-200 text-xs text-gray-600">
                        <div className="font-bold text-[#000440]">Fajimi Adebayo Suraj</div>
                        <div>CEO &amp; Principal Surveyor, Sourceline Limited</div>
                        <div>{config.senderEmail} | +234 803 461 8227</div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={sending}
              className="w-full py-3 px-5 rounded-xl bg-primary hover:bg-primary-dark text-white font-bold text-sm shadow-sm transition flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              <PaperPlaneTilt className="h-4 w-4" weight="bold" />
              {sending ? 'Sending Email...' : `Send Email as ${config.senderEmail}`}
            </button>
          </div>
        </form>

        {/* Sent Email History Column */}
        <div className="lg:col-span-5 bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden flex flex-col">
          <div className="p-5 border-b border-gray-100 bg-gray-50/70 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-gray-900">Recent Sent Emails</h2>
              <p className="text-xs text-gray-500">Current server session log</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-gray-100 text-gray-700">
              {history.length}
            </span>
          </div>

          <div className="p-5 flex-1 overflow-y-auto max-h-[680px]">
            {history.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <EnvelopeSimple className="h-10 w-10 mx-auto mb-2 opacity-40" />
                <p className="text-sm font-medium text-gray-600">No emails sent in this session yet</p>
                <p className="text-xs text-gray-400 mt-1">
                  Sent messages from {config.senderEmail} will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {history.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl border border-gray-200 bg-gray-50/60 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-gray-900 leading-snug">{item.subject}</h3>
                      <span className="shrink-0 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                        {item.status || 'sent'}
                      </span>
                    </div>
                    <div className="text-xs text-gray-600 break-all">
                      <span className="font-semibold">To:</span> {(item.to || []).join(', ')}
                    </div>
                    {item.cc && item.cc.length > 0 && (
                      <div className="text-xs text-gray-500 break-all">
                        <span className="font-semibold">CC:</span> {item.cc.join(', ')}
                      </div>
                    )}
                    {item.bcc && item.bcc.length > 0 && (
                      <div className="text-xs text-gray-500">
                        <span className="font-semibold">BCC:</span> {item.bcc.length} recipient(s)
                      </div>
                    )}
                    <div className="flex items-center justify-between text-[11px] text-gray-400 pt-1">
                      <span>{new Date(item.sentAt).toLocaleString()}</span>
                      <span className="font-mono truncate max-w-[140px]" title={item.id}>
                        ID: {item.id}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmailCenter;
