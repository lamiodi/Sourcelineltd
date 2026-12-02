// @vitest-environment jsdom
import React from 'react';
import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import PointConverter from '../pages/PointConverter.jsx';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
    clear: () => { store.clear(); }
  };
}

function renderPointConverter() {
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={['/point-converter']}>
        <PointConverter />
      </MemoryRouter>
    </HelmetProvider>
  );
}

describe('PointConverter Page Integration', () => {
  beforeEach(() => {
    const storage = createMemoryStorage();
    Object.defineProperty(window, 'localStorage', { value: storage, configurable: true });
    Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true });

    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };

    HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
      fillRect: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      scale: vi.fn(),
      setTransform: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      closePath: vi.fn(),
      stroke: vi.fn(),
      fill: vi.fn(),
      arc: vi.fn(),
      setLineDash: vi.fn(),
      fillRect2: vi.fn(),
      strokeRect: vi.fn(),
      fillText: vi.fn(),
      measureText: vi.fn(() => ({ width: 20 }))
    }));

    if (!URL.createObjectURL) {
      URL.createObjectURL = vi.fn(() => 'blob:mock');
    }
    if (!URL.revokeObjectURL) {
      URL.revokeObjectURL = vi.fn();
    }
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('live-updates Tab 1 CSV output when switching DGPS format or toggling CSV header', () => {
    renderPointConverter();

    fireEvent.click(screen.getByText('CSV Sample'));

    const outputArea = screen.getByPlaceholderText(/Converted CSV points will appear here/i);
    expect(outputArea.value).toContain('PointID,Easting,Northing,Elevation,Code');
    expect(outputArea.value).toContain('Pillar1,762517.017,547764.142,64.460,BM');

    fireEvent.change(screen.getByLabelText(/DGPS Format:/i), { target: { value: 'P,N,E,Z,D' } });
    expect(outputArea.value).toContain('PointID,Northing,Easting,Elevation,Code');
    expect(outputArea.value).toContain('Pillar1,547764.142,762517.017,64.460,BM');

    fireEvent.click(screen.getByLabelText(/Include CSV Header/i));
    expect(outputArea.value).not.toContain('PointID,Northing');
    expect(outputArea.value.startsWith('Pillar1,')).toBe(true);
  });

  it('detects and removes 1-5 mm duplicate coordinates when clicking Remove Duplicates', () => {
    renderPointConverter();

    const inputArea = screen.getByLabelText(/Or Paste AutoCAD Command Line/i);
    fireEvent.change(inputArea, {
      target: {
        value: [
          'P1,547651.161,762636.060,65.000,BM',
          'P2,547651.164,762636.060,65.000,BM', // 3 mm duplicate
          'P3,547700.000,762700.000,65.000,BM'
        ].join('\n')
      }
    });

    fireEvent.click(screen.getByRole('button', { name: /Convert to DGPS CSV/i }));
    expect(screen.getByText(/Auto-Detected 1 Duplicate Coordinate Location/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Remove Duplicates/i }));
    expect(screen.queryByText(/Auto-Detected 1 Duplicate Coordinate Location/i)).not.toBeInTheDocument();

    const outputArea = screen.getByPlaceholderText(/Converted CSV points will appear here/i);
    expect(outputArea.value).not.toContain('P2,');
    expect(outputArea.value).toContain('P3,');
  });

  it('loads valid Mowe/Ofada Minna sample on Tab 3, supports Zone 33N, and clears stale output on mismatched mode', () => {
    renderPointConverter();

    fireEvent.click(screen.getByRole('tab', { name: /Minna ↔ WGS84/i }));
    fireEvent.click(screen.getByRole('button', { name: /Load Sample/i }));

    const outputArea = screen.getByPlaceholderText(/Transformed coordinates will appear here/i);
    expect(outputArea.value).toContain('PointID,WGS84_Latitude,WGS84_Longitude,Elevation');
    // Genuine Mowe/Ofada latitude ~6.90 N, longitude ~3.43 E
    expect(outputArea.value).toMatch(/Pl1,6\.90\d+,3\.43\d+,65\.543/);

    // Zone 33N option exists
    const zoneSelect = screen.getByLabelText(/UTM Zone/i);
    expect(screen.getByRole('option', { name: /Zone 33N/i })).toBeInTheDocument();
    fireEvent.change(zoneSelect, { target: { value: '33' } });
    expect(outputArea.value).toContain('Pl1,');

    // Switching direction with UTM numbers in input clears stale output and displays guidance
    fireEvent.change(screen.getByLabelText(/Conversion Type/i), { target: { value: 'wgsToMinna' } });
    expect(outputArea.value).toBe('');
    expect(screen.getByRole('alert')).toHaveTextContent(/outside valid WGS84 Lat\/Lon bounds/i);
  });

  it('shows an error instead of faking a transfer PIN when Field Drop upload fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 503,
      json: async () => ({ error: 'Field hub is at capacity. Please retry in a few minutes.' })
    });

    renderPointConverter();

    fireEvent.click(screen.getByRole('tab', { name: /Field Drop/i }));
    const transferTextarea = screen.getByLabelText(/Or Paste CSV Coordinates Directly/i);
    fireEvent.change(transferTextarea, {
      target: { value: 'P1,547651.161,762636.060,65.000,BM' }
    });

    fireEvent.click(screen.getByRole('button', { name: /Stage for Data Collector/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Field hub is at capacity/i);
    });
    expect(screen.queryByText(/Active Staged File Ready/i)).not.toBeInTheDocument();
  });
});
