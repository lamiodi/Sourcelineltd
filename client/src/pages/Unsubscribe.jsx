import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EnvelopeSimple, CheckCircle, WarningCircle } from '@phosphor-icons/react';
import SEO from '../components/SEO';
import { API_URL } from '../config';

const Unsubscribe = () => {
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [state, setState] = useState({ status: 'idle', message: '' });

  const handleUnsubscribe = async (e) => {
    e.preventDefault();
    if (!email) return;
    setState({ status: 'loading', message: '' });
    try {
      const res = await fetch(`${API_URL}/newsletter/unsubscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setState({ status: 'done', message: data.message });
    } catch {
      setState({ status: 'error', message: 'Something went wrong. Please try again later or email fajimi.adebayo@sourcelineltd.com.' });
    }
  };

  return (
    <div className="min-h-[70vh] bg-gray-50 flex items-center justify-center px-4 py-20">
      <SEO title="Unsubscribe" description="Unsubscribe from the Sourceline Limited newsletter." />
      <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-gray-100 p-8 md:p-10 text-center">
        {state.status === 'done' ? (
          <>
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-5">
              <CheckCircle className="h-7 w-7" weight="fill" />
            </div>
            <h1 className="text-2xl font-display font-bold text-secondary mb-2">You're unsubscribed</h1>
            <p className="text-sm text-gray-500 leading-relaxed">{state.message}</p>
          </>
        ) : (
          <>
            <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto mb-5">
              <EnvelopeSimple className="h-7 w-7" />
            </div>
            <h1 className="text-2xl font-display font-bold text-secondary mb-2">Unsubscribe from our newsletter</h1>
            <p className="text-sm text-gray-500 leading-relaxed mb-7">
              Sorry to see you go. Confirm your email address below and we'll stop sending you updates.
            </p>
            <form onSubmit={handleUnsubscribe} className="space-y-3">
              <label htmlFor="email" className="sr-only">Email address</label>
              <input
                type="email"
                id="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email address"
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
              <button
                type="submit"
                disabled={state.status === 'loading'}
                className="w-full bg-secondary text-white rounded-xl px-4 py-3 text-sm font-bold uppercase tracking-wider hover:bg-primary transition-colors disabled:opacity-50"
              >
                {state.status === 'loading' ? 'Unsubscribing...' : 'Unsubscribe'}
              </button>
            </form>
            {state.status === 'error' && (
              <p className="mt-4 text-sm text-red-500 flex items-center justify-center gap-1.5">
                <WarningCircle className="h-4 w-4" /> {state.message}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Unsubscribe;
