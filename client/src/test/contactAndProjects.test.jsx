// @vitest-environment jsdom
import React from 'react';
import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import Contact from '../pages/Contact.jsx';
import { getInitialProjects, getProjectCardImage } from '../utils/projectsCache.js';

describe('Frictionless Contact Form & Fast Projects Cache', () => {
  beforeEach(() => {
    globalThis.IntersectionObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
    vi.spyOn(window, 'open').mockImplementation(() => null);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders click-on option cards and chips, updates live WhatsApp link, and submits with just Name + Phone', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ message: 'Inquiry submitted successfully!' }),
    });

    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={['/contact']}>
          <Contact />
        </MemoryRouter>
      </HelmetProvider>
    );

    const serviceBtn = screen.getByRole('button', { name: /Topographic Survey/i });
    const locationBtn = screen.getByRole('button', { name: /^Epe$/i });
    const sizeBtn = screen.getByRole('button', { name: /2–5 Plots/i });
    const urgencyBtn = screen.getByRole('button', { name: /Urgent \(This Week\)/i });

    fireEvent.click(serviceBtn);
    fireEvent.click(locationBtn);
    fireEvent.click(sizeBtn);
    fireEvent.click(urgencyBtn);

    expect(serviceBtn).toHaveAttribute('aria-pressed', 'true');
    expect(locationBtn).toHaveAttribute('aria-pressed', 'true');

    // Live WhatsApp quick-send bar should appear with encoded selected options
    const waQuickLink = screen.getByRole('link', { name: /Send Options on WhatsApp/i });
    const waHref = waQuickLink.getAttribute('href') || '';
    expect(waHref).toContain('https://wa.me/2348034618227?text=');
    expect(decodeURIComponent(waHref)).toContain('Topographic Survey');
    expect(decodeURIComponent(waHref)).toContain('Epe');
    expect(decodeURIComponent(waHref)).toContain('2–5 Plots');

    // Fill only Name + Phone (no email or typed message required)
    fireEvent.change(screen.getByLabelText(/Your Name/i), { target: { value: 'Tunde Bakare' } });
    fireEvent.change(screen.getByLabelText(/Phone \/ WhatsApp/i), { target: { value: '08031112222' } });

    fireEvent.click(screen.getByRole('button', { name: /Send Survey Request/i }));

    await waitFor(() => {
      expect(screen.getByText(/Survey Brief Submitted!/i)).toBeInTheDocument();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, reqInit] = fetchMock.mock.calls[0];
    const payload = JSON.parse(reqInit.body);
    expect(payload.name).toBe('Tunde Bakare');
    expect(payload.phone).toBe('08031112222');
    expect(payload.email).toBe('');
    expect(payload.serviceType).toBe('Topographic Survey');
    expect(payload.location).toBe('Epe');
    expect(payload.landSize).toBe('2–5 Plots');
    expect(payload.urgency).toBe('Urgent (This Week)');
  });

  it('pre-selects service and location options from URL query parameters', () => {
    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={['/contact?service=Boundary%20%26%20Land%20Survey&location=Ibeju-Lekki']}>
          <Contact />
        </MemoryRouter>
      </HelmetProvider>
    );

    expect(screen.getByRole('button', { name: /Boundary & Land Survey/i })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /^Ibeju-Lekki$/i })).toHaveAttribute('aria-pressed', 'true');
  });

  it('provides synchronous initial projects and maps static project IDs to lightweight thumbnails', () => {
    const initial = getInitialProjects();
    expect(Array.isArray(initial)).toBe(true);
    expect(initial.length).toBeGreaterThan(0);

    // Static project with local image resolves to lightweight thumb-<id>.jpg
    expect(getProjectCardImage(initial[0])).toBe(`/images/projects/thumb-${initial[0].id}.jpg`);

    // Admin-uploaded custom external URL is preserved as-is
    const customProject = { id: 999, image: 'https://cdn.example.com/custom.jpg' };
    expect(getProjectCardImage(customProject)).toBe('https://cdn.example.com/custom.jpg');
  });
});
