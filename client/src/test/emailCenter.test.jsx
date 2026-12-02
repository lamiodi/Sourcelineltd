// @vitest-environment jsdom
import React from 'react';
import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import EmailCenter from '../pages/admin/EmailCenter.jsx';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
    clear: () => { store.clear(); }
  };
}

describe('Admin EmailCenter', () => {
  beforeEach(() => {
    const storage = createMemoryStorage();
    storage.setItem('token', 'mock-admin-jwt');
    Object.defineProperty(window, 'localStorage', { value: storage, configurable: true });
    Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  const setupFetchMock = (sendOverride) => {
    return vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opts = {}) => {
      if (String(url).endsWith('/email/config')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            senderEmail: 'fajimi.adebayo@sourcelinelimited.com',
            senderName: 'Fajimi Adebayo — Sourceline Limited',
            provider: 'Resend',
            configured: true
          })
        };
      }
      if (String(url).endsWith('/email/history')) {
        return { ok: true, status: 200, json: async () => [] };
      }
      if (String(url).endsWith('/contact')) {
        return {
          ok: true,
          status: 200,
          json: async () => [{ id: 1, name: 'Adewale', email: 'adewale@example.com' }]
        };
      }
      if (String(url).endsWith('/newsletter')) {
        return {
          ok: true,
          status: 200,
          json: async () => [{ id: 1, email: 'sub@example.com', is_active: true }]
        };
      }
      if (String(url).endsWith('/email/send') && opts.method === 'POST') {
        if (sendOverride) return sendOverride(url, opts);
        return {
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            message: 'Email sent successfully!',
            data: {
              id: 're_test_999',
              from: 'fajimi.adebayo@sourcelinelimited.com',
              to: ['client@example.com'],
              cc: [],
              bcc: [],
              subject: 'Site Inspection Schedule Confirmation — Sourceline Limited',
              sentAt: '2026-12-02T12:00:00.000Z',
              status: 'sent'
            }
          })
        };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    });
  };

  it('renders fajimi.adebayo@sourcelinelimited.com as locked sender and validates bad recipient email', async () => {
    const fetchSpy = setupFetchMock();
    render(
      <MemoryRouter>
        <EmailCenter />
      </MemoryRouter>
    );

    const fromInput = await screen.findByLabelText(/From \(Sender\)/i);
    expect(fromInput.value).toContain('fajimi.adebayo@sourcelinelimited.com');

    fireEvent.change(screen.getByLabelText(/To \(comma-separated\)/i), {
      target: { value: 'invalid-email' }
    });
    fireEvent.change(screen.getByLabelText(/^Subject$/i), {
      target: { value: 'Hello' }
    });
    fireEvent.change(screen.getByLabelText(/^Message$/i), {
      target: { value: 'Message body' }
    });

    fireEvent.click(screen.getByRole('button', { name: /Send Email as fajimi\.adebayo@sourcelinelimited\.com/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/Invalid email address\(es\): invalid-email/i);
    expect(fetchSpy.mock.calls.some(([u]) => String(u).endsWith('/email/send'))).toBe(false);
  });

  it('sends email with Authorization header using template and adds it to Recent Sent Emails', async () => {
    const fetchSpy = setupFetchMock();
    render(
      <MemoryRouter>
        <EmailCenter />
      </MemoryRouter>
    );

    await screen.findByLabelText(/From \(Sender\)/i);

    fireEvent.click(screen.getByRole('button', { name: /Site Inspection Confirmation/i }));
    fireEvent.change(screen.getByLabelText(/To \(comma-separated\)/i), {
      target: { value: 'client@example.com' }
    });

    fireEvent.click(screen.getByRole('button', { name: /Send Email as fajimi\.adebayo@sourcelinelimited\.com/i }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/sent from fajimi\.adebayo@sourcelinelimited\.com to client@example\.com/i);
    });

    const postCall = fetchSpy.mock.calls.find(([u, o]) => String(u).endsWith('/email/send') && o?.method === 'POST');
    expect(postCall).toBeTruthy();
    expect(postCall[1].headers.Authorization).toBe('Bearer mock-admin-jwt');
    expect(screen.getByText(/ID: re_test_999/i)).toBeInTheDocument();
  });

  it('displays server error alert when email delivery fails', async () => {
    setupFetchMock(async () => ({
      ok: false,
      status: 502,
      json: async () => ({ message: 'Domain not verified' })
    }));

    render(
      <MemoryRouter>
        <EmailCenter />
      </MemoryRouter>
    );

    await screen.findByLabelText(/From \(Sender\)/i);
    fireEvent.change(screen.getByLabelText(/To \(comma-separated\)/i), {
      target: { value: 'client@example.com' }
    });
    fireEvent.change(screen.getByLabelText(/^Subject$/i), {
      target: { value: 'Test Subject' }
    });
    fireEvent.change(screen.getByLabelText(/^Message$/i), {
      target: { value: 'Test Body' }
    });

    fireEvent.click(screen.getByRole('button', { name: /Send Email as fajimi\.adebayo@sourcelinelimited\.com/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Domain not verified/i);
    });
  });
});
