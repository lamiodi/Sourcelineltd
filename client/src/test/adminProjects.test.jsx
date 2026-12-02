// @vitest-environment jsdom
import React from 'react';
import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ProjectForm from '../pages/admin/ProjectForm.jsx';
import ProjectList from '../pages/admin/ProjectList.jsx';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
    clear: () => { store.clear(); },
  };
}

describe('Admin Project Management — Images & Ranking', () => {
  let localStore;
  let sessionStore;

  beforeEach(() => {
    localStore = createMemoryStorage();
    localStore.setItem('token', 'mock-admin-jwt');
    sessionStore = createMemoryStorage();
    sessionStore.setItem('sl_projects_cache_v1', JSON.stringify({ ts: Date.now(), data: [{ id: 1 }] }));

    Object.defineProperty(window, 'localStorage', { value: localStore, configurable: true });
    Object.defineProperty(globalThis, 'localStorage', { value: localStore, configurable: true });
    Object.defineProperty(window, 'sessionStorage', { value: sessionStore, configurable: true });
    Object.defineProperty(globalThis, 'sessionStorage', { value: sessionStore, configurable: true });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('ProjectForm loads gallery & ranking, reorders images, edits rank, saves PUT, and clears cache', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opts = {}) => {
      if (String(url).endsWith('/projects/1') && (!opts.method || opts.method === 'GET')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            id: 1,
            title: 'Isimi',
            category: 'Residential',
            location: 'Epe, Lagos',
            image: '/images/img-a.jpg',
            gallery: ['/images/img-a.jpg', '/images/img-b.jpg', '/images/img-c.jpg'],
            services: ['Boundary Survey', 'Topographic Mapping'],
            description: 'Waterfront estate survey',
            details: 'Full case study details',
            display_order: 3,
          }),
        };
      }
      if (String(url).endsWith('/projects/1') && opts.method === 'PUT') {
        return {
          ok: true,
          status: 200,
          json: async () => ({ id: 1, title: 'Isimi' }),
        };
      }
      return { ok: true, status: 200, json: async () => [] };
    });

    render(
      <MemoryRouter initialEntries={['/admin/projects/edit/1']}>
        <Routes>
          <Route path="/admin/projects/edit/:id" element={<ProjectForm />} />
          <Route path="/admin/projects" element={<div>Projects List Route</div>} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByDisplayValue('Isimi')).toBeInTheDocument();
    });

    // Verify loaded rank
    const rankInput = screen.getByLabelText(/Project Display Rank/i);
    expect(rankInput).toHaveValue(3);

    // Click Top Featured (#1)
    fireEvent.click(screen.getByRole('button', { name: /Top Featured \(#1\)/i }));
    expect(rankInput).toHaveValue(1);

    // Reorder gallery: Set image 2 (/images/img-b.jpg) as Cover
    fireEvent.click(screen.getByRole('button', { name: /Set image 2 as cover/i }));

    // Add a new image by URL
    fireEvent.change(screen.getByLabelText(/Add Image by Path or URL/i), {
      target: { value: 'https://cdn.example.com/new-drone.jpg' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Add Image/i }));

    // Remove the 3rd image (/images/img-c.jpg)
    fireEvent.click(screen.getByRole('button', { name: /Remove image 3/i }));

    const list = screen.getByRole('list', { name: /Ranked project images/i });
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(within(items[0]).getByText('/images/img-b.jpg')).toBeInTheDocument();

    // Save project
    fireEvent.click(screen.getByRole('button', { name: /Save Project/i }));

    await waitFor(() => {
      expect(screen.getByText('Projects List Route')).toBeInTheDocument();
    });

    const putCall = fetchMock.mock.calls.find(
      ([u, o]) => String(u).endsWith('/projects/1') && o?.method === 'PUT'
    );
    expect(putCall).toBeTruthy();

    const body = putCall[1].body;
    expect(body.get('image')).toBe('/images/img-b.jpg');
    expect(JSON.parse(body.get('gallery'))).toEqual([
      '/images/img-b.jpg',
      '/images/img-a.jpg',
      'https://cdn.example.com/new-drone.jpg',
    ]);
    expect(body.get('display_order')).toBe('1');
    expect(sessionStore.getItem('sl_projects_cache_v1')).toBeNull();
  });

  it('ProjectList supports live rank reordering and importing default website projects', async () => {
    const dbProjects = [
      { id: 10, title: 'Alpha Estate', category: 'Residential', location: 'Lekki', image: '/images/a.jpg', display_order: 1 },
      { id: 11, title: 'Beta Estate', category: 'Commercial', location: 'Epe', image: '/images/b.jpg', display_order: 2 },
    ];

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opts = {}) => {
      if (String(url).endsWith('/projects') && (!opts.method || opts.method === 'GET')) {
        return { ok: true, status: 200, json: async () => dbProjects };
      }
      if (String(url).endsWith('/projects/reorder') && opts.method === 'PUT') {
        return {
          ok: true,
          status: 200,
          json: async () => [
            { ...dbProjects[1], display_order: 1 },
            { ...dbProjects[0], display_order: 2 },
          ],
        };
      }
      if (String(url).endsWith('/projects/sync-defaults') && opts.method === 'POST') {
        return {
          ok: true,
          status: 200,
          json: async () => ({ insertedCount: 18, projects: dbProjects }),
        };
      }
      return { ok: true, status: 200, json: async () => [] };
    });

    render(
      <MemoryRouter>
        <ProjectList />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Alpha Estate')).toBeInTheDocument();
    });

    // Move Alpha Estate down -> Beta Estate becomes #1
    fireEvent.click(screen.getByRole('button', { name: /Move Alpha Estate down/i }));

    await waitFor(() => {
      const reorderCall = fetchMock.mock.calls.find(
        ([u, o]) => String(u).endsWith('/projects/reorder') && o?.method === 'PUT'
      );
      expect(reorderCall).toBeTruthy();
      expect(JSON.parse(reorderCall[1].body)).toEqual({ orderedIds: [11, 10] });
    });

    // Sync Default Projects button is present because dbProjects < static projects count
    fireEvent.click(screen.getByRole('button', { name: /Sync Default Projects/i }));

    await waitFor(() => {
      expect(screen.getByText(/Imported 18 website project/i)).toBeInTheDocument();
    });
  });
});
