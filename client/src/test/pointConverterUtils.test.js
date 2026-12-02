import { describe, it, expect } from 'vitest';
import {
  parseAutoCadOrCsv,
  buildCsvString,
  parseCsvForScript,
  buildAutoCadScript,
  deduplicateSurveyPoints,
  parseAndTransformDatum,
  isSurveyHeaderRow
} from '../utils/pointConverterUtils.js';
import { generateDxfFile } from '../utils/cadastralSurveyUtils.js';

describe('pointConverterUtils - Parser, Script, Deduplication, Datum & DXF', () => {
  describe('parseAutoCadOrCsv', () => {
    it('parses explicit AutoCAD X=/Y=/Z= coordinates including scientific notation', () => {
      const input = `LWPOLYLINE  Layer: "0"\n  at point  X= 905.4063  Y=1219.5800  Z=1.23E-12`;
      const pts = parseAutoCadOrCsv(input, { prefix: 'PT', startNum: 5, code: 'BND' });
      expect(pts).toHaveLength(1);
      expect(pts[0]).toEqual({
        id: 'PT5',
        code: 'BND',
        easting: '905.406',
        northing: '1219.580',
        elevation: '0.000'
      });
    });

    it('requires word boundaries so SCALE=1, Y=2 does not falsely trigger Strategy 1', () => {
      const input = `SCALE=1, Y=2\nP1,547651.161,762636.060,65.543,BM`;
      const pts = parseAutoCadOrCsv(input);
      expect(pts).toHaveLength(1);
      expect(pts[0].id).toBe('P1');
      expect(pts[0].easting).toBe('547651.161');
    });

    it('handles 5-column P,D,E,N,Z with digit-prefixed feature codes like 2G and 1ST', () => {
      const input = [
        'TOSET1,2G,712383.745,564669.792,16.984',
        'TOSET2,1ST_FLR,712387.227,564669.735,17.100'
      ].join('\n');
      const pts = parseAutoCadOrCsv(input);
      expect(pts).toHaveLength(2);
      expect(pts[0]).toEqual({
        id: 'TOSET1',
        code: '2G',
        easting: '712383.745',
        northing: '564669.792',
        elevation: '16.984'
      });
      expect(pts[1].code).toBe('1ST_FLR');
      expect(pts[1].easting).toBe('712387.227');
    });

    it('respects Northing-before-Easting header order and strips UTF-8 BOM', () => {
      const input = `\uFEFF\nPointID,Northing,Easting,Elevation,Code\nP1,762636.060,547651.161,65.543,BM`;
      const pts = parseAutoCadOrCsv(input);
      expect(pts).toHaveLength(1);
      expect(pts[0].easting).toBe('547651.161');
      expect(pts[0].northing).toBe('762636.060');
    });

    it('does not discard valid row-0 data points named PT or coded NORTH', () => {
      const input = `PT,547651.161,762636.060,65.543,NORTH`;
      expect(isSurveyHeaderRow(['PT', '547651.161', '762636.060', '65.543', 'NORTH'])).toBe(false);
      const pts = parseAutoCadOrCsv(input);
      expect(pts).toHaveLength(1);
      expect(pts[0].id).toBe('PT');
      expect(pts[0].code).toBe('NORTH');
    });

    it('ignores non-coordinate date/summary lines instead of inventing fake points', () => {
      const input = [
        'Date: 2026-06-18, Time: 12:19',
        'Total: 4 points, Area: 6250',
        'P1,547651.161,762636.060,65.543,BM'
      ].join('\n');
      const pts = parseAutoCadOrCsv(input);
      expect(pts).toHaveLength(1);
      expect(pts[0].id).toBe('P1');
    });

    it('never emits literal NaN when defaultElev is empty or invalid', () => {
      const pts = parseAutoCadOrCsv('547651.161,762636.060', { defaultElev: '   ' });
      expect(pts).toHaveLength(1);
      expect(pts[0].elevation).toBe('0.000');

      const ptsInvalid = parseAutoCadOrCsv('at point X=100 Y=200', { defaultElev: 'bad' });
      expect(ptsInvalid[0].elevation).toBe('0.000');
    });
  });

  describe('parseCsvForScript & buildAutoCadScript', () => {
    it('starts auto-generated IDs at P1 after a header row and handles digit-prefixed codes', () => {
      const input = [
        'X,Y,Z',
        '547651.161,762636.060,65.543',
        '547443.525,762486.991,62.398'
      ].join('\n');
      const pts = parseCsvForScript(input, 'auto');
      expect(pts[0].id).toBe('P1');
      expect(pts[1].id).toBe('P2');

      const fiveCol = parseCsvForScript('TOSET1,2G,712383.745,564669.792,16.984', 'auto');
      expect(fiveCol).toHaveLength(1);
      expect(fiveCol[0].code).toBe('2G');
      expect(fiveCol[0].easting).toBe('712383.745');
    });

    it('writes _NON osnap overrides, multi-line _PLINE vertices, and sanitized text height', () => {
      const pts = [
        { id: 'P1', name: 'P1', code: 'BM', easting: '100.000', northing: '200.000', elevation: '10.000' },
        { id: 'P2', name: 'P2', code: 'BM', easting: '150.000', northing: '200.000', elevation: '10.000' },
        { id: 'P3', name: 'P3', code: 'BM', easting: '150.000', northing: '250.000', elevation: '10.000' }
      ];
      const scr = buildAutoCadScript(pts, {
        textHeight: 'invalid',
        scriptLabelStyle: 'nameCode',
        includePline: true
      });
      expect(scr).toContain('_POINT _NON 100.000,200.000,10.000');
      expect(scr).toContain('_-TEXT _NON 100.000,200.000,10.000 2.5 0 P1 (BM)');
      expect(scr).toContain('_PLINE\n_NON 100.000,200.000\n_NON 150.000,200.000\n_NON 150.000,250.000\n_C\n');
    });
  });

  describe('deduplicateSurveyPoints', () => {
    it('removes points within 5 mm survey tolerance while preserving optional loop closure', () => {
      const pts = [
        { id: 'P1', easting: '547651.161', northing: '762636.060', elevation: '65.000' },
        { id: 'P2', easting: '547651.164', northing: '762636.060', elevation: '65.000' }, // 3mm dup
        { id: 'P3', easting: '547700.000', northing: '762700.000', elevation: '65.000' },
        { id: 'P4', easting: '547651.162', northing: '762636.061', elevation: '65.000' }  // 1.4mm closure
      ];
      const noClosure = deduplicateSurveyPoints(pts, { keepLoopClosure: false });
      expect(noClosure.removed).toBe(2);
      expect(noClosure.cleaned.map((p) => p.id)).toEqual(['P1', 'P3']);

      const withClosure = deduplicateSurveyPoints(pts, { keepLoopClosure: true });
      expect(withClosure.removed).toBe(1);
      expect(withClosure.cleaned.map((p) => p.id)).toEqual(['P1', 'P3', 'P4']);
    });
  });

  describe('parseAndTransformDatum', () => {
    it('preserves numeric and digit-prefixed Point IDs and parses 5-column P,D,E,N,Z', () => {
      const moweInput = [
        '1,547651.161,762636.060,64.460',
        '1A,547443.525,762486.991,62.398'
      ].join('\n');
      const res1 = parseAndTransformDatum(moweInput, 'minnaToWgs', 31);
      expect(res1.error).toBe('');
      expect(res1.points).toHaveLength(2);
      expect(res1.points[0].id).toBe('1');
      expect(res1.points[1].id).toBe('1A');
      expect(Number(res1.points[0].lat)).toBeCloseTo(6.9004, 2);

      const fiveCol = parseAndTransformDatum('TOSET1,2G,712383.745,564669.792,16.984', 'minnaToWgs', 31);
      expect(fiveCol.error).toBe('');
      expect(fiveCol.points).toHaveLength(1);
      expect(fiveCol.points[0].id).toBe('TOSET1');
    });

    it('supports Zone 33N and rejects mismatched Lat/Lon vs UTM ranges', () => {
      const z33 = parseAndTransformDatum('P1,11.85,13.15,300.000', 'wgsToMinna', 33);
      expect(z33.error).toBe('');
      expect(z33.outputText).toContain('Minna_Easting_Z33');

      const latLonInUtm = parseAndTransformDatum('P1,6.4524,3.3912,25.000', 'minnaToWgs', 31);
      expect(latLonInUtm.points).toHaveLength(0);
      expect(latLonInUtm.error).toContain('geographic degrees');

      const utmInLatLon = parseAndTransformDatum('P1,547651.161,762636.060,64.460', 'wgsToMinna', 31);
      expect(utmInLatLon.points).toHaveLength(0);
      expect(utmInLatLon.error).toContain('WGS84 Lat/Lon bounds');
    });
  });

  describe('generateDxfFile & buildCsvString', () => {
    it('emits valid DXF R12 POLYLINE/VERTEX/SEQEND, supports nameCode and includeLabels:false', () => {
      const pts = [
        { id: 'P1', code: 'BM', easting: '500.000', northing: '600.000', elevation: '10.000' },
        { id: 'P2', code: 'BM', easting: '510.000', northing: '600.000', elevation: '10.000' },
        { id: 'P3', code: 'BM', easting: '510.000', northing: '610.000', elevation: '10.000' }
      ];
      const dxf = generateDxfFile(pts, { labelMode: 'nameCode', textHeight: 'bad', closeLoop: true });
      expect(dxf).toContain('$ACADVER\n1\nAC1009');
      expect(dxf).not.toContain('LWPOLYLINE');
      expect(dxf).toContain('0\nPOLYLINE\n');
      expect(dxf).toContain('0\nVERTEX\n');
      expect(dxf).toContain('0\nSEQEND\n');
      expect(dxf).toContain('P1 (BM)');
      expect(dxf).toContain('40\n2.5\n');

      const noLabelDxf = generateDxfFile(pts, { includeLabels: false, closeLoop: false });
      expect(noLabelDxf).not.toContain('0\nTEXT\n');
      expect(noLabelDxf).not.toContain('0\nPOLYLINE\n');
    });

    it('builds CSV rows cleanly in all formats', () => {
      const pts = [{ id: 'P1', code: 'BM', easting: '100.000', northing: '200.000', elevation: '5.000' }];
      expect(buildCsvString(pts, 'P,N,E,Z,D', true)).toBe(
        'PointID,Northing,Easting,Elevation,Code\nP1,200.000,100.000,5.000,BM\n'
      );
    });
  });
});
