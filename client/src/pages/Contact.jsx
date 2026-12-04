import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Envelope as Mail,
  Phone,
  MapPin,
  Plus,
  InstagramLogo as Instagram,
  ArrowRight,
  CheckCircle,
  PaperPlaneRight as Send,
  Copy,
  Check,
  WhatsappLogo,
} from '@phosphor-icons/react';
import SEO from '../components/SEO';
import useScrollReveal from '../hooks/useScrollReveal';
import { API_URL } from '../config';
import { contactFaqs } from '../data';
import {
  SERVICE_OPTIONS,
  LOCATION_OPTIONS,
  LAND_SIZE_OPTIONS,
  URGENCY_OPTIONS,
  buildWhatsAppBriefUrl,
} from '../data/enquiryOptions';

const Contact = () => {
  const [searchParams] = useSearchParams();
  const initialServiceParam = searchParams.get('service') || '';
  const initialLocationParam = searchParams.get('location') || '';
  const initialSizeParam = searchParams.get('size') || '';
  const initialUrgencyParam = searchParams.get('urgency') || '';

  const matchedService =
    SERVICE_OPTIONS.find((s) => s.id.toLowerCase() === initialServiceParam.toLowerCase())?.id ||
    initialServiceParam;

  const isPresetLocation = LOCATION_OPTIONS.includes(initialLocationParam);

  const [selectedService, setSelectedService] = useState(matchedService);
  const [selectedLocation, setSelectedLocation] = useState(
    initialLocationParam ? (isPresetLocation ? initialLocationParam : 'Other Location') : ''
  );
  const [customLocation, setCustomLocation] = useState(
    initialLocationParam && !isPresetLocation ? initialLocationParam : ''
  );
  const [selectedSize, setSelectedSize] = useState(initialSizeParam);
  const [selectedUrgency, setSelectedUrgency] = useState(initialUrgencyParam);
  const [showNotes, setShowNotes] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    message: '',
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);
  const [submittedReq, setSubmittedReq] = useState(null);
  const [openFaq, setOpenFaq] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  useScrollReveal();

  const resolvedLocation =
    selectedLocation === 'Other Location' ? customLocation.trim() : selectedLocation;

  const hasAnySelection = Boolean(
    selectedService || resolvedLocation || selectedSize || selectedUrgency
  );

  const liveWhatsAppUrl = buildWhatsAppBriefUrl({
    serviceType: selectedService,
    location: resolvedLocation,
    landSize: selectedSize,
    urgency: selectedUrgency,
    name: formData.name.trim(),
    phone: formData.phone.trim(),
    email: formData.email.trim(),
    message: formData.message.trim(),
  });

  const handleCopy = (text, id) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const toggleFaq = (index) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.id]: e.target.value });
  };

  const generateReqId = () => {
    const year = new Date().getFullYear();
    const randomChars = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `REQ-${year}-${randomChars}`;
  };

  const resetForm = () => {
    setSelectedService('');
    setSelectedLocation('');
    setCustomLocation('');
    setSelectedSize('');
    setSelectedUrgency('');
    setShowNotes(false);
    setFormData({ name: '', phone: '', email: '', message: '' });
    setSuccess(false);
    setError(null);
    setSubmittedReq(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!selectedService) {
      setError('Please tap a survey service option above.');
      return;
    }

    const trimmedName = formData.name.trim();
    const trimmedPhone = formData.phone.trim();
    const trimmedEmail = formData.email.trim();

    if (!trimmedName) {
      setError('Please enter your name so we know who to address.');
      return;
    }

    if (!trimmedPhone && !trimmedEmail) {
      setError('Please enter a phone/WhatsApp number or an email address.');
      return;
    }

    setLoading(true);
    setSuccess(false);

    const reqId = generateReqId();
    const website = e.target.elements?.website?.value || '';

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 6000) : null;

    try {
      const res = await fetch(`${API_URL}/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller?.signal,
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          phone: trimmedPhone,
          serviceType: selectedService,
          location: resolvedLocation,
          landSize: selectedSize,
          urgency: selectedUrgency,
          website,
          message: formData.message.trim()
            ? `[Request ID: ${reqId}]\n${formData.message.trim()}`
            : `[Request ID: ${reqId}] Quick option brief submitted.`,
        }),
      });
      if (!res.ok && res.status === 400) {
        const errBody = await res.json().catch(() => null);
        const msg = errBody?.errors?.[0]?.msg;
        if (msg) {
          setError(msg);
          setLoading(false);
          return;
        }
      }
    } catch (apiErr) {
      console.warn('[Contact] Backend submission note:', apiErr.message);
    } finally {
      if (timer) clearTimeout(timer);
    }

    if (website) {
      setSubmittedReq({ id: reqId, url: '', summary: [] });
      setSuccess(true);
      setLoading(false);
      return;
    }

    const whatsappUrl = buildWhatsAppBriefUrl({
      reqId,
      serviceType: selectedService,
      location: resolvedLocation,
      landSize: selectedSize,
      urgency: selectedUrgency,
      name: trimmedName,
      phone: trimmedPhone,
      email: trimmedEmail,
      message: formData.message.trim(),
    });

    try {
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    } catch {
      // Fallback link is shown in the success card
    }

    setSubmittedReq({
      id: reqId,
      url: whatsappUrl,
      summary: [selectedService, resolvedLocation, selectedSize, selectedUrgency].filter(Boolean),
    });
    setSuccess(true);
    setFormData({ name: '', phone: '', email: '', message: '' });
    setSelectedService('');
    setSelectedLocation('');
    setCustomLocation('');
    setSelectedSize('');
    setSelectedUrgency('');
    setShowNotes(false);
    setLoading(false);
  };

  return (
    <div className="font-sans">
      <SEO />

      {/* ─── PAGE HERO ───────────────────────────────────────── */}
      <section className="relative py-20 md:py-32 overflow-hidden bg-secondary">
        <div className="absolute inset-0">
          <img
            src="/images/dji_fly_20260128_125210_0_1769601130705_photo_low_quality.jpg.jpeg"
            alt="Contact Hero"
            className="w-full h-full object-cover opacity-15 animate-ken-burns"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-br from-secondary via-secondary/95 to-secondary-light" />
        <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-primary/10 rounded-full blur-[100px] translate-x-1/3 -translate-y-1/3 pointer-events-none" />
        <div className="absolute inset-0 opacity-[0.02]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '32px 32px' }} />

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <div className="inline-flex items-center gap-2.5 bg-white/10 backdrop-blur-sm border border-white/20 rounded-full px-5 py-2 mb-6 animate-fade-in">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-white/90 text-xs font-mono tracking-wider uppercase">Direct Survey Consultation</span>
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-display font-bold text-white tracking-tight mb-5 leading-[1.1] animate-fade-in-up">
            Consult on Your Parcel.<br />
            <span className="text-primary">Protect Your Land Assets.</span>
          </h1>
          <p className="text-lg md:text-xl text-white/70 max-w-2xl mx-auto leading-relaxed animate-fade-in-up animation-delay-200">
            Tap your survey needs below and send your brief in seconds. Our licensed survey team in Sangotedo, Lagos will respond promptly.
          </p>
        </div>
      </section>

      {/* ─── FORM + INFO SPLIT ───────────────────────────────── */}
      <div className="flex flex-col lg:flex-row">
        {/* Left: Frictionless Click-to-Select Form (Dark Background) */}
        <div className="lg:w-1/2 bg-secondary px-6 py-12 md:py-20 lg:px-16 xl:px-20 lg:py-24 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl translate-x-1/3 translate-y-1/3 pointer-events-none" />
          <div className="absolute inset-0 opacity-[0.015]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '32px 32px' }} />

          <div className="relative z-10 max-w-xl mx-auto lg:mx-0">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-primary/70 mb-3 block flex items-center gap-3">
              <span className="inline-block w-6 h-px bg-gradient-to-r from-primary to-accent" />
              30-Second Brief Builder
            </span>
            <h2 className="text-3xl font-display font-bold text-white mb-2">Tap Your Survey Options</h2>
            <p className="text-white/55 text-xs mb-8">
              Click the options that match your project, then send directly via our portal or 1-tap WhatsApp.
            </p>

            {success ? (
              <div className="p-6 md:p-8 bg-emerald-500/10 border border-emerald-500/30 rounded-3xl text-emerald-300 font-medium text-sm animate-fade-in space-y-5">
                <div className="flex items-center gap-2.5 font-bold text-emerald-400 text-lg">
                  <CheckCircle className="h-6 w-6 shrink-0" weight="fill" />
                  Survey Brief Submitted!
                </div>
                <p className="text-white/80 text-sm leading-relaxed">
                  Reference:{' '}
                  <span className="font-mono font-bold text-primary bg-white/10 px-2.5 py-1 rounded-lg">
                    {submittedReq?.id || 'SUBMITTED'}
                  </span>
                  . Our registered survey team has received your options.
                </p>

                {submittedReq?.summary?.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {submittedReq.summary.map((item) => (
                      <span
                        key={item}
                        className="px-3 py-1 rounded-full bg-white/10 text-white/90 text-xs font-medium"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  {submittedReq?.url && (
                    <a
                      href={submittedReq.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider px-5 py-3.5 rounded-xl transition-all shadow-lg shadow-emerald-900/30 hover:-translate-y-0.5"
                    >
                      <WhatsappLogo className="h-4 w-4" weight="fill" /> Open Brief in WhatsApp
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={resetForm}
                    className="inline-flex items-center justify-center gap-2 border border-white/20 hover:bg-white/10 text-white/80 font-bold text-xs uppercase tracking-wider px-5 py-3.5 rounded-xl transition-all"
                  >
                    Send Another Request
                  </button>
                </div>
              </div>
            ) : (
              <form className="space-y-7" onSubmit={handleSubmit} noValidate>
                <input
                  type="text"
                  name="website"
                  defaultValue=""
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="hidden"
                />

                {/* Step 1: Service Click Cards */}
                <div>
                  <label className="block text-xs font-bold text-white/60 mb-3 uppercase tracking-wider">
                    1. What do you need? <span className="text-primary">*</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {SERVICE_OPTIONS.map((opt) => {
                      const active = selectedService === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setSelectedService(active ? '' : opt.id)}
                          className={`text-left p-3.5 rounded-2xl border transition-all duration-200 flex items-start justify-between gap-2 ${
                            active
                              ? 'bg-primary/15 border-primary text-white shadow-primary-glow/30'
                              : 'bg-white/[0.04] border-white/10 text-white/80 hover:bg-white/[0.08] hover:border-white/20'
                          }`}
                        >
                          <div>
                            <div className="text-sm font-bold leading-snug">{opt.label}</div>
                            <div className="text-[11px] text-white/50 mt-0.5 leading-snug">{opt.hint}</div>
                          </div>
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                              active ? 'bg-primary text-white' : 'border border-white/20'
                            }`}
                          >
                            {active && <Check className="h-3 w-3" weight="bold" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Step 2: Location Click Chips */}
                <div>
                  <label className="block text-xs font-bold text-white/60 mb-3 uppercase tracking-wider">
                    2. Where is the parcel?
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {LOCATION_OPTIONS.map((loc) => {
                      const active = selectedLocation === loc;
                      return (
                        <button
                          key={loc}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setSelectedLocation(active ? '' : loc)}
                          className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition-all duration-200 ${
                            active
                              ? 'bg-primary text-white border-primary shadow-primary-glow/40'
                              : 'bg-white/[0.04] text-white/75 border-white/10 hover:bg-white/[0.09] hover:text-white'
                          }`}
                        >
                          {loc}
                        </button>
                      );
                    })}
                  </div>
                  {selectedLocation === 'Other Location' && (
                    <input
                      type="text"
                      id="customLocation"
                      value={customLocation}
                      onChange={(e) => setCustomLocation(e.target.value)}
                      placeholder="Enter city, estate, or LGA..."
                      className="input-float mt-3"
                      autoFocus
                    />
                  )}
                </div>

                {/* Step 3: Land Size & Timeline Chips */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-white/60 mb-2.5 uppercase tracking-wider">
                      3. Approximate Size
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {LAND_SIZE_OPTIONS.map((size) => {
                        const active = selectedSize === size;
                        return (
                          <button
                            key={size}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setSelectedSize(active ? '' : size)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all duration-200 ${
                              active
                                ? 'bg-primary text-white border-primary'
                                : 'bg-white/[0.04] text-white/70 border-white/10 hover:bg-white/[0.09] hover:text-white'
                            }`}
                          >
                            {size}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-white/60 mb-2.5 uppercase tracking-wider">
                      4. Timeline
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {URGENCY_OPTIONS.map((u) => {
                        const active = selectedUrgency === u;
                        return (
                          <button
                            key={u}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setSelectedUrgency(active ? '' : u)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all duration-200 ${
                              active
                                ? 'bg-emerald-600 text-white border-emerald-500'
                                : 'bg-white/[0.04] text-white/70 border-white/10 hover:bg-white/[0.09] hover:text-white'
                            }`}
                          >
                            {u}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Live Brief Summary & Instant 1-Click WhatsApp Send */}
                {hasAnySelection && (
                  <div className="p-4 rounded-2xl bg-white/[0.05] border border-primary/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-primary block">
                        Ready to Send
                      </span>
                      <p className="text-xs text-white/85 font-medium leading-relaxed">
                        {[selectedService, resolvedLocation, selectedSize, selectedUrgency]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                    <a
                      href={liveWhatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded-xl transition-all shrink-0 shadow-lg shadow-emerald-900/20"
                    >
                      <WhatsappLogo className="h-4 w-4" weight="fill" />
                      Send Options on WhatsApp
                    </a>
                  </div>
                )}

                {/* Step 4: Minimal Contact Inputs */}
                <div className="pt-2 border-t border-white/10 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="group">
                      <label htmlFor="name" className="block text-xs font-bold text-white/50 mb-1.5 uppercase tracking-wider group-focus-within:text-primary transition-colors">
                        Your Name <span className="text-primary">*</span>
                      </label>
                      <input
                        type="text"
                        id="name"
                        value={formData.name}
                        onChange={handleChange}
                        required
                        placeholder="e.g. Adebayo Musa"
                        className="input-float"
                      />
                    </div>
                    <div className="group">
                      <label htmlFor="phone" className="block text-xs font-bold text-white/50 mb-1.5 uppercase tracking-wider group-focus-within:text-primary transition-colors">
                        Phone / WhatsApp <span className="text-primary">*</span>
                      </label>
                      <input
                        type="tel"
                        id="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        placeholder="e.g. 0803 123 4567"
                        className="input-float"
                      />
                    </div>
                  </div>

                  <div className="group">
                    <label htmlFor="email" className="block text-xs font-bold text-white/50 mb-1.5 uppercase tracking-wider group-focus-within:text-primary transition-colors">
                      Email Address (optional)
                    </label>
                    <input
                      type="email"
                      id="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="you@example.com (for formal quote PDF)"
                      className="input-float"
                    />
                  </div>

                  {!showNotes ? (
                    <button
                      type="button"
                      onClick={() => setShowNotes(true)}
                      className="text-xs font-semibold text-primary/80 hover:text-primary transition-colors inline-flex items-center gap-1.5"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add extra details or coordinates (optional)
                    </button>
                  ) : (
                    <div className="group">
                      <label htmlFor="message" className="block text-xs font-bold text-white/50 mb-1.5 uppercase tracking-wider group-focus-within:text-primary transition-colors">
                        Additional Details (optional)
                      </label>
                      <textarea
                        id="message"
                        rows="3"
                        value={formData.message}
                        onChange={handleChange}
                        placeholder="Share coordinates, beacon numbers, or specific questions..."
                        className="input-float resize-none"
                      ></textarea>
                    </div>
                  )}
                </div>

                {error && (
                  <div role="alert" className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 font-medium text-sm animate-fade-in flex items-center gap-2">
                    <span className="w-2 h-2 bg-red-400 rounded-full shrink-0" />
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="bg-primary text-white px-8 py-4 rounded-2xl font-bold text-sm uppercase tracking-wider hover:bg-primary-dark transition-all duration-300 shadow-primary-glow hover:shadow-primary-glow-lg flex items-center justify-center gap-2.5 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed group w-full sm:w-auto min-w-[260px]"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Sending Brief...
                    </>
                  ) : (
                    <>
                      Send Survey Request <Send className="h-4 w-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </>
                  )}
                </button>

                <p className="text-[11px] text-white/40 leading-relaxed font-mono pt-1">
                  * All project fee determinations comply with the approved Scale of Mandatory Minimum Professional Fees established by SURCON and the Nigerian Institution of Surveyors (NIS).
                </p>
              </form>
            )}
          </div>
        </div>

        {/* Right: Info (White Background) */}
        <div className="lg:w-1/2 bg-white px-6 py-12 md:py-20 lg:px-20 lg:py-28 flex flex-col justify-center relative">
          <div className="absolute inset-0 bg-mesh-gradient pointer-events-none opacity-50" />
          <div className="max-w-md relative">
            <span className="section-label">Contact Info</span>
            <h2 className="text-4xl md:text-5xl font-display font-bold text-secondary mb-4 mt-3">Contact us</h2>
            <p className="text-gray-500 mb-12 leading-relaxed">
              We are ready to assist you with your land surveying and geoinformatics needs. Reach out to us for technical consultations, project briefs, or boundary verification inquiries.
            </p>

            <div className="space-y-8">
              <div className="flex items-start gap-4 group">
                <div className="p-3.5 bg-primary/5 border border-primary/10 rounded-xl group-hover:bg-primary/10 group-hover:border-primary/30 transition-all duration-300">
                  <Phone className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-bold text-xs text-gray-400 uppercase tracking-wider mb-1.5">Call Us</h3>
                  <div className="flex items-center gap-3 group/phone mb-2">
                    <a href="tel:+2348034618227" className="font-bold text-secondary hover:text-primary transition-colors">
                      +234 803 461 8227
                    </a>
                    <button
                      type="button"
                      aria-label="Copy primary phone number"
                      onClick={() => handleCopy('+2348034618227', 'p1')}
                      className="p-1.5 rounded-lg bg-gray-50 hover:bg-primary/10 text-gray-400 hover:text-primary transition-all active:scale-90"
                    >
                      {copiedId === 'p1' ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  <div className="flex items-center gap-3 group/phone">
                    <a href="tel:+2348059854911" className="font-semibold text-secondary/70 hover:text-primary text-sm transition-colors">
                      +234 805 985 4911
                    </a>
                    <button
                      type="button"
                      aria-label="Copy secondary phone number"
                      onClick={() => handleCopy('+2348059854911', 'p2')}
                      className="p-1 rounded-md bg-gray-50 hover:bg-primary/10 text-gray-400 hover:text-primary transition-all active:scale-90"
                    >
                      {copiedId === 'p2' ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-4 group">
                <div className="p-3.5 bg-primary/5 border border-primary/10 rounded-xl group-hover:bg-primary/10 group-hover:border-primary/30 transition-all duration-300">
                  <Mail className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-bold text-xs text-gray-400 uppercase tracking-wider mb-1.5">Email Us</h3>
                  <a href="mailto:fajimi.adebayo@sourcelineltd.com" className="font-bold text-secondary group-hover:text-primary transition-colors block break-all">fajimi.adebayo@sourcelineltd.com</a>
                </div>
              </div>

              <div className="flex items-start gap-4 group">
                <div className="p-3.5 bg-primary/5 border border-primary/10 rounded-xl group-hover:bg-primary/10 group-hover:border-primary/30 transition-all duration-300">
                  <MapPin className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-bold text-xs text-gray-400 uppercase tracking-wider mb-1.5">Visit Us</h3>
                  <p className="font-bold text-secondary max-w-xs leading-relaxed">
                    SOURCELINE LTD, Crown Court Terrace Vintage Estate, behind Mobil petrol station, Sangotedo.
                  </p>
                </div>
              </div>

              {/* Embedded Map */}
              <div className="rounded-2xl overflow-hidden h-64 border border-gray-100 shadow-soft hover:shadow-card transition-shadow duration-500">
                <iframe
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d470.38595928655235!2d3.6503460481050913!3d6.470256893475849!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x103bf924880649df%3A0x1864f73713b6cef4!2sSOURCELINE%20LTD!5e1!3m2!1sen!2sus!4v1772708798013!5m2!1sen!2sus"
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen=""
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="Sourceline Limited Location"
                ></iframe>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── FAQ Section ─────────────────────────────────────── */}
      <section className="bg-secondary py-12 md:py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-secondary via-secondary-light to-secondary opacity-80 pointer-events-none" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-[80px] translate-x-1/3 -translate-y-1/3 pointer-events-none" />
        <div className="absolute inset-0 opacity-[0.015]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '32px 32px' }} />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="flex flex-col lg:flex-row gap-10 lg:gap-16">
            <div className="lg:w-1/3 reveal">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-primary/70 mb-3 block flex items-center gap-3">
                <span className="inline-block w-6 h-px bg-gradient-to-r from-primary to-accent" />
                FAQ
              </span>
              <h2 className="text-4xl font-display font-bold text-white mt-2">Frequently<br /> asked questions</h2>
            </div>
            <div className="lg:w-2/3 space-y-4">
              {contactFaqs.map((faq, idx) => (
                <div key={idx} className={`border border-white/10 rounded-lg transition-colors ${openFaq === idx ? 'bg-white/10' : 'bg-white/5 hover:bg-white/10'}`}>
                  <button
                    type="button"
                    onClick={() => toggleFaq(idx)}
                    aria-expanded={openFaq === idx}
                    className="w-full flex justify-between items-center px-6 py-5 text-left focus:outline-none"
                  >
                    <span className="text-base font-medium text-white">{faq.question}</span>
                    <Plus className={`h-5 w-5 text-gray-400 shrink-0 transform transition-transform duration-200 ${openFaq === idx ? 'rotate-45 text-white' : ''}`} />
                  </button>
                  {openFaq === idx && (
                    <div className="px-6 pb-6 text-gray-300 text-sm leading-relaxed border-t border-white/10 pt-4">
                      {faq.answer}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── Office Section ──────────────────────────────────── */}
      <section className="bg-secondary py-12 md:py-24 relative border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16 reveal">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-primary/70 mb-3 block">Our Office</span>
            <h2 className="text-4xl font-display font-bold text-white mt-2">Visit our office</h2>
          </div>

          <div className="max-w-lg mx-auto reveal">
            <div className="bg-white/5 p-5 rounded-2xl border border-white/10 hover:bg-white/8 hover:border-white/20 transition-all duration-500 group">
              <div className="rounded-xl overflow-hidden mb-6 img-zoom">
                <img
                  src="/images/WhatsApp Image 2026-03-26 at 1.35.09 PM.jpeg"
                  alt="Lagos Office"
                  className="w-full h-80 object-cover transition-all duration-700"
                  loading="lazy"
                />
              </div>
              <div className="flex justify-between items-end">
                <div>
                  <h3 className="text-xl font-display font-bold text-white mb-1">Lagos, Nigeria</h3>
                  <p className="text-white/40 text-sm max-w-xs leading-relaxed">
                    SOURCELINE LTD, Crown Court Terrace Vintage Estate, behind Mobil petrol station, Sangotedo.
                  </p>
                </div>
                <div className="w-10 h-10 bg-primary/20 rounded-xl flex items-center justify-center group-hover:bg-primary transition-colors shrink-0">
                  <ArrowRight className="h-5 w-5 text-primary group-hover:text-white -rotate-45 transition-colors" />
                </div>
              </div>
              <div className="mt-6 space-y-2 border-t border-white/10 pt-6">
                <p className="text-sm text-white/40 break-all"><span className="font-bold text-white/60">Email:</span> fajimi.adebayo@sourcelineltd.com</p>
                <p className="text-sm text-white/40"><span className="font-bold text-white/60">Phone:</span> +234 803 461 8227</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Social Media Section ────────────────────────────── */}
      <section className="bg-secondary py-12 md:py-24 relative border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center text-center">
          <div className="mb-16 reveal flex flex-col items-center">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-primary/70 mb-3 block flex items-center justify-center gap-3">
              <span className="inline-block w-6 h-px bg-gradient-to-r from-primary to-accent" />
              Follow Us
              <span className="inline-block w-6 h-px bg-gradient-to-l from-primary to-accent" />
            </span>
            <h2 className="text-4xl font-display font-bold text-white mt-2">Follow our work on <br /> social media</h2>
          </div>

          <div className="w-full max-w-3xl grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div className="w-full max-w-sm mx-auto">
              {[
                { icon: Instagram, name: "Instagram", desc: "See our latest project photos and behind-the-scenes.", link: "https://www.instagram.com/sourcelinelimited?igsh=MWlrOTJwMDlkZmJuNg==" },
              ].map((social, idx) => (
                <a key={idx} href={social.link} target="_blank" rel="noopener noreferrer" className="reveal group bg-white/5 border border-white/10 rounded-2xl p-6 hover:bg-white/10 hover:border-primary/30 transition-all duration-500 block text-left">
                  <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mb-4 group-hover:bg-primary transition-all duration-300">
                    <social.icon className="h-6 w-6 text-primary group-hover:text-white transition-colors" />
                  </div>
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="font-bold text-lg text-white">{social.name}</h3>
                    <ArrowRight className="h-4 w-4 text-white/30 group-hover:text-primary transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <p className="text-sm text-white/40 leading-relaxed">{social.desc}</p>
                </a>
              ))}
            </div>

            <div className="w-full flex justify-center reveal">
              <div className="bg-white rounded-2xl overflow-hidden shadow-lg w-full max-w-[400px]">
                <iframe
                  src="https://www.instagram.com/p/DOa5iWYAiDZ/embed"
                  width="100%"
                  height="480"
                  frameBorder="0"
                  scrolling="no"
                  className="w-full border-0"
                  title="Instagram Post"
                ></iframe>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Contact;
