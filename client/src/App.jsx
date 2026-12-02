import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Outlet, Navigate, Link } from 'react-router-dom';
import Layout from './layout/Layout';
import Preloader from './components/Preloader';
import { 
  ChatTeardropText, 
  Briefcase, 
  Article, 
  EnvelopeSimple, 
  ArrowRight,
  PaperPlaneTilt
} from '@phosphor-icons/react';
import './App.css';

// Lazy-loaded routes to optimize production bundle size
const Home = lazy(() => import('./pages/Home'));
const About = lazy(() => import('./pages/About'));
const Ceo = lazy(() => import('./pages/Ceo'));
const Services = lazy(() => import('./pages/Services'));
const ServiceDetail = lazy(() => import('./pages/ServiceDetail'));
const LandSurveying = lazy(() => import('./pages/services/LandSurveying'));
const EngineeringSurvey = lazy(() => import('./pages/services/EngineeringSurvey'));
const DigitalMapping = lazy(() => import('./pages/services/DigitalMapping'));
const Portfolio = lazy(() => import('./pages/Portfolio'));
const ProjectDetail = lazy(() => import('./pages/ProjectDetail'));
const Verify = lazy(() => import('./pages/Verify'));
const Contact = lazy(() => import('./pages/Contact'));
const Blog = lazy(() => import('./pages/Blog'));
const BlogDetail = lazy(() => import('./pages/BlogDetail'));
const Privacy = lazy(() => import('./pages/Privacy'));
const Unsubscribe = lazy(() => import('./pages/Unsubscribe'));
const NotFound = lazy(() => import('./pages/NotFound'));
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const Login = lazy(() => import('./pages/admin/Login'));
const PointConverter = lazy(() => import('./pages/PointConverter'));
const ProjectList = lazy(() => import('./pages/admin/ProjectList'));
const ProjectForm = lazy(() => import('./pages/admin/ProjectForm'));
const ContactList = lazy(() => import('./pages/admin/ContactList'));
const BlogList = lazy(() => import('./pages/admin/BlogList'));
const BlogForm = lazy(() => import('./pages/admin/BlogForm'));
const SubscriberList = lazy(() => import('./pages/admin/SubscriberList'));
const EmailCenter = lazy(() => import('./pages/admin/EmailCenter'));

const RouteLoading = () => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center p-8">
    <div className="w-10 h-10 border-3 border-primary/20 border-t-primary rounded-full animate-spin mb-4" />
    <span className="text-xs font-bold uppercase tracking-widest text-secondary/60">Loading Page...</span>
  </div>
);

function App() {
  return (
    <>
      <Preloader />
      <Router>
        <Routes>
          {/* Public Routes wrapped in Main Layout */}
          <Route element={
            <Layout>
              <Suspense fallback={<RouteLoading />}>
                <Outlet />
              </Suspense>
            </Layout>
          }>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/fajimi-adebayo-suraj" element={<Ceo />} />
            <Route path="/services" element={<Services />} />
            <Route path="/services/land-surveying" element={<LandSurveying />} />
            <Route path="/services/engineering-survey" element={<EngineeringSurvey />} />
            <Route path="/services/digital-mapping" element={<DigitalMapping />} />
            <Route path="/services/:slug" element={<ServiceDetail />} />
            <Route path="/portfolio" element={<Portfolio />} />
            <Route path="/portfolio/:id" element={<ProjectDetail />} />
            <Route path="/verify" element={<Verify />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/blog" element={<Blog />} />
            <Route path="/blog/:slug" element={<BlogDetail />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/unsubscribe" element={<Unsubscribe />} />
            
            {/* Lazy-loaded Point Converter */}
            <Route path="/point-converter" element={<PointConverter />} />
            <Route path="/converter" element={<Navigate to="/point-converter" replace />} />
            <Route path="/tools/point-converter" element={<Navigate to="/point-converter" replace />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* Admin Routes */}
          <Route path="/admin/login" element={
            <Suspense fallback={<RouteLoading />}>
              <Login />
            </Suspense>
          } />
          <Route path="/admin" element={
            <Suspense fallback={<RouteLoading />}>
              <AdminLayout />
            </Suspense>
          }>
            <Route index element={
              <div className="space-y-8">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Admin Dashboard</h2>
                  <p className="text-sm text-gray-500 mt-1">Select a management module to proceed.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <Link to="/admin/contacts" className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 hover:border-primary/50 hover:shadow-md transition-all group">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-4 group-hover:bg-primary group-hover:text-white transition">
                      <ChatTeardropText className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-bold text-gray-900 group-hover:text-primary transition flex items-center justify-between">
                      Inquiries & Leads
                      <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </h3>
                    <p className="mt-1 text-xs text-gray-500">Review quote requests, contact form entries, and customer messages.</p>
                  </Link>

                  <Link to="/admin/projects" className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 hover:border-primary/50 hover:shadow-md transition-all group">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4 group-hover:bg-blue-600 group-hover:text-white transition">
                      <Briefcase className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-bold text-gray-900 group-hover:text-primary transition flex items-center justify-between">
                      Projects
                      <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </h3>
                    <p className="mt-1 text-xs text-gray-500">Manage case studies, site photographs, and survey project records.</p>
                  </Link>

                  <Link to="/admin/blog" className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 hover:border-primary/50 hover:shadow-md transition-all group">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4 group-hover:bg-emerald-600 group-hover:text-white transition">
                      <Article className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-bold text-gray-900 group-hover:text-primary transition flex items-center justify-between">
                      Blog & Insights
                      <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </h3>
                    <p className="mt-1 text-xs text-gray-500">Publish articles, property advice, and survey educational guides.</p>
                  </Link>

                  <Link to="/admin/subscribers" className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 hover:border-primary/50 hover:shadow-md transition-all group">
                    <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-4 group-hover:bg-purple-600 group-hover:text-white transition">
                      <EnvelopeSimple className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-bold text-gray-900 group-hover:text-primary transition flex items-center justify-between">
                      Subscribers
                      <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </h3>
                    <p className="mt-1 text-xs text-gray-500">View newsletter subscribers and export email lists to CSV.</p>
                  </Link>

                  <Link to="/admin/email" className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 hover:border-primary/50 hover:shadow-md transition-all group">
                    <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4 group-hover:bg-amber-600 group-hover:text-white transition">
                      <PaperPlaneTilt className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-bold text-gray-900 group-hover:text-primary transition flex items-center justify-between">
                      Send Email
                      <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </h3>
                    <p className="mt-1 text-xs text-gray-500">Compose and send official emails from fajimi.adebayo@sourcelinelimited.com.</p>
                  </Link>
                </div>
              </div>
            } />

            {/* Inquiries */}
            <Route path="contacts" element={
              <Suspense fallback={<RouteLoading />}>
                <ContactList />
              </Suspense>
            } />

            {/* Projects */}
            <Route path="projects" element={
              <Suspense fallback={<RouteLoading />}>
                <ProjectList />
              </Suspense>
            } />
            <Route path="projects/new" element={
              <Suspense fallback={<RouteLoading />}>
                <ProjectForm />
              </Suspense>
            } />
            <Route path="projects/edit/:id" element={
              <Suspense fallback={<RouteLoading />}>
                <ProjectForm />
              </Suspense>
            } />

            {/* Blog */}
            <Route path="blog" element={
              <Suspense fallback={<RouteLoading />}>
                <BlogList />
              </Suspense>
            } />
            <Route path="blog/new" element={
              <Suspense fallback={<RouteLoading />}>
                <BlogForm />
              </Suspense>
            } />
            <Route path="blog/edit/:id" element={
              <Suspense fallback={<RouteLoading />}>
                <BlogForm />
              </Suspense>
            } />

            {/* Subscribers */}
            <Route path="subscribers" element={
              <Suspense fallback={<RouteLoading />}>
                <SubscriberList />
              </Suspense>
            } />

            {/* Admin Email Center */}
            <Route path="email" element={
              <Suspense fallback={<RouteLoading />}>
                <EmailCenter />
              </Suspense>
            } />
          </Route>
        </Routes>
      </Router>
    </>
  );
}

export default App;

