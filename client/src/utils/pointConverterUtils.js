import { readXyzColumns } from './surveyPointColumns.js';
import { minnaUtmToWgs84, wgs84ToMinnaUtm } from './cadastralSurveyUtils.js';

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB client-side guard

/**
 * Strip a leading UTF-8 Byte Order Mark if present.
 */
export function stripBom(text) {
  if (typeof text !== 'string') return '';
  return text.replace(/^\uFEFF/, '');
}

/**
 * Strict finite numeric check (rejects "2G", "1ST", "12A", "Infinity", empty strings).
 */
export function isStrictNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return trimmed !== '' && Number.isFinite(Number(trimmed));
}

/**
 * Split a survey line by commas, tabs, semicolons, or whitespace and strip outer quotes.
 */
export function splitSurveyLine(line) {
  let parts = [];
  if (line.includes(',')) parts = line.split(',');
  else if (line.includes('\t')) parts = line.split('\t');
  else if (line.includes(';')) parts = line.split(';');
  else parts = line.trim().split(/\s+/);

  return parts.map((p) => p.trim().replace(/^["']|["']$/g, ''));
}

/**
 * Format a numeric elevation safely, never returning "NaN".
 */
export function normalizeElevation(val, fallback = '0.000') {
  if (isStrictNumber(String(val ?? ''))) {
    return Number(String(val).trim()).toFixed(3);
  }
  if (isStrictNumber(String(fallback ?? ''))) {
    return Number(String(fallback).trim()).toFixed(3);
  }
  return '0.000';
}

const HEADER_KEYWORDS = new Set([
  'point',
  'pointid',
  'point_id',
  'pt',
  'ptid',
  'pt_id',
  'id',
  'name',
  'east',
  'easting',
  'e',
  'north',
  'northing',
  'n',
  'elev',
  'elevation',
  'height',
  'code',
  'desc',
  'description',
  'x',
  'y',
  'z',
  'lat',
  'lon',
  'lng',
  'latitude',
  'longitude',
  'wgs84_latitude',
  'wgs84_longitude'
]);

const normalizeHeaderToken = (token) =>
  stripBom(String(token ?? ''))
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '');

const matchesHeaderKeyword = (token) => {
  const norm = normalizeHeaderToken(token);
  if (!norm) return false;
  if (HEADER_KEYWORDS.has(norm)) return true;
  return /^(?:minna|wgs84)_(?:easting|northing|latitude|longitude)/i.test(norm);
};

/**
 * Determine whether a parsed row is a column header rather than coordinate data.
 * Rows with 2 or more strict numeric values are never classified as headers.
 */
export function isSurveyHeaderRow(parts) {
  if (!Array.isArray(parts) || parts.length === 0) return false;
  const numericCount = parts.reduce((acc, p) => (isStrictNumber(String(p)) ? acc + 1 : acc), 0);
  if (numericCount >= 2) return false;
  return parts.some((p) => matchesHeaderKeyword(p));
}

/**
 * Inspect a detected header row for Northing-before-Easting or geographic Lat/Lon columns.
 */
export function detectHeaderLayout(parts) {
  if (!Array.isArray(parts)) {
    return { isNorthingFirst: false, isGeographic: false };
  }
  const tokens = parts.map(normalizeHeaderToken);
  const eastIdx = tokens.findIndex((t) => /^(?:east|easting|e|x)$/.test(t) || /^(?:minna|wgs84)_easting/.test(t));
  const northIdx = tokens.findIndex((t) => /^(?:north|northing|n|y)$/.test(t) || /^(?:minna|wgs84)_northing/.test(t));

  const hasLat = tokens.some((t) => /^(?:lat|latitude|wgs84_latitude)$/.test(t) || /^(?:minna|wgs84)_latitude/.test(t));
  const hasLon = tokens.some((t) => /^(?:lon|lng|longitude|wgs84_longitude)$/.test(t) || /^(?:minna|wgs84)_longitude/.test(t));

  return {
    isNorthingFirst: northIdx !== -1 && eastIdx !== -1 && northIdx < eastIdx,
    isGeographic: hasLat && hasLon
  };
}

/**
 * Multi-strategy parser for AutoCAD LIST/command-line output and CSV/tabular coordinates.
 */
export function parseAutoCadOrCsv(rawText, options = {}) {
  const cleanedRaw = stripBom(rawText);
  if (!cleanedRaw || !cleanedRaw.trim()) return [];

  const {
    prefix = 'TOSET',
    startNum = 1,
    code = 'COL',
    defaultElev = '0.000'
  } = options;

  const extracted = [];
  const fallbackZ = normalizeElevation(defaultElev, '0.000');
  const parsedStart = parseInt(startNum, 10);
  let currentIndex = Number.isFinite(parsedStart) && parsedStart >= 0 ? parsedStart : 1;

  // Strategy 1: Multi-line global regex for explicit X= ... Y= ... (Z= ...) or Easting= ... Northing= ...
  const explicitPattern = /\b(?:X|EASTING|EAST|E)\s*=\s*(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)[,\s\t\r\n]+\b(?:Y|NORTHING|NORTH|N)\s*=\s*(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)(?:[,\s\t\r\n]+\b(?:Z|ELEV|ELEVATION)\s*=\s*(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?))?/gi;
  let match;
  while ((match = explicitPattern.exec(cleanedRaw)) !== null) {
    const xNum = Number(match[1]);
    const yNum = Number(match[2]);
    if (!Number.isFinite(xNum) || !Number.isFinite(yNum)) continue;
    extracted.push({
      id: `${prefix || 'TOSET'}${currentIndex++}`,
      code: code || 'COL',
      easting: xNum.toFixed(3),
      northing: yNum.toFixed(3),
      elevation: normalizeElevation(match[3], fallbackZ)
    });
  }

  if (extracted.length > 0) {
    return extracted;
  }

  // Strategy 2: Line-by-line fallback supporting CSV, TSV, space-delimited, and inline X=/Y= lines
  const lines = cleanedRaw.trim().split(/\r\n|\r|\n/);
  let seenFirstNonEmpty = false;
  let headerSwappedNE = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    if (/^(?:handle|layer|space|model|constant\s+width|area|perimeter|closed|open|select\s+object|command:|lwpolyline|polyline|line|point\s+layer)/i.test(trimmed)) {
      continue;
    }

    const parts = splitSurveyLine(trimmed);

    if (!seenFirstNonEmpty) {
      seenFirstNonEmpty = true;
      if (isSurveyHeaderRow(parts)) {
        const layout = detectHeaderLayout(parts);
        headerSwappedNE = layout.isNorthingFirst;
        continue;
      }
    }

    // Inline X= ... Y= ... check with word boundaries & scientific notation
    if (/\bX\s*=/i.test(trimmed) && /\bY\s*=/i.test(trimmed)) {
      const xMatch = trimmed.match(/\bX\s*=\s*(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/i);
      const yMatch = trimmed.match(/\bY\s*=\s*(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/i);
      const zMatch = trimmed.match(/\bZ\s*=\s*(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/i);
      if (xMatch && yMatch) {
        const xNum = Number(xMatch[1]);
        const yNum = Number(yMatch[1]);
        if (Number.isFinite(xNum) && Number.isFinite(yNum)) {
          extracted.push({
            id: `${prefix || 'TOSET'}${currentIndex++}`,
            code: code || 'COL',
            easting: xNum.toFixed(3),
            northing: yNum.toFixed(3),
            elevation: normalizeElevation(zMatch ? zMatch[1] : undefined, fallbackZ)
          });
          continue;
        }
      }
    }

    if (parts.length < 2) continue;

    let ptId = null;
    let easting = null;
    let northing = null;
    let elev = fallbackZ;
    let ptCode = code || 'COL';

    if (parts.length >= 5) {
      // [PointID, Code, Easting, Northing, Elevation] OR [PointID, Easting, Northing, Elevation, Code]
      if (!isStrictNumber(parts[1]) && isStrictNumber(parts[2]) && isStrictNumber(parts[3])) {
        ptId = parts[0];
        ptCode = parts[1] || ptCode;
        easting = parts[2];
        northing = parts[3];
        elev = parts[4] || elev;
      } else if (isStrictNumber(parts[1]) && isStrictNumber(parts[2])) {
        ptId = parts[0];
        easting = headerSwappedNE ? parts[2] : parts[1];
        northing = headerSwappedNE ? parts[1] : parts[2];
        elev = parts[3] || elev;
        ptCode = parts[4] || ptCode;
      } else {
        continue;
      }
    } else if (parts.length === 3 || parts.length === 4) {
      const columns = readXyzColumns(parts);
      if (!columns) continue;
      ptId = columns.id || null;
      easting = headerSwappedNE ? columns.northing : columns.easting;
      northing = headerSwappedNE ? columns.easting : columns.northing;
      elev = columns.elevation ?? fallbackZ;
      ptCode = columns.code || ptCode;
    } else if (parts.length === 2) {
      if (isStrictNumber(parts[0]) && isStrictNumber(parts[1])) {
        easting = headerSwappedNE ? parts[1] : parts[0];
        northing = headerSwappedNE ? parts[0] : parts[1];
      } else {
        continue;
      }
    }

    if (isStrictNumber(easting) && isStrictNumber(northing)) {
      extracted.push({
        id: ptId || `${prefix || 'TOSET'}${currentIndex++}`,
        code: ptCode,
        easting: Number(String(easting).trim()).toFixed(3),
        northing: Number(String(northing).trim()).toFixed(3),
        elevation: normalizeElevation(elev, fallbackZ)
      });
    }
  }

  return extracted;
}

/**
 * Format parsed points into the requested DGPS CSV column order.
 */
export function buildCsvString(pointsList, csvFormat = 'P,E,N,Z,D', includeHeader = true) {
  let result = '';
  if (includeHeader) {
    if (csvFormat === 'P,E,N,Z,D') result += 'PointID,Easting,Northing,Elevation,Code\n';
    else if (csvFormat === 'P,N,E,Z,D') result += 'PointID,Northing,Easting,Elevation,Code\n';
    else if (csvFormat === 'P,D,E,N,Z') result += 'PointID,Code,Easting,Northing,Elevation\n';
    else if (csvFormat === 'P,E,N,Z') result += 'PointID,Easting,Northing,Elevation\n';
    else if (csvFormat === 'E,N,Z') result += 'X,Y,Z\n';
  }

  pointsList.forEach((pt) => {
    if (csvFormat === 'P,E,N,Z,D') {
      result += `${pt.id},${pt.easting},${pt.northing},${pt.elevation},${pt.code}\n`;
    } else if (csvFormat === 'P,N,E,Z,D') {
      result += `${pt.id},${pt.northing},${pt.easting},${pt.elevation},${pt.code}\n`;
    } else if (csvFormat === 'P,D,E,N,Z') {
      result += `${pt.id},${pt.code},${pt.easting},${pt.northing},${pt.elevation}\n`;
    } else if (csvFormat === 'P,E,N,Z') {
      result += `${pt.id},${pt.easting},${pt.northing},${pt.elevation}\n`;
    } else if (csvFormat === 'E,N,Z') {
      result += `${pt.easting},${pt.northing},${pt.elevation}\n`;
    }
  });
  return result;
}

/**
 * Parse CSV/tabular survey coordinates for AutoCAD Script generation.
 */
export function parseCsvForScript(rawText, csvFormatMode = 'auto') {
  const cleanedRaw = stripBom(rawText);
  if (!cleanedRaw || !cleanedRaw.trim()) return [];

  const lines = cleanedRaw.trim().split(/\r\n|\r|\n/);
  const points = [];
  let seenFirstNonEmpty = false;
  let headerSwappedNE = false;
  let pointSeq = 1;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    const parts = splitSurveyLine(trimmed);
    if (parts.length < 2) continue;

    if (!seenFirstNonEmpty) {
      seenFirstNonEmpty = true;
      if (isSurveyHeaderRow(parts)) {
        headerSwappedNE = detectHeaderLayout(parts).isNorthingFirst;
        continue;
      }
    }

    let name = null;
    let easting = null;
    let northing = null;
    let elevation = '0.000';
    let pointCode = '';

    if (csvFormatMode === 'P,D,E,N,Z') {
      if (parts.length < 4) continue;
      name = parts[0];
      pointCode = parts[1] || '';
      easting = parts[2];
      northing = parts[3];
      elevation = parts[4] || '0.000';
    } else if (csvFormatMode === 'P,N,E,Z,D') {
      if (parts.length < 3) continue;
      name = parts[0];
      northing = parts[1];
      easting = parts[2];
      elevation = parts[3] || '0.000';
      pointCode = parts[4] || '';
    } else if (csvFormatMode === 'P,E,N,Z,D') {
      if (parts.length < 3) continue;
      name = parts[0];
      easting = parts[1];
      northing = parts[2];
      elevation = parts[3] || '0.000';
      pointCode = parts[4] || '';
    } else if (csvFormatMode === 'P,E,N,Z') {
      if (parts.length < 3) continue;
      name = parts[0];
      easting = parts[1];
      northing = parts[2];
      elevation = parts[3] || '0.000';
    } else if (csvFormatMode === 'E,N,Z') {
      easting = parts[0];
      northing = parts[1];
      elevation = parts[2] || '0.000';
    } else {
      // Auto mode
      if (parts.length >= 5) {
        if (!isStrictNumber(parts[1]) && isStrictNumber(parts[2]) && isStrictNumber(parts[3])) {
          name = parts[0];
          pointCode = parts[1];
          easting = parts[2];
          northing = parts[3];
          elevation = parts[4] || '0.000';
        } else if (isStrictNumber(parts[1]) && isStrictNumber(parts[2])) {
          name = parts[0];
          easting = headerSwappedNE ? parts[2] : parts[1];
          northing = headerSwappedNE ? parts[1] : parts[2];
          elevation = parts[3] || '0.000';
          pointCode = parts[4] || '';
        } else {
          continue;
        }
      } else if (parts.length === 3 || parts.length === 4) {
        const columns = readXyzColumns(parts);
        if (!columns) continue;
        name = columns.id || null;
        easting = headerSwappedNE ? columns.northing : columns.easting;
        northing = headerSwappedNE ? columns.easting : columns.northing;
        elevation = columns.elevation ?? '0.000';
        pointCode = columns.code || '';
      } else if (parts.length === 2) {
        if (!isStrictNumber(parts[0]) || !isStrictNumber(parts[1])) continue;
        easting = headerSwappedNE ? parts[1] : parts[0];
        northing = headerSwappedNE ? parts[0] : parts[1];
        elevation = '0.000';
      }
    }

    if (isStrictNumber(easting) && isStrictNumber(northing)) {
      const assignedId = name && String(name).trim() ? String(name).trim() : `P${pointSeq}`;
      pointSeq += 1;
      points.push({
        id: assignedId,
        name: assignedId,
        code: pointCode,
        easting: Number(String(easting).trim()).toFixed(3),
        northing: Number(String(northing).trim()).toFixed(3),
        elevation: normalizeElevation(elevation, '0.000')
      });
    }
  }

  return points;
}

/**
 * Resolve the display label written next to each point in the CAD script.
 */
export function getScriptLabel(pt, index, scriptLabelStyle = 'number') {
  const name = pt.name || pt.id || '';
  if (scriptLabelStyle === 'code') return (pt.code && pt.code.trim()) || name;
  if (scriptLabelStyle === 'nameCode') return pt.code ? `${name} (${pt.code})` : name;
  if (scriptLabelStyle === 'number') {
    const m = String(name).match(/(\d+)$/);
    return m ? m[1] : String(index + 1);
  }
  return name;
}

/**
 * Build an AutoCAD .scr script with _NON object-snap overrides and multi-line _PLINE.
 */
export function buildAutoCadScript(pointsList, options = {}) {
  const {
    includePdmode = true,
    includeTextLabels = true,
    scriptLabelStyle = 'number',
    textHeight = '2.5',
    includePline = true,
    includeZoomExtents = true
  } = options;

  const safeHeight =
    isStrictNumber(String(textHeight ?? '')) && Number(String(textHeight).trim()) > 0
      ? String(textHeight).trim()
      : '2.5';

  let script = '';
  if (includePdmode) {
    script += '; --- AutoCAD Point Setup ---\n';
    script += 'PDMODE 35\n';
    script += 'PDSIZE 1.0\n';
  }

  script += '; --- Generated Survey Coordinates ---\n';
  pointsList.forEach((pt, idx) => {
    script += `_POINT _NON ${pt.easting},${pt.northing},${pt.elevation}\n`;
    if (includeTextLabels) {
      const labelText = getScriptLabel(pt, idx, scriptLabelStyle);
      if (labelText) {
        script += `_-TEXT _NON ${pt.easting},${pt.northing},${pt.elevation} ${safeHeight} 0 ${labelText}\n`;
      }
    }
  });

  if (includePline && pointsList.length >= 3) {
    script += '; --- Closed Boundary Polyline ---\n';
    script += '_PLINE\n';
    pointsList.forEach((pt) => {
      script += `_NON ${pt.easting},${pt.northing}\n`;
    });
    script += '_C\n';
  }

  if (includeZoomExtents) {
    script += '; --- Zoom Extents ---\n';
    script += '_ZOOM _E\n';
  }

  return script;
}

/**
 * Remove duplicate coordinates within Euclidean survey tolerance (default 5 mm),
 * matching detectDuplicateCoordinates.
 */
export function deduplicateSurveyPoints(
  points,
  { keepLoopClosure = false, tolerance = 0.005 } = {}
) {
  if (!Array.isArray(points) || points.length === 0) {
    return { cleaned: [], removed: 0 };
  }

  const keptCoords = [];
  const cleaned = [];
  const lastIdx = points.length - 1;
  const firstE = parseFloat(points[0].easting);
  const firstN = parseFloat(points[0].northing);

  points.forEach((pt, idx) => {
    const e = parseFloat(pt.easting);
    const n = parseFloat(pt.northing);
    if (!Number.isFinite(e) || !Number.isFinite(n)) {
      cleaned.push(pt);
      return;
    }

    if (
      keepLoopClosure &&
      idx === lastIdx &&
      idx > 0 &&
      Number.isFinite(firstE) &&
      Number.isFinite(firstN) &&
      Math.hypot(e - firstE, n - firstN) <= tolerance
    ) {
      cleaned.push(pt);
      return;
    }

    const isDuplicate = keptCoords.some(
      (kept) => Math.hypot(e - kept.e, n - kept.n) <= tolerance
    );
    if (!isDuplicate) {
      keptCoords.push({ e, n });
      cleaned.push(pt);
    }
  });

  return {
    cleaned,
    removed: points.length - cleaned.length
  };
}

/**
 * Parse and transform coordinates between Minna UTM (Clarke 1880) and WGS84 Lat/Lon.
 * Supports 2-col, 3-col, 4-col (including numeric/digit-prefixed Point IDs), and 5-col layouts.
 */
export function parseAndTransformDatum(rawText, datumMode, datumZone) {
  const cleanedRaw = stripBom(rawText);
  if (!cleanedRaw || !cleanedRaw.trim()) {
    return {
      points: [],
      outputText: '',
      error: 'Please enter or upload coordinates to transform.'
    };
  }

  const zone = parseInt(datumZone, 10) || 31;
  const lines = cleanedRaw.trim().split(/\r\n|\r|\n/);
  const converted = [];
  let outText =
    datumMode === 'minnaToWgs'
      ? 'PointID,WGS84_Latitude,WGS84_Longitude,Elevation\n'
      : `PointID,Minna_Easting_Z${zone},Minna_Northing_Z${zone},Elevation\n`;

  let seenFirstNonEmpty = false;
  let pointSeq = 1;
  let parsedCoordRows = 0;
  let rangeRejectedRows = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    const parts = splitSurveyLine(trimmed).filter((p) => p !== '');
    if (parts.length < 2) continue;

    if (!seenFirstNonEmpty) {
      seenFirstNonEmpty = true;
      if (isSurveyHeaderRow(parts)) continue;
    }

    let id = null;
    let col1Str = null;
    let col2Str = null;
    let elevStr = '0.000';

    if (parts.length === 2) {
      if (!isStrictNumber(parts[0]) || !isStrictNumber(parts[1])) continue;
      col1Str = parts[0];
      col2Str = parts[1];
    } else if (parts.length === 3) {
      if (isStrictNumber(parts[0]) && isStrictNumber(parts[1]) && isStrictNumber(parts[2])) {
        col1Str = parts[0];
        col2Str = parts[1];
        elevStr = parts[2];
      } else if (!isStrictNumber(parts[0]) && isStrictNumber(parts[1]) && isStrictNumber(parts[2])) {
        id = parts[0];
        col1Str = parts[1];
        col2Str = parts[2];
      } else {
        continue;
      }
    } else if (parts.length === 4) {
      if (isStrictNumber(parts[1]) && isStrictNumber(parts[2]) && isStrictNumber(parts[3])) {
        id = parts[0];
        col1Str = parts[1];
        col2Str = parts[2];
        elevStr = parts[3];
      } else if (
        isStrictNumber(parts[0]) &&
        isStrictNumber(parts[1]) &&
        isStrictNumber(parts[2]) &&
        !isStrictNumber(parts[3])
      ) {
        col1Str = parts[0];
        col2Str = parts[1];
        elevStr = parts[2];
      } else {
        continue;
      }
    } else {
      // 5+ columns: P,D,E,N,Z or P,E,N,Z,D
      if (!isStrictNumber(parts[1]) && isStrictNumber(parts[2]) && isStrictNumber(parts[3])) {
        id = parts[0];
        col1Str = parts[2];
        col2Str = parts[3];
        elevStr = parts[4] || '0.000';
      } else if (isStrictNumber(parts[1]) && isStrictNumber(parts[2])) {
        id = parts[0];
        col1Str = parts[1];
        col2Str = parts[2];
        elevStr = parts[3] || '0.000';
      } else {
        continue;
      }
    }

    const col1 = Number(String(col1Str).trim());
    const col2 = Number(String(col2Str).trim());
    if (!Number.isFinite(col1) || !Number.isFinite(col2)) continue;

    parsedCoordRows += 1;

    if (datumMode === 'minnaToWgs') {
      if (col1 < 100000 || col1 > 900000 || col2 < 0 || col2 > 10000000) {
        rangeRejectedRows += 1;
        continue;
      }
      const assignedId = id && String(id).trim() ? String(id).trim() : `P${pointSeq}`;
      pointSeq += 1;
      const elev = normalizeElevation(elevStr, '0.000');
      const wgs = minnaUtmToWgs84(col1, col2, zone);
      converted.push({
        id: assignedId,
        lat: wgs.lat.toFixed(7),
        lon: wgs.lon.toFixed(7),
        elevation: elev
      });
      outText += `${assignedId},${wgs.lat.toFixed(7)},${wgs.lon.toFixed(7)},${elev}\n`;
    } else {
      if (Math.abs(col1) > 84 || Math.abs(col2) > 180) {
        rangeRejectedRows += 1;
        continue;
      }
      const assignedId = id && String(id).trim() ? String(id).trim() : `P${pointSeq}`;
      pointSeq += 1;
      const elev = normalizeElevation(elevStr, '0.000');
      const utm = wgs84ToMinnaUtm(col1, col2, zone);
      converted.push({
        id: assignedId,
        easting: utm.easting.toFixed(3),
        northing: utm.northing.toFixed(3),
        elevation: elev
      });
      outText += `${assignedId},${utm.easting.toFixed(3)},${utm.northing.toFixed(3)},${elev}\n`;
    }
  }

  if (converted.length === 0) {
    if (parsedCoordRows > 0 && rangeRejectedRows === parsedCoordRows) {
      return {
        points: [],
        outputText: '',
        error:
          datumMode === 'minnaToWgs'
            ? 'Coordinates look like geographic degrees (Lat/Lon) or are outside valid UTM bounds (E: 100,000–900,000m, N: 0–10,000,000m). Switch conversion direction to WGS84 → Minna UTM.'
            : 'Coordinates are outside valid WGS84 Lat/Lon bounds (Lat: -84° to 84°, Lon: -180° to 180°). Switch conversion direction to Minna UTM → WGS84.'
      };
    }
    return {
      points: [],
      outputText: '',
      error:
        'Could not transform any coordinates. Please check your coordinate format (PointID, Easting/Lat, Northing/Lon).'
    };
  }

  return {
    points: converted,
    outputText: outText,
    error: ''
  };
}
