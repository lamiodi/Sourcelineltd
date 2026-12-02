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

describe('Admin Project Management — 1 Cover + 6 Extra Images & Ranking', () => {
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

  it('ProjectForm loads 1 cover + extra images, swaps cover, enforces 6-extra cap, edits rank, and saves PUT', async () => {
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

    // Verify loaded rank and 1 cover + 2/6 extra images
    const rankInput = screen.getByLabelText(/Project Display Rank/i);
    expect(rankInput).toHaveValue(3);
    expect(screen.getByText(/Cover: 1\/1 · Extra Images: 2 \/ 6/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Cover Image Path or URL/i)).toHaveValue('/images/img-a.jpg');

    // Click Top Featured (#1)
    fireEvent.click(screen.getByRole('button', { name: /Top Featured \(#1\)/i }));
    expect(rankInput).toHaveValue(1);

    // Promote Extra #1 (/images/img-b.jpg) to Cover -> old cover (/images/img-a.jpg) swaps into Extra #1
    fireEvent.click(screen.getByRole('button', { name: /Set extra image 1 as cover/i }));
    expect(screen.getByLabelText(/Cover Image Path or URL/i)).toHaveValue('/images/img-b.jpg');

    const extraList = screen.getByRole('list', { name: /Extra project gallery images/i });
    expect(within(extraList).getAllByRole('listitem')).toHaveLength(6);
    expect(within(extraList).getByText('/images/img-a.jpg')).toBeInTheDocument();

    // Fill remaining 4 extra slots up to cap of 6
    const urlInput = screen.getByLabelText(/Add Extra Image by Path or URL/i);
    const addBtn = screen.getByRole('button', { name: /Add Extra Image/i });
    for (const url of [
      'https://cdn.example.com/extra-3.jpg',
      'https://cdn.example.com/extra-4.jpg',
      'https://cdn.example.com/extra-5.jpg',
      'https://cdn.example.com/extra-6.jpg',
    ]) {
      fireEvent.change(urlInput, { target: { value: url } });
      fireEvent.click(addBtn);
    }

    // Cap of 6 extra images reached -> Add button is disabled
    expect(screen.getByText(/Cover: 1\/1 · Extra Images: 6 \/ 6/i)).toBeInTheDocument();
    expect(addBtn).toBeDisabled();

    // Remove Extra #2 (/images/img-c.jpg)
    fireEvent.click(screen.getByRole('button', { name: /Remove extra image 2/i }));
    expect(screen.getByText(/Cover: 1\/1 · Extra Images: 5 \/ 6/i)).toBeInTheDocument();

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
      'https://cdn.example.com/extra-3.jpg',
      'https://cdn.example.com/extra-4.jpg',
      'https://cdn.example.com/extra-5.jpg',
      'https://cdn.example.com/extra-6.jpg',
    ]);
    expect(body.get('display_order')).toBe('1');
    expect(sessionStore.getItem('sl_projects_cache_v1')).toBeNull();
  });

  it('ProjectList shows Cover + X/6 extra status, supports live rank reordering, and syncs defaults', async () => {
    const dbProjects = [
      {
        id: 10,
        title: 'Alpha Estate',
        category: 'Residential',
        location: 'Lekki',
        image: '/images/a.jpg',
        gallery: ['/images/a.jpg', '/images/a2.jpg', '/images/a3.jpg'],
        display_order: 1,
      },
      {
        id: 11,
        title: 'Beta Estate',
        category: 'Commercial',
        location: 'Epe',
        image: '/images/b.jpg',
        display_order: 2,
      },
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

    expect(screen.getByText('Cover + 2/6 extra')).toBeInTheDocument();
    expect(screen.getByText('Cover + 0/6 extra')).toBeInTheDocument();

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
