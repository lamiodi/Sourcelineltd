import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowSquareOut as ExternalLink,
  Buildings as Building,
  CaretDown,
  CheckCircle,
  EnvelopeSimple,
  MapPin,
  Medal as Award,
  Phone,
  Plus,
  ShieldCheck,
  WhatsappLogo,
} from '@phosphor-icons/react';
import SEO from '../components/SEO';
import useScrollReveal from '../hooks/useScrollReveal';
import { principal, principalFaqs, projects } from '../data';
import { SITE } from '../seo/site';

// Estate surveys shown on the page, by id in data.js. Kept to projects that
// have a real photograph in the repo.
const SELECTED_PROJECT_IDS = [1, 15, 18, 12, 2, 8];

const selectedProjects = SELECTED_PROJECT_IDS
  .map((id) => projects.find((project) => project.id === id))
  .filter(Boolean);

// Credential cards are equal-height columns; the link sits at the bottom of each.
const credentialLinkClass =
  'mt-auto inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-secondary hover:text-primary transition-colors group/link';

function CredentialLink({ to, children }) {
  return to.startsWith('http') ? (
    <a href={to} target="_blank" rel="noopener noreferrer" className={credentialLinkClass}>
      {children} <ExternalLink className="h-3.5 w-3.5" />
    </a>
  ) : (
    <Link to={to} className={credentialLinkClass}>
      {children} <ArrowRight className="h-3.5 w-3.5 group-hover/link:translate-x-1 transition-transform" />
    </Link>
  );
}

const facts = [
  { label: 'Full name', value: principal.name },
  { label: 'Professional title', value: `Registered Surveyor (Surv.), ${principal.postNominals}` },
  { label: 'Role', value: principal.jobTitle },
  { label: 'Firm', value: 'Sourceline Limited (RC 1572232)' },
  { label: 'Industry', value: 'Land surveying and geoinformatics' },
  { label: 'Based in', value: 'Sangotedo, Lagos, Nigeria' },
  { label: 'SURCON registration', value: `No. ${principal.surconNumber}, active` },
  { label: 'Memberships', value: 'Nigerian Institution of Surveyors (mnis); APPSN Lagos Branch (Full Member)' },
];

const credentials = [
  {
    icon: ShieldCheck,
    title: 'Surveyors Council of Nigeria (SURCON)',
    value: `Registered Surveyor · Reg. No. ${principal.surconNumber}`,
    description: 'The statutory body that registers and licenses surveyors in Nigeria. His registration is listed as active on its public register.',
    link: SITE.surconRegister,
    linkLabel: 'Check the public register',
  },
  {
    icon: Award,
    title: 'Association of Private Practising Surveyors of Nigeria (APPSN)',
    value: `${principal.appsn.membership}, Lagos Branch`,
    description: 'The association of private surveying firms in Lagos, a subgroup of the Nigerian Institution of Surveyors. His listing is verified.',
    link: principal.appsn.profileUrl,
    linkLabel: 'View the directory listing',
  },
  {
    icon: Building,
    title: 'Nigerian Institution of Surveyors (NIS)',
    value: 'Corporate member (mnis)',
    description: 'The professional body for surveyors in Nigeria, whose code of ethics governs how the firm engages clients.',
    link: '/verify',
    linkLabel: 'How the firm is verified',
  },
];

const principles = [
  {
    title: 'Verify before you buy',
    description: 'Coordinates are checked against the Surveyor General’s records before you commit, so you know whether land is free, excised or under government acquisition.',
  },
  {
    title: 'Plans that hold up',
    description: 'Every boundary survey is tied to national geodetic control, beaconed, and lodged for a Record Copy with the Office of the State Surveyor-General.',
  },
  {
    title: 'The procedure, up front',
    description: 'You are told which survey your land needs, the statutory process it must follow, and the timeline and fee schedule before work begins.',
  },
  {
    title: 'Fees on the approved scale',
    description: 'Professional fees follow the SURCON and NIS scale of minimum professional fees, so every quotation is consistent and defensible.',
  },
];

const Ceo = () => {
  const [openFaq, setOpenFaq] = useState(0);
  useScrollReveal();

  const whatsappUrl = `${SITE.whatsapp}?text=${encodeURIComponent(
    `Hello Sourceline Limited, I would like to consult Surv. ${principal.name} about a survey.`,
  )}`;

  return (
    <div className="font-sans">
      <SEO />

      {/* ─── HERO ───────────────────────────────────────────── */}
      <section className="relative pt-36 pb-20 md:pt-48 md:pb-28 overflow-hidden bg-secondary">
        <div className="absolute inset-0 opacity-[0.02]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '32px 32px' }} />
        <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-primary/10 rounded-full blur-[100px] translate-x-1/3 -translate-y-1/3 pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,26rem)_1fr] gap-12 lg:gap-20 items-center">
            {/* Portrait */}
            <div className="relative mx-auto w-full max-w-sm lg:max-w-none animate-fade-in-up">
              <div className="relative rounded-3xl overflow-hidden shadow-elevated bg-secondary-light">
                <img
                  src={principal.portrait}
                  alt={`${principal.displayName}, ${principal.jobTitle} of Sourceline Limited, on a survey site`}
                  width="1000"
                  height="1250"
                  className="w-full h-auto object-cover"
                  fetchPriority="high"
                />
              </div>
              <div className="absolute -bottom-6 -right-4 sm:-right-6 bg-white rounded-2xl p-5 shadow-card-hover border border-gray-100 animate-fade-in animation-delay-300">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center shrink-0">
                    <ShieldCheck className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <p className="font-bold text-secondary text-sm">SURCON Reg. No. {principal.surconNumber}</p>
                    <p className="text-emerald-600 text-xs font-bold uppercase tracking-wider mt-0.5">Active · Registered Surveyor</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Introduction */}
            <div className="text-center lg:text-left animate-fade-in-up animation-delay-200">
              <div className="inline-flex items-center gap-2.5 bg-white/10 backdrop-blur-sm border border-white/20 rounded-full px-5 py-2 mb-7">
                <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                <span className="text-white/90 text-xs font-bold uppercase tracking-[0.15em]">CEO & Principal Surveyor</span>
              </div>
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-display font-bold text-white tracking-tight leading-[1.08] mb-4">
                {principal.name}
              </h1>
              <p className="text-primary text-sm font-bold uppercase tracking-[0.2em] mb-6">Surv. · {principal.postNominals} · {principal.jobTitle}</p>
              <p className="text-lg md:text-xl text-white/70 leading-relaxed max-w-2xl mx-auto lg:mx-0 mb-9">
                {principal.name} leads Sourceline Limited, a SURCON-registered land surveying and geoinformatics firm in
                Sangotedo, Lagos. Every survey plan the firm issues is signed and sealed under his registration.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start mb-10">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-primary text-white px-8 py-4 rounded-2xl font-bold text-sm uppercase tracking-wider shadow-primary-glow hover:bg-primary-dark hover:shadow-primary-glow-lg hover:-translate-y-1 transition-all duration-300 flex items-center justify-center gap-2.5 group"
                >
                  <WhatsappLogo className="h-5 w-5" weight="fill" />
                  Consult on WhatsApp
                </a>
                <Link
                  to="/contact"
                  className="border border-white/20 text-white px-8 py-4 rounded-2xl font-bold text-sm uppercase tracking-wider hover:bg-white/10 hover:border-white/40 transition-all duration-300 flex items-center justify-center gap-2 group"
                >
                  Request a Consultation <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>

              <ul className="flex flex-wrap justify-center lg:justify-start gap-3 text-xs font-bold uppercase tracking-wider">
                {[
                  `SURCON ${principal.surconNumber}`,
                  'Member, Nigerian Institution of Surveyors',
                  'APPSN Lagos Branch',
                ].map((item) => (
                  <li key={item} className="inline-flex items-center gap-2 bg-white/[0.06] border border-white/10 rounded-full px-4 py-2 text-white/80">
                    <CheckCircle className="h-3.5 w-3.5 text-primary" weight="bold" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ─── QUICK ANSWER + FACTS ───────────────────────────── */}
      {/* Deliberately not animated: the clearest statement of who he is stays visible with or without JavaScript. */}
      <section className="py-16 md:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-7">
              <span className="section-label">Who he is</span>
              <h2 className="text-3xl md:text-4xl font-display font-bold text-secondary mt-3 mb-6">Who is {principal.name}?</h2>
              <div className="space-y-5 text-gray-600 text-lg leading-relaxed">
                <p>
                  {principal.name} (Surv.) is a Nigerian land surveyor and geoinformatics professional. He is the CEO and
                  Principal Surveyor of Sourceline Limited, a SURCON-registered surveying and geoinformatics firm in
                  Sangotedo, Lagos, Nigeria, incorporated on 27 March 2019 (RC 1572232).
                </p>
                <p>
                  He is registered with the Surveyors Council of Nigeria (SURCON) under registration number{' '}
                  {principal.surconNumber} and is a corporate member of the Nigerian Institution of Surveyors (mnis). In
                  that capacity he directs the firm’s boundary surveys, estate layouts, topographic and engineering surveys
                  and geoinformatics consultancy.
                </p>
                <p>
                  Under his direction Sourceline Limited has completed more than 200 statutory survey projects and record
                  copy lodgments across Lagos and neighbouring states, from single-plot boundary surveys to full estate
                  layouts along the Lekki–Epe corridor.
                </p>
              </div>
            </div>

            <aside className="lg:col-span-5">
              <div className="bg-gray-50 rounded-3xl border border-gray-100 p-7 md:p-9">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary mb-5">At a glance</p>
                <dl>
                  {facts.map((fact, index) => (
                    <div key={fact.label} className={`flex gap-6 py-3.5 ${index > 0 ? 'border-t border-gray-200/70' : ''}`}>
                      <dt className="w-36 shrink-0 text-xs font-bold uppercase tracking-wider text-gray-400 pt-1">{fact.label}</dt>
                      <dd className="text-sm font-semibold text-secondary leading-relaxed">{fact.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* ─── CREDENTIALS ────────────────────────────────────── */}
      <section className="py-16 md:py-24 bg-gray-50 relative overflow-hidden">
        <div className="absolute inset-0 bg-mesh-gradient pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="max-w-2xl mb-12 reveal">
            <span className="section-label">Credentials</span>
            <h2 className="text-3xl md:text-4xl font-display font-bold text-secondary mt-3 mb-4">Registration and professional memberships</h2>
            <p className="text-gray-500 leading-relaxed">Each one can be checked against the body that issued it.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 stagger-children">
            {credentials.map((credential) => (
              <div key={credential.title} className="reveal group bg-white p-8 rounded-2xl border border-gray-100 hover:border-primary/20 hover:shadow-card-hover transition-all duration-500 card-premium flex flex-col">
                <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-primary transition-colors duration-500">
                  <credential.icon className="h-7 w-7 text-primary group-hover:text-white transition-colors duration-300" />
                </div>
                <h3 className="text-lg font-display font-bold text-secondary mb-2 leading-snug">{credential.title}</h3>
                <p className="text-primary text-sm font-bold mb-3">{credential.value}</p>
                <p className="text-gray-500 text-sm leading-relaxed mb-6">{credential.description}</p>
                <CredentialLink to={credential.link}>{credential.linkLabel}</CredentialLink>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── EXPERTISE ──────────────────────────────────────── */}
      <section className="py-16 md:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12 reveal">
            <span className="section-label">Expertise</span>
            <h2 className="text-3xl md:text-4xl font-display font-bold text-secondary mt-3 mb-4">Areas of expertise</h2>
            <p className="text-gray-500 leading-relaxed">The survey work he supervises at Sourceline Limited.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 stagger-children">
            {principal.expertise.map((item) => (
              <Link
                key={item.title}
                to={item.path}
                className="reveal group bg-white p-7 rounded-2xl border border-gray-100 hover:border-primary/20 hover:shadow-card-hover hover:-translate-y-1 transition-all duration-500"
              >
                <h3 className="text-lg font-display font-bold text-secondary mb-2 group-hover:text-primary transition-colors">{item.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed mb-5">{item.blurb}</p>
                <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
                  View service <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ─── SELECTED WORK ──────────────────────────────────── */}
      <section className="py-16 md:py-24 bg-secondary relative overflow-hidden">
        <div className="absolute top-0 left-0 w-96 h-96 bg-primary/5 rounded-full blur-[80px] -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-12 reveal">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] text-primary/70 mb-3">
                <span className="inline-block w-8 h-px bg-gradient-to-r from-primary to-accent" />
                Selected work
              </span>
              <h2 className="text-3xl md:text-4xl font-display font-bold text-white mt-1 mb-4">Work delivered under his supervision</h2>
              <p className="text-white/60 leading-relaxed">
                A selection of the estate and boundary surveys Sourceline Limited has completed under his statutory oversight.
              </p>
            </div>
            <Link to="/portfolio" className="shrink-0 inline-flex items-center gap-2 text-sm font-bold text-white/70 hover:text-primary transition-colors group">
              View all projects <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 stagger-children">
            {selectedProjects.map((project) => (
              <Link
                key={project.id}
                to={`/portfolio/${project.id}`}
                className="reveal group relative overflow-hidden rounded-2xl h-64 block"
              >
                <img
                  src={`/images/projects/thumb-${project.id}.jpg`}
                  alt={`${project.title} estate, ${project.location} — survey by Sourceline Limited`}
                  width="768"
                  height="512"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-secondary/95 via-secondary/30 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <p className="text-primary text-[10px] font-bold uppercase tracking-[0.2em] mb-1.5">Survey project</p>
                  <h3 className="text-xl font-display font-bold text-white leading-tight">{project.title}</h3>
                  <p className="inline-flex items-center gap-1.5 text-white/60 text-xs mt-2">
                    <MapPin className="h-3.5 w-3.5 text-primary" />
                    {project.location}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ─── HOW HE WORKS ───────────────────────────────────── */}
      <section className="py-16 md:py-24 bg-white relative overflow-hidden">
        <div className="absolute inset-0 bg-mesh-gradient pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center mb-16">
            <div className="grid grid-cols-2 gap-4 reveal-left">
              <img
                src="/images/IMG-20260129-WA0005.jpg.jpeg"
                alt="Sourceline Limited survey crew on a construction site"
                loading="lazy"
                decoding="async"
                className="w-full h-64 md:h-80 object-cover rounded-2xl shadow-card"
              />
              <img
                src="/images/IMG-20260113-WA0012.jpg.jpeg"
                alt="Sourceline Limited surveyors setting up a total station on site"
                loading="lazy"
                decoding="async"
                className="w-full h-64 md:h-80 object-cover rounded-2xl shadow-card mt-8"
              />
            </div>
            <div className="reveal-right">
              <span className="section-label">How he works</span>
              <h2 className="text-3xl md:text-4xl font-display font-bold text-secondary mt-3 mb-5 leading-tight">
                The standard he holds every job to
              </h2>
              <p className="text-gray-500 text-lg leading-relaxed">
                Sourceline Limited works under the SURCON Code of Professional Ethics. That shows up in four habits
                clients notice on every job.
              </p>
            </div>
          </div>

          <ol className="grid grid-cols-1 sm:grid-cols-2 gap-6 stagger-children">
            {principles.map((item, index) => (
              <li key={item.title} className="reveal flex gap-6 bg-gray-50 rounded-2xl border border-gray-100 p-7 hover:border-primary/20 transition-colors duration-500">
                <span className="font-display font-bold text-3xl text-primary/30 leading-none w-10 shrink-0 pt-1">{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <h3 className="text-lg font-display font-bold text-secondary mb-2">{item.title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{item.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ─── FAQ ────────────────────────────────────────────── */}
      <section className="py-16 md:py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 lg:gap-16">
            <div className="reveal">
              <span className="section-label">Questions</span>
              <h2 className="text-3xl md:text-4xl font-display font-bold text-secondary mt-3">Frequently asked questions</h2>
              <p className="text-gray-500 leading-relaxed mt-4">The things clients most often ask before they engage the firm.</p>
            </div>
            <div className="lg:col-span-2 space-y-3">
              {principalFaqs.map((faq, index) => (
                <div key={faq.question} className={`border rounded-2xl transition-colors duration-300 ${openFaq === index ? 'bg-white border-primary/30 shadow-card' : 'bg-white border-gray-100 hover:border-gray-200'}`}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === index ? null : index)}
                    aria-expanded={openFaq === index}
                    aria-controls={`ceo-faq-${index}`}
                    className="w-full flex items-center justify-between gap-4 px-6 py-5 text-left rounded-2xl focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                  >
                    <span className="text-base font-semibold text-secondary">{faq.question}</span>
                    <Plus className={`h-5 w-5 text-primary shrink-0 transition-transform duration-300 ${openFaq === index ? 'rotate-45' : ''}`} />
                  </button>
                  {openFaq === index && (
                    <div id={`ceo-faq-${index}`} className="px-6 pb-6 -mt-1 border-t border-gray-100 pt-4">
                      <p className="text-gray-600 text-sm leading-relaxed">{faq.answer}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── CTA ────────────────────────────────────────────── */}
      <section className="py-16 md:py-24 bg-secondary relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_60%_at_50%_0%,rgba(255,104,6,0.12),transparent)]" />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 reveal">
          <span className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] text-primary/80 mb-4">
            <span className="inline-block w-6 h-px bg-gradient-to-r from-primary to-accent" />
            Speak to the firm
            <span className="inline-block w-6 h-px bg-gradient-to-l from-primary to-accent" />
          </span>
          <h2 className="text-3xl md:text-5xl font-display font-bold text-white mb-5 leading-tight">
            Discuss your project with a registered surveyor
          </h2>
          <p className="text-white/60 text-lg leading-relaxed max-w-2xl mx-auto mb-10">
            Tell Sourceline Limited where your land is and what you need. The team reviews the location and comes back
            with the survey it requires and what it will cost.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-primary text-white px-8 py-4 rounded-2xl font-bold text-sm uppercase tracking-wider shadow-primary-glow hover:bg-primary-dark hover:shadow-primary-glow-lg hover:-translate-y-1 transition-all duration-300 flex items-center justify-center gap-2.5 group"
            >
              <WhatsappLogo className="h-5 w-5" weight="fill" /> Consult on WhatsApp
            </a>
            <Link
              to="/contact"
              className="border border-white/20 text-white px-8 py-4 rounded-2xl font-bold text-sm uppercase tracking-wider hover:bg-white/10 hover:border-white/40 transition-all duration-300 flex items-center justify-center gap-2 group"
            >
              Request a Consultation <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          <ul className="flex flex-col sm:flex-row flex-wrap justify-center gap-x-10 gap-y-4 text-sm text-white/70">
            <li>
              <a href={`tel:${SITE.phone}`} className="inline-flex items-center gap-2 hover:text-primary transition-colors">
                <Phone className="h-4 w-4 text-primary" /> {SITE.phoneDisplay}
              </a>
            </li>
            <li>
              <a href={`mailto:${SITE.email}`} className="inline-flex items-center gap-2 hover:text-primary transition-colors">
                <EnvelopeSimple className="h-4 w-4 text-primary" /> {SITE.email}
              </a>
            </li>
            <li className="inline-flex items-start gap-2 text-left">
              <MapPin className="h-4 w-4 text-primary mt-0.5 shrink-0" />
              Crown Court Terrace, Vintage Estate, Sangotedo, Lagos
            </li>
          </ul>
        </div>
      </section>

      {/* ─── RELATED ────────────────────────────────────────── */}
      <section className="py-10 bg-white border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-gray-400">Continue reading</p>
          <nav aria-label="Related pages" className="flex flex-wrap gap-x-7 gap-y-2 text-sm font-semibold">
            <Link to="/about" className="text-secondary hover:text-primary transition-colors inline-flex items-center gap-1.5">
              About the firm <CaretDown className="h-3.5 w-3.5 -rotate-90" />
            </Link>
            <Link to="/verify" className="text-secondary hover:text-primary transition-colors inline-flex items-center gap-1.5">
              Verify our credentials <CaretDown className="h-3.5 w-3.5 -rotate-90" />
            </Link>
            <Link to="/services" className="text-secondary hover:text-primary transition-colors inline-flex items-center gap-1.5">
              Survey services <CaretDown className="h-3.5 w-3.5 -rotate-90" />
            </Link>
            <Link to="/portfolio" className="text-secondary hover:text-primary transition-colors inline-flex items-center gap-1.5">
              Projects <CaretDown className="h-3.5 w-3.5 -rotate-90" />
            </Link>
          </nav>
        </div>
      </section>
    </div>
  );
};

export default Ceo;
