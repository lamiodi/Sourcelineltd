import React, { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import QRCode from 'qrcode';
import {
  Download,
  Copy,
  Gear,
  CheckCircle,
  Trash,
  FileCode,
  FileText,
  Sparkle,
  Info,
  Eye,
  Globe,
  Plus,
  ArrowsClockwise,
  Warning,
  WarningCircle,
  X,
  Broadcast,
  ClockCountdown,
  WifiSlash,
  Radio
} from '@phosphor-icons/react';
import { API_URL } from '../config';
import SEO from '../components/SEO';
import ShapePlotViewer from '../components/ShapePlotViewer';
import {
  detectDuplicateCoordinates,
  generateDxfFile
} from '../utils/cadastralSurveyUtils';
import {
  MAX_UPLOAD_BYTES,
  buildAutoCadScript,
  buildCsvString,
  deduplicateSurveyPoints,
  detectHeaderLayout,
  parseAndTransformDatum,
  parseAutoCadOrCsv,
  parseCsvForScript,
  splitSurveyLine,
  stripBom
} from '../utils/pointConverterUtils';

const triggerFileDownload = (content, filename, mimeType = 'text/plain;charset=utf-8;') => {
  const blob = new Blob([content], { type: mimeType });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => window.URL.revokeObjectURL(url), 1000);
};

const isGeographicCsvContent = (rawText) => {
  const cleaned = stripBom(rawText || '').trim();
  if (!cleaned) return false;
  const firstLine = cleaned.split(/\r\n|\r|\n/)[0] || '';
  return detectHeaderLayout(splitSurveyLine(firstLine)).isGeographic;
};

const LocalQrCode = ({ value }) => {
  const [qrState, setQrState] = useState({ value: '', dataUrl: '' });

  useEffect(() => {
    let active = true;
    if (!value) {
      return () => { active = false; };
    }
    QRCode.toDataURL(value, { width: 140, margin: 1 })
      .then((url) => {
        if (active) setQrState({ value, dataUrl: url });
      })
      .catch(() => {
        if (active) setQrState({ value, dataUrl: '' });
      });
    return () => { active = false; };
  }, [value]);

  const dataUrl = value && qrState.value === value ? qrState.dataUrl : '';
  if (!dataUrl) return null;
  return (
    <div className="p-2.5 bg-white rounded-xl border border-slate-200 shadow-xs mb-2">
      <img
        src={dataUrl}
        alt="Data Collector QR Code"
        className="w-32 h-32 object-contain"
      />
    </div>
  );
};

// ============================================================================
// SAMPLE DATA
// ============================================================================
const SAMPLE_AUTOCAD_DATA = `                  LWPOLYLINE  Layer: "0"
                            Space: Model space
                   Handle = 1f4
                    Closed
    Constant width    0.0000
              area  6250.0000
         perimeter  320.0000
             at point  X= 905.4063  Y=1219.5800  Z=   0.0000
             at point  X= 855.9905  Y=1282.4933  Z=   0.0000
             at point  X= 816.6697  Y=1251.6084  Z=   0.0000
             at point  X= 866.0855  Y=1188.6952  Z=   0.0000`;

const SAMPLE_CSV_DATA = `PointID,Easting,Northing,Elevation,Code
Pillar1,762517.017,547764.142,64.460,BM
Pillar2,762636.060,547651.161,65.543,PILLAR
Pillar3,762486.991,547443.525,62.398,PILLAR
Pillar4,762517.073,547764.076,63.988,PILLAR`;


// ============================================================================
// MOBILE & DESKTOP FILE UPLOAD CARD COMPONENT
// ============================================================================
const MobileFileUploadCard = ({
  onFileLoaded,
  uploadedFileName,
  onClearFile,
  accept = ".csv,.txt,.scr,.log,.xyz,.dat",
  title = "Upload Survey File",
  subtitle = "Tap to choose file from phone or computer (.csv, .txt, .log, .scr)"
}) => {
  const fileInputRef = useRef(null);

  return (
    <div className="bg-slate-50 border-2 border-dashed border-blue-200/80 hover:border-blue-400 rounded-xl p-3 sm:p-4 transition-colors">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 shadow-2xs">
            <FileText size={22} weight="bold" />
          </div>
          <div>
            <div className="font-bold text-slate-800 text-xs sm:text-sm">{title}</div>
            <div className="text-[11px] text-slate-500">{subtitle}</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {uploadedFileName ? (
            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-1.5 rounded-lg text-xs font-medium w-full sm:w-auto justify-between shadow-2xs">
              <span className="truncate max-w-[170px] sm:max-w-[220px] font-mono flex items-center gap-1.5">
                <CheckCircle size={15} weight="fill" className="text-emerald-600 shrink-0" />
                {uploadedFileName}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onClearFile();
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
                className="p-1 hover:bg-emerald-100 rounded text-slate-500 hover:text-red-600 transition shrink-0 cursor-pointer"
                title="Remove loaded file"
                aria-label="Remove loaded file"
              >
                <X size={14} weight="bold" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current && fileInputRef.current.click()}
              className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              <Plus size={16} weight="bold" />
              <span>Tap to Select File</span>
            </button>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept={accept}
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files[0]) {
                onFileLoaded(e.target.files[0]);
              }
            }}
          />
        </div>
      </div>
    </div>
  );
};


// ============================================================================
// MAIN POINT CONVERTER PAGE
// ============================================================================
const PointConverter = () => {
  const [activeTab, setActiveTab] = useState('toCsv'); // 'toCsv' | 'toScript' | 'datum'

  // --- AutoCAD to DGPS CSV State ---
  const [autoCadInput, setAutoCadInput] = useState('');
  const [prefix, setPrefix] = useState('TOSET');
  const [startNum, setStartNum] = useState(1);
  const [code, setCode] = useState('COL');
  const [defaultElev, setDefaultElev] = useState('0.000');
  const [csvFormat, setCsvFormat] = useState('P,E,N,Z,D');
  const [includeHeader, setIncludeHeader] = useState(true);
  const [csvOutput, setCsvOutput] = useState('');
  const [parsedCsvPoints, setParsedCsvPoints] = useState([]);
  const [viewModeCsv, setViewModeCsv] = useState('text');

  // --- CSV to AutoCAD Script State ---
  const [csvInput, setCsvInput] = useState('');
  const [csvFormatMode, setCsvFormatMode] = useState('auto');
  const [includeTextLabels, setIncludeTextLabels] = useState(true);
  // Point label style written into the CAD script: 'number' | 'name' | 'nameCode' | 'code'
  const [scriptLabelStyle, setScriptLabelStyle] = useState('number');
  const [textHeight, setTextHeight] = useState('2.5');
  const [includePdmode, setIncludePdmode] = useState(true);
  const [includeZoomExtents, setIncludeZoomExtents] = useState(true);
  const [includePline, setIncludePline] = useState(true); // Draw closed boundary in script
  const [scriptOutput, setScriptOutput] = useState('');
  const [parsedScriptPoints, setParsedScriptPoints] = useState([]);
  const [viewModeScript, setViewModeScript] = useState('text');

  // --- Datum Transformation State (Minna <-> WGS84) ---
  const [datumMode, setDatumMode] = useState('minnaToWgs'); // 'minnaToWgs' | 'wgsToMinna'
  const [datumZone, setDatumZone] = useState(31); // 31 (Lagos/West) or 32 (East/Central)
  const [datumInput, setDatumInput] = useState('');
  const [datumOutput, setDatumOutput] = useState('');
  const [datumConvertedPoints, setDatumConvertedPoints] = useState([]);

  // --- Field Data Collector Hub (PDA Drop) State ---
  const [transferInput, setTransferInput] = useState('');
  const [transferFileName, setTransferFileName] = useState('');
  const [transferJobName, setTransferJobName] = useState('');
  const [activeTransfer, setActiveTransfer] = useState(() => {
    try {
      const saved = localStorage.getItem('sourceline_field_transfer_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.expiresAt && Date.now() < parsed.expiresAt) {
          return parsed;
        } else {
          localStorage.removeItem('sourceline_field_transfer_v1');
        }
      }
    } catch {
      // Ignore local storage parse errors
    }
    return null;
  });
  const [transferPoints, setTransferPoints] = useState(() => {
    try {
      const saved = localStorage.getItem('sourceline_field_transfer_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.expiresAt && Date.now() < parsed.expiresAt && parsed.content && !parsed.isGeographic && !isGeographicCsvContent(parsed.content)) {
          return parseAutoCadOrCsv(parsed.content);
        }
      }
    } catch {
      // Ignore parse errors
    }
    return [];
  });
  const [transferCountdown, setTransferCountdown] = useState(0);
  const [lookupPin, setLookupPin] = useState('');
  const [isStagingLoading, setIsStagingLoading] = useState(false);
  const [isFetchingPin, setIsFetchingPin] = useState(false);
  const [wifiOffAcknowledged, setWifiOffAcknowledged] = useState(false);
  const [copiedPin, setCopiedPin] = useState(false);
  const [transferTabSubView, setTransferTabSubView] = useState('upload'); // 'upload' | 'receive'

  // --- Feedback & Error States ---
  const [copiedCsv, setCopiedCsv] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [copiedDatum, setCopiedDatum] = useState(false);
  const [copiedTransfer, setCopiedTransfer] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploadedFileNameScript, setUploadedFileNameScript] = useState('');
  const [uploadedFileNameDatum, setUploadedFileNameDatum] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Live countdown timer for active transfer self-destruct (1-hour auto-purge)
  useEffect(() => {
    if (!activeTransfer || !activeTransfer.expiresAt) {
      setTransferCountdown(0);
      return;
    }

    const updateRemaining = () => {
      const now = Date.now();
      const diffSec = Math.max(0, Math.floor((activeTransfer.expiresAt - now) / 1000));
      setTransferCountdown(diffSec);

      if (diffSec <= 0) {
        setActiveTransfer(null);
        setTransferPoints([]);
        try {
          localStorage.removeItem('sourceline_field_transfer_v1');
        } catch {
          // Ignore removal error
        }
        setErrorMsg('Field transfer expired (1-hour limit reached). Coordinates have been automatically purged from the hub.');
      }
    };

    updateRemaining();
    const interval = setInterval(updateRemaining, 1000);
    return () => clearInterval(interval);
  }, [activeTransfer]);

  // Check URL query parameters for direct QR code scan (?transfer=PIN)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const pinParam = params.get('transfer');
      if (pinParam) {
        setActiveTab('fieldTransfer');
        setTransferTabSubView('receive');
        setLookupPin(pinParam);
        handleLookupTransferByPin(pinParam);
      }
    } catch {
      // Ignore URL parse error
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const formatCountdown = (totalSeconds) => {
    if (totalSeconds <= 0) return '00:00 (Expired)';
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins}m ${secs < 10 ? '0' : ''}${secs}s`;
  };

  const handleCreateFieldTransfer = async (overrideContent, overridePoints, overrideName, isGeographicOverride) => {
    setErrorMsg('');
    const raw = typeof overrideContent === 'string' ? overrideContent : transferInput;
    if (!raw || !raw.trim()) {
      setErrorMsg('Please select a CSV file or paste survey coordinates to stage for your Data Collector.');
      return;
    }

    const isGeographic = Boolean(isGeographicOverride) || isGeographicCsvContent(raw);
    const pts =
      overridePoints && overridePoints.length > 0
        ? overridePoints
        : isGeographic
        ? []
        : parseAutoCadOrCsv(raw, { prefix, startNum, code, defaultElev });

    if (pts.length === 0 && !isGeographic) {
      setErrorMsg('No valid survey coordinates were found in the staged content. Check your CSV format before staging.');
      return;
    }

    const count = overridePoints && overridePoints.length > 0 ? overridePoints.length : pts.length;
    const finalFilename = overrideName || transferFileName || 'Survey_Field_Points.csv';
    const cleanFilename = finalFilename.toLowerCase().endsWith('.csv') ? finalFilename : `${finalFilename}.csv`;

    setIsStagingLoading(true);

    try {
      const res = await fetch(`${API_URL}/field-transfer/upload`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: cleanFilename,
          content: raw.trim(),
          pointCount: count,
          jobName: transferJobName || 'Survey Field Job',
          ttlMinutes: 60
        })
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setErrorMsg(errData.error || `Failed to stage file on field transfer hub (HTTP ${res.status}).`);
        return;
      }

      const serverJob = await res.json();
      const now = Date.now();
      const stagedPackage = {
        id: serverJob.id,
        code: serverJob.code,
        displayCode: serverJob.displayCode || `${serverJob.code.slice(0, 3)}-${serverJob.code.slice(3)}`,
        deleteToken: serverJob.deleteToken || null,
        isGeographic,
        filename: serverJob.filename || cleanFilename,
        content: raw.trim(),
        pointCount: serverJob.pointCount ?? count,
        fileSize: serverJob.fileSize ?? new Blob([raw.trim()]).size,
        jobName: transferJobName || 'Survey Field Job',
        createdAt: serverJob.createdAt || now,
        expiresAt: serverJob.expiresAt || (now + 60 * 60 * 1000)
      };

      setActiveTransfer(stagedPackage);
      setTransferPoints(isGeographic ? [] : pts);
      try {
        localStorage.setItem('sourceline_field_transfer_v1', JSON.stringify(stagedPackage));
      } catch {
        // Ignore local storage error
      }

      setWifiOffAcknowledged(false);
      setSuccessMsg(`Survey points staged! Transfer PIN: ${stagedPackage.displayCode}. Auto-deletes in 60 minutes.`);
    } catch {
      setErrorMsg('Cannot reach the Field Transfer Hub server. Check your internet/hotspot connection and try again.');
    } finally {
      setIsStagingLoading(false);
    }
  };

  const handleLookupTransferByPin = async (pinOverride) => {
    const rawPin = pinOverride || lookupPin;
    const cleanPin = String(rawPin).replace(/[^a-zA-Z0-9]/g, '').trim();
    if (!cleanPin) {
      setErrorMsg('Please enter a valid 6-digit Transfer PIN.');
      return;
    }

    setIsFetchingPin(true);
    setErrorMsg('');

    // Check local storage first (same-device quick retrieve)
    try {
      const saved = localStorage.getItem('sourceline_field_transfer_v1');
      if (saved) {
        const localObj = JSON.parse(saved);
        if (localObj.code === cleanPin && localObj.expiresAt > Date.now()) {
          const isGeo = Boolean(localObj.isGeographic) || isGeographicCsvContent(localObj.content);
          setActiveTransfer({ ...localObj, isGeographic: isGeo });
          setTransferPoints(isGeo ? [] : parseAutoCadOrCsv(localObj.content, { prefix, startNum, code, defaultElev }));
          setIsFetchingPin(false);
          setSuccessMsg(`Retrieved file "${localObj.filename}" with ${localObj.pointCount} points!`);
          return;
        }
      }
    } catch {
      // Ignore local storage parse error
    }

    try {
      const res = await fetch(`${API_URL}/field-transfer/${cleanPin}`);
      if (res.ok) {
        const data = await res.json();
        const isGeo = isGeographicCsvContent(data.content);
        setActiveTransfer({ ...data, isGeographic: isGeo });
        setTransferPoints(isGeo ? [] : parseAutoCadOrCsv(data.content, { prefix, startNum, code, defaultElev }));
        setSuccessMsg(`Retrieved file "${data.filename}" with ${data.pointCount} points!`);
      } else {
        const errData = await res.json().catch(() => ({}));
        setErrorMsg(errData.error || 'Transfer PIN not found or file has already expired (1-hour limit reached).');
      }
    } catch {
      setErrorMsg('Failed to connect to field transfer hub. Ensure network/hotspot connectivity.');
    } finally {
      setIsFetchingPin(false);
    }
  };

  const handlePurgeTransfer = async () => {
    if (!activeTransfer) return;
    const codeToDel = activeTransfer.code;
    const token = activeTransfer.deleteToken;
    if (token) {
      try {
        await fetch(`${API_URL}/field-transfer/${codeToDel}`, {
          method: 'DELETE',
          headers: { 'x-delete-token': token }
        });
      } catch {
        // Ignore delete fetch error
      }
    }
    setActiveTransfer(null);
    setTransferPoints([]);
    setTransferInput('');
    setTransferFileName('');
    try {
      localStorage.removeItem('sourceline_field_transfer_v1');
    } catch {
      // Ignore local storage error
    }
    setSuccessMsg(
      token
        ? 'Transfer package permanently deleted from field hub.'
        : 'Cleared received transfer view on this device.'
    );
  };

  const handleDownloadTransferredCsv = () => {
    if (!activeTransfer || !activeTransfer.content) return;
    triggerFileDownload(activeTransfer.content, activeTransfer.filename, 'text/csv;charset=utf-8;');
    setSuccessMsg(`Downloaded "${activeTransfer.filename}" to Data Collector! Remember to TURN OFF PDA Wi-Fi now.`);
  };

  const handleStageFromOtherTab = (content, points, defaultName, isGeographic = false) => {
    if (!content) return;
    setTransferInput(content);
    setTransferFileName(defaultName || 'Survey_Field_Points.csv');
    setTransferPoints(isGeographic ? [] : (points || []));
    setActiveTab('fieldTransfer');
    setTransferTabSubView('upload');
    handleCreateFieldTransfer(content, points, defaultName, isGeographic);
  };

  // Auto-dismiss temporary feedback messages after 6 seconds
  useEffect(() => {
    if (!errorMsg && !successMsg) return;
    const timer = setTimeout(() => {
      setErrorMsg('');
      setSuccessMsg('');
    }, 6000);
    return () => clearTimeout(timer);
  }, [errorMsg, successMsg]);

  // Tab change handler that resets temporary notices
  const handleTabChange = (newTab) => {
    setActiveTab(newTab);
    setErrorMsg('');
    setSuccessMsg('');
  };

  // --- Auto-Detect Duplicate Coordinates State ---
  const csvDuplicates = useMemo(() => detectDuplicateCoordinates(parsedCsvPoints), [parsedCsvPoints]);
  const scriptDuplicates = useMemo(() => detectDuplicateCoordinates(parsedScriptPoints), [parsedScriptPoints]);

  // Helper: File Upload Handler for Mobile & Desktop (with 5 MB client-side guard)
  const handleFileUpload = (file, targetSetter, fileNameSetter, autoProcessCallback) => {
    if (!file) return;
    setErrorMsg('');
    if (file.size > MAX_UPLOAD_BYTES) {
      setErrorMsg(
        `File "${file.name}" (${(file.size / (1024 * 1024)).toFixed(1)} MB) exceeds the 5 MB survey text limit.`
      );
      return;
    }
    if (fileNameSetter) {
      fileNameSetter(file.name);
    } else {
      setUploadedFileName(file.name);
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target.result;
      targetSetter(text);
      setSuccessMsg(`Loaded file "${file.name}" (${(file.size / 1024).toFixed(1)} KB) successfully.`);
      if (autoProcessCallback) {
        autoProcessCallback(text);
      }
    };
    reader.onerror = () => {
      setErrorMsg(`Failed to read file "${file.name}". Please ensure it is a valid text/csv survey file.`);
    };
    reader.readAsText(file);
  };

  // --- Parser logic for AutoCAD or CSV to DGPS CSV ---
  const handleGenerateCsv = (inputOverride) => {
    setErrorMsg('');
    const raw = typeof inputOverride === 'string' ? inputOverride : autoCadInput;
    if (!raw || !raw.trim()) {
      setCsvOutput('');
      setParsedCsvPoints([]);
      setErrorMsg('Please paste AutoCAD text, CSV coordinates, or upload a survey file first.');
      return;
    }

    const points = parseAutoCadOrCsv(raw, { prefix, startNum, code, defaultElev });
    if (points.length === 0) {
      setErrorMsg('No valid coordinates found in input. Ensure coordinates contain "X=... Y=..." or numbers formatted as Easting and Northing.');
      return;
    }

    setParsedCsvPoints(points);
    setCsvOutput(buildCsvString(points, csvFormat, includeHeader));
    setSuccessMsg(`Successfully converted ${points.length} point${points.length > 1 ? 's' : ''} and plotted 2D geometry!`);
  };

  // Rebuild Tab 1 CSV output live when format or header toggle changes
  useEffect(() => {
    if (parsedCsvPoints.length > 0) {
      setCsvOutput(buildCsvString(parsedCsvPoints, csvFormat, includeHeader));
    }
  }, [parsedCsvPoints, csvFormat, includeHeader]);

  // Remove duplicate coordinates from AutoCAD-converted points (5 mm survey tolerance)
  const handleRemoveCsvDuplicates = (keepLoopClosure = false) => {
    if (parsedCsvPoints.length === 0) return;
    const { cleaned, removed } = deduplicateSurveyPoints(parsedCsvPoints, { keepLoopClosure });
    setParsedCsvPoints(cleaned);
    setCsvOutput(buildCsvString(cleaned, csvFormat, includeHeader));
    if (removed > 0) {
      setSuccessMsg(`Removed ${removed} duplicate coordinate point${removed > 1 ? 's' : ''}${keepLoopClosure ? ' (preserved boundary closure point)' : ''}.`);
    } else {
      setSuccessMsg('No redundant duplicate points found to remove.');
    }
  };

  const downloadCsv = () => {
    if (!csvOutput) return;
    triggerFileDownload(
      csvOutput,
      `Converted_Points_${new Date().toISOString().split('T')[0]}.csv`,
      'text/csv;charset=utf-8;'
    );
  };

  const downloadDxfAutoCad = () => {
    if (parsedCsvPoints.length === 0) return;
    const dxfContent = generateDxfFile(parsedCsvPoints, { closeLoop: true });
    triggerFileDownload(
      dxfContent,
      `Survey_Drawing_${new Date().toISOString().split('T')[0]}.dxf`,
      'application/dxf;charset=utf-8;'
    );
  };

  // --- Parser logic for CSV to AutoCAD Script ---
  const handleGenerateScript = (inputOverride) => {
    setErrorMsg('');
    const raw = typeof inputOverride === 'string' ? inputOverride : csvInput;
    if (!raw || !raw.trim()) {
      setScriptOutput('');
      setParsedScriptPoints([]);
      setErrorMsg('Please paste CSV survey points or upload a file first.');
      return;
    }

    const points = parseCsvForScript(raw, csvFormatMode);
    if (points.length === 0) {
      setErrorMsg('Could not parse any valid coordinate rows from your CSV input. Please check column mapping and verify rows have numeric coordinates.');
      return;
    }

    setParsedScriptPoints(points);
    setScriptOutput(
      buildAutoCadScript(points, {
        includePdmode,
        includeTextLabels,
        scriptLabelStyle,
        textHeight,
        includePline,
        includeZoomExtents
      })
    );
    setSuccessMsg(`Successfully generated AutoCAD Script (.scr) with ${points.length} point${points.length > 1 ? 's' : ''}!`);
  };

  // Re-parse Tab 2 CSV live when column mapping changes after generation
  useEffect(() => {
    if (!csvInput.trim() || parsedScriptPoints.length === 0) return;
    const points = parseCsvForScript(csvInput, csvFormatMode);
    if (points.length > 0) {
      setParsedScriptPoints(points);
      setScriptOutput(
        buildAutoCadScript(points, {
          includePdmode,
          includeTextLabels,
          scriptLabelStyle,
          textHeight,
          includePline,
          includeZoomExtents
        })
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [csvFormatMode]);

  // Rebuild the script live when label or drawing options change
  useEffect(() => {
    if (parsedScriptPoints.length > 0) {
      setScriptOutput(
        buildAutoCadScript(parsedScriptPoints, {
          includePdmode,
          includeTextLabels,
          scriptLabelStyle,
          textHeight,
          includePline,
          includeZoomExtents
        })
      );
    }
  }, [parsedScriptPoints, includeTextLabels, scriptLabelStyle, textHeight, includePdmode, includePline, includeZoomExtents]);

  // Remove duplicate coordinates from CSV-converted script points (5 mm survey tolerance)
  const handleRemoveScriptDuplicates = (keepLoopClosure = false) => {
    if (parsedScriptPoints.length === 0) return;
    const { cleaned, removed } = deduplicateSurveyPoints(parsedScriptPoints, { keepLoopClosure });
    setParsedScriptPoints(cleaned);
    setScriptOutput(
      buildAutoCadScript(cleaned, {
        includePdmode,
        includeTextLabels,
        scriptLabelStyle,
        textHeight,
        includePline,
        includeZoomExtents
      })
    );
    if (removed > 0) {
      setSuccessMsg(`Removed ${removed} duplicate coordinate point${removed > 1 ? 's' : ''}${keepLoopClosure ? ' (preserved boundary closure point)' : ''}.`);
    } else {
      setSuccessMsg('No redundant duplicate points found to remove.');
    }
  };

  const downloadScript = () => {
    if (!scriptOutput) return;
    triggerFileDownload(
      scriptOutput,
      `AutoCAD_Points_${new Date().toISOString().split('T')[0]}.scr`,
      'text/plain;charset=utf-8;'
    );
  };

  // --- Datum Transformation Logic (Minna <-> WGS84) ---
  const handleConvertDatum = (inputOverride) => {
    setErrorMsg('');
    const raw = typeof inputOverride === 'string' ? inputOverride : datumInput;
    const result = parseAndTransformDatum(raw, datumMode, datumZone);
    if (result.error) {
      setDatumOutput('');
      setDatumConvertedPoints([]);
      setErrorMsg(result.error);
      return;
    }

    setDatumConvertedPoints(result.points);
    setDatumOutput(result.outputText);
    setSuccessMsg(`Successfully transformed ${result.points.length} coordinate point${result.points.length > 1 ? 's' : ''}!`);
  };

  // Re-run datum transformation live when mode or UTM zone changes (if input was already transformed)
  useEffect(() => {
    if (!datumInput.trim() || datumConvertedPoints.length === 0) return;
    const result = parseAndTransformDatum(datumInput, datumMode, datumZone);
    if (result.error) {
      setDatumOutput('');
      setDatumConvertedPoints([]);
      setErrorMsg(result.error);
    } else {
      setErrorMsg('');
      setDatumConvertedPoints(result.points);
      setDatumOutput(result.outputText);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datumMode, datumZone]);

  // Debounce Tab 4 textarea preview parsing
  useEffect(() => {
    if (activeTab !== 'fieldTransfer' || transferTabSubView !== 'upload') return;
    const timer = setTimeout(() => {
      if (!transferInput.trim() || isGeographicCsvContent(transferInput)) {
        if (!activeTransfer) setTransferPoints([]);
        return;
      }
      setTransferPoints(parseAutoCadOrCsv(transferInput, { prefix, startNum, code, defaultElev }));
    }, 200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transferInput, activeTab, transferTabSubView]);

  const copyToClipboard = async (text, setCopiedState) => {
    if (!text) return;
    let copied = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setCopiedState(true);
      setTimeout(() => setCopiedState(false), 2000);
    } else {
      setErrorMsg('Clipboard access is blocked in this browser. Please select the text and copy manually.');
    }
  };

  return (
    <div className="pt-28 pb-20 bg-slate-50 min-h-screen">
      <SEO />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header Section */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200/60 text-blue-700 text-xs font-semibold mb-4 shadow-sm">
            <Sparkle weight="fill" className="text-blue-600" />
            Professional Surveying Precision Suite
          </div>
          <motion.h1 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl md:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight mb-3"
          >
            Survey Point Converter & CAD Suite
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-base md:text-lg text-slate-600 max-w-2xl mx-auto"
          >
            Convert between AutoCAD, DGPS CSV, and Script formats with instant 2D geometric shape preview, DXF CAD export, and Minna/WGS84 datum transformation.
          </motion.p>
        </div>

        {/* Custom Navigation Tabs */}
        <div className="flex justify-center mb-8 px-2 sm:px-0">
          <div
            role="tablist"
            aria-label="Point Converter Tools"
            className="bg-white rounded-2xl p-1.5 shadow-sm border border-slate-200 w-full max-w-4xl grid grid-cols-2 lg:grid-cols-4 gap-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'toCsv'}
              onClick={() => handleTabChange('toCsv')}
              className={`w-full min-h-[44px] py-2.5 px-3 rounded-xl font-semibold text-xs sm:text-sm transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === 'toCsv' 
                  ? 'bg-blue-600 text-white shadow-md' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <FileText weight={activeTab === 'toCsv' ? 'fill' : 'regular'} size={18} />
              <span>AutoCAD / CSV</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'toScript'}
              onClick={() => handleTabChange('toScript')}
              className={`w-full min-h-[44px] py-2.5 px-3 rounded-xl font-semibold text-xs sm:text-sm transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === 'toScript' 
                  ? 'bg-blue-600 text-white shadow-md' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <FileCode weight={activeTab === 'toScript' ? 'fill' : 'regular'} size={18} />
              <span>CSV to Script</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'datum'}
              onClick={() => handleTabChange('datum')}
              className={`w-full min-h-[44px] py-2.5 px-3 rounded-xl font-semibold text-xs sm:text-sm transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === 'datum' 
                  ? 'bg-blue-600 text-white shadow-md' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Globe weight={activeTab === 'datum' ? 'fill' : 'regular'} size={18} />
              <span>Minna ↔ WGS84</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'fieldTransfer'}
              onClick={() => handleTabChange('fieldTransfer')}
              className={`w-full min-h-[44px] py-2.5 px-3 rounded-xl font-semibold text-xs sm:text-sm transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer relative ${
                activeTab === 'fieldTransfer' 
                  ? 'bg-purple-600 text-white shadow-md' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Broadcast weight={activeTab === 'fieldTransfer' ? 'fill' : 'regular'} size={18} />
              <span>Field Drop (1-Hr)</span>
              {activeTransfer && (
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 absolute top-2 right-2 border-2 border-white shadow-xs" title="File Staged on Hub" />
              )}
            </button>
          </div>
        </div>

        {/* Responsive Feedback Alerts (Error / Success) */}
        <AnimatePresence>
          {(errorMsg || successMsg) && (
            <motion.div
              key="feedback-alert"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="max-w-4xl mx-auto mb-6 px-2 sm:px-0 space-y-2"
            >
              {errorMsg && (
                <div
                  role="alert"
                  className="p-3.5 sm:p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs sm:text-sm flex items-start justify-between gap-3 shadow-xs"
                >
                  <div className="flex items-start gap-2.5">
                    <WarningCircle size={20} weight="fill" className="text-red-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold">Input Error: </span>
                      <span className="leading-relaxed">{errorMsg}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setErrorMsg('')}
                    className="p-1 text-red-500 hover:text-red-700 hover:bg-red-100 rounded transition shrink-0 cursor-pointer"
                    aria-label="Dismiss error"
                  >
                    <X size={16} />
                  </button>
                </div>
              )}
              {successMsg && (
                <div
                  role="status"
                  aria-live="polite"
                  className="p-3.5 sm:p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs sm:text-sm flex items-start justify-between gap-3 shadow-xs"
                >
                  <div className="flex items-start gap-2.5">
                    <CheckCircle size={20} weight="fill" className="text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold">Success: </span>
                      <span className="leading-relaxed">{successMsg}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSuccessMsg('')}
                    className="p-1 text-emerald-500 hover:text-emerald-700 hover:bg-emerald-100 rounded transition shrink-0 cursor-pointer"
                    aria-label="Dismiss message"
                  >
                    <X size={16} />
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ========================================================================= */}
        {/* TAB 1: AutoCAD to DGPS CSV */}
        {/* ========================================================================= */}
        {activeTab === 'toCsv' && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-8"
          >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Input Column */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
                <div className="p-5 border-b border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-600 text-white font-bold text-xs">1</span>
                    <div>
                      <h2 className="text-base font-bold text-slate-800">AutoCAD or CSV Points</h2>
                      <p className="text-[11px] text-slate-500">Paste text, drop, or tap to upload from phone or PC</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        setAutoCadInput(SAMPLE_AUTOCAD_DATA);
                        setUploadedFileName('AutoCAD_Sample.txt');
                        handleGenerateCsv(SAMPLE_AUTOCAD_DATA);
                      }}
                      className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors border border-blue-200 cursor-pointer"
                      title="Load realistic AutoCAD points"
                    >
                      AutoCAD Sample
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAutoCadInput(SAMPLE_CSV_DATA);
                        setUploadedFileName('Pillar_Survey_Sample.csv');
                        handleGenerateCsv(SAMPLE_CSV_DATA);
                      }}
                      className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors border border-emerald-200 cursor-pointer"
                      title="Load realistic CSV pillar survey data"
                    >
                      CSV Sample
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAutoCadInput('');
                        setCsvOutput('');
                        setParsedCsvPoints([]);
                        setUploadedFileName('');
                      }}
                      className="text-xs font-semibold p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors border border-transparent hover:border-red-200 cursor-pointer"
                      title="Clear input"
                    >
                      <Trash size={16} />
                    </button>
                  </div>
                </div>

                <div className="p-4 sm:p-6 flex-grow flex flex-col space-y-4">
                  {/* Settings Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50/80 p-3.5 rounded-xl border border-slate-100">
                    <div>
                      <label htmlFor="csv-prefix" className="block text-xs font-semibold text-slate-600 mb-1">Prefix</label>
                      <input 
                        id="csv-prefix"
                        type="text" 
                        value={prefix} 
                        onChange={(e) => setPrefix(e.target.value)}
                        placeholder="e.g. TOSET"
                        className="w-full text-xs font-medium border-slate-200 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 p-2 border bg-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="csv-start-num" className="block text-xs font-semibold text-slate-600 mb-1">Start Num</label>
                      <input 
                        id="csv-start-num"
                        type="number" 
                        value={startNum} 
                        onChange={(e) => setStartNum(e.target.value)}
                        min="1"
                        className="w-full text-xs font-medium border-slate-200 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 p-2 border bg-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="csv-feature-code" className="block text-xs font-semibold text-slate-600 mb-1">Feature Code</label>
                      <input 
                        id="csv-feature-code"
                        type="text" 
                        value={code} 
                        onChange={(e) => setCode(e.target.value)}
                        placeholder="e.g. COL"
                        className="w-full text-xs font-medium border-slate-200 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 p-2 border bg-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="csv-default-elev" className="block text-xs font-semibold text-slate-600 mb-1">Default Elev (Z)</label>
                      <input 
                        id="csv-default-elev"
                        type="text" 
                        value={defaultElev} 
                        onChange={(e) => setDefaultElev(e.target.value)}
                        placeholder="e.g. 0.000"
                        className="w-full text-xs font-medium border-slate-200 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 p-2 border bg-white"
                      />
                    </div>
                  </div>

                  {/* Format & Header Settings */}
                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 pt-1">
                    <div className="flex items-center gap-2">
                      <label htmlFor="csv-dgps-format" className="font-semibold text-slate-700">DGPS Format:</label>
                      <select
                        id="csv-dgps-format"
                        value={csvFormat}
                        onChange={(e) => setCsvFormat(e.target.value)}
                        className="border border-slate-200 rounded-md p-1.5 text-xs bg-white focus:ring-blue-500 focus:border-blue-500 font-medium"
                      >
                        <option value="P,E,N,Z,D">Point, Easting, Northing, Elev, Code (P,E,N,Z,D)</option>
                        <option value="P,N,E,Z,D">Point, Northing, Easting, Elev, Code (P,N,E,Z,D)</option>
                        <option value="P,D,E,N,Z">Point, Code, Easting, Northing, Elev (P,D,E,N,Z)</option>
                        <option value="P,E,N,Z">PointID, X, Y, Z</option>
                        <option value="E,N,Z">X, Y, Z only</option>
                      </select>
                    </div>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={includeHeader}
                        onChange={(e) => setIncludeHeader(e.target.checked)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      Include CSV Header
                    </label>
                  </div>

                  {/* Mobile & Desktop File Upload Card */}
                  <MobileFileUploadCard
                    title="Upload Survey File (Mobile & Desktop)"
                    subtitle="Tap to browse phone files or drag & drop (.csv, .txt, .log, .scr)"
                    uploadedFileName={uploadedFileName}
                    onFileLoaded={(file) => handleFileUpload(file, setAutoCadInput, setUploadedFileName, (text) => handleGenerateCsv(text))}
                    onClearFile={() => {
                      setUploadedFileName('');
                      setAutoCadInput('');
                      setParsedCsvPoints([]);
                      setCsvOutput('');
                    }}
                    accept=".csv,.txt,.log,.scr,.xyz,.dat"
                  />

                  {/* Textarea for manual paste / edit */}
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                        handleFileUpload(e.dataTransfer.files[0], setAutoCadInput, setUploadedFileName, (text) => handleGenerateCsv(text));
                      }
                    }}
                    className="relative flex-grow flex flex-col"
                  >
                    <label htmlFor="autocad-csv-input" className="text-xs font-semibold text-slate-600 mb-1.5">
                      Or Paste AutoCAD Command Line / CSV Text:
                      <span className="block font-normal text-slate-400 mt-0.5">
                        Import X, Y, Z or PointID, X, Y, Z. X → Easting, Y → Northing, Z → Elevation; column order is preserved.
                      </span>
                    </label>
                    <textarea
                      id="autocad-csv-input"
                      className="w-full flex-grow min-h-[220px] p-4 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono text-xs leading-relaxed resize-none text-slate-800 placeholder-slate-400 bg-white"
                      placeholder={`Paste coordinates from AutoCAD command line, LIST, or CSV file...\n\nExample 1 (AutoCAD):\n  at point  X= 905.4063  Y=1219.5800  Z=   0.0000\n  at point  X= 855.9905  Y=1282.4933  Z=   0.0000\n\nExample 2 (CSV):\n  Pillar1, 762517.017, 547764.142, 64.460, BM\n  Pillar2, 762636.060, 547651.161, 65.543, PILLAR`}
                      value={autoCadInput}
                      onChange={(e) => setAutoCadInput(e.target.value)}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleGenerateCsv()}
                    className="w-full min-h-[48px] bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold py-3 px-4 rounded-xl transition duration-150 flex items-center justify-center gap-2 shadow-sm text-xs sm:text-sm cursor-pointer"
                  >
                    <Gear weight="bold" size={18} /> Convert to DGPS CSV & Preview 2D Plot
                  </button>
                </div>
              </div>

              {/* Output Column */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
                <div className="p-5 border-b border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-emerald-600 text-white font-bold text-xs">2</span>
                    <h2 className="text-base font-bold text-slate-800">DGPS CSV Data</h2>
                  </div>
                  {parsedCsvPoints.length > 0 && (
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {csvDuplicates.hasDuplicates ? (
                        <span className="text-xs font-semibold px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-300 rounded-full flex items-center gap-1 shadow-2xs">
                          <Warning size={13} weight="fill" className="text-amber-600" />
                          {csvDuplicates.groups.length} Duplicate Location{csvDuplicates.groups.length > 1 ? 's' : ''}
                        </span>
                      ) : (
                        <span className="text-xs font-semibold px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full flex items-center gap-1">
                          <CheckCircle weight="fill" size={13} /> {parsedCsvPoints.length} Points (Unique)
                        </span>
                      )}
                      <div className="inline-flex rounded-md border border-slate-200 p-0.5 bg-white text-xs">
                        <button
                          type="button"
                          aria-pressed={viewModeCsv === 'text'}
                          onClick={() => setViewModeCsv('text')}
                          className={`px-2.5 py-1 rounded font-medium ${viewModeCsv === 'text' ? 'bg-slate-800 text-white' : 'text-slate-600 hover:text-slate-900'}`}
                        >
                          Raw CSV
                        </button>
                        <button
                          type="button"
                          aria-pressed={viewModeCsv === 'table'}
                          onClick={() => setViewModeCsv('table')}
                          className={`px-2.5 py-1 rounded font-medium ${viewModeCsv === 'table' ? 'bg-slate-800 text-white' : 'text-slate-600 hover:text-slate-900'}`}
                        >
                          Table
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-6 flex-grow flex flex-col justify-between">
                  <div className="mb-4 rounded-lg border border-sky-200 bg-sky-50 p-3 text-xs text-sky-950">
                    <strong>X → Easting · Y → Northing · Z → Elevation</strong>
                    <p className="mt-1">Coordinates retain their imported order. The coordinate system and geographic position have not been verified.</p>
                  </div>

                  {/* Auto-Detect Duplicate Coordinates Warning Banner */}
                  {csvDuplicates.hasDuplicates && (
                    <div className="mb-4 p-3.5 rounded-xl bg-amber-50/90 border border-amber-200 text-amber-900 text-xs shadow-xs">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5">
                          <Warning size={18} className="text-amber-600 shrink-0 mt-0.5" weight="fill" />
                          <div>
                            <div className="font-bold text-slate-900 flex flex-wrap items-center gap-2">
                              <span>Auto-Detected {csvDuplicates.groups.length} Duplicate Coordinate Location{csvDuplicates.groups.length > 1 ? 's' : ''} ({csvDuplicates.duplicateCount} points total)</span>
                              {csvDuplicates.loopClosureGroup ? (
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-semibold border border-blue-200">
                                  Traverse Loop Closure
                                </span>
                              ) : (
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold border border-amber-200">
                                  Redundant Points
                                </span>
                              )}
                            </div>
                            <p className="text-slate-600 mt-1 leading-relaxed text-[11px]">
                              {csvDuplicates.loopClosureGroup && csvDuplicates.groups.length === 1
                                ? `Traverse loop closure detected: Start point (${csvDuplicates.loopClosureGroup.items[0].point.id}) matches end point (${csvDuplicates.loopClosureGroup.items[1].point.id}) to close the polygon.`
                                : `Survey coordinates match within standard 5mm tolerance. You can clean redundant duplicates or keep closing point.`}
                            </p>
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              {csvDuplicates.groups.map((grp, gIdx) => (
                                <span key={gIdx} className="inline-flex items-center gap-1 px-2 py-1 bg-white border border-amber-200 rounded-md text-[11px] font-mono text-slate-700 shadow-2xs">
                                  <span className="font-bold text-amber-800">{grp.pointNames}:</span>
                                  <span>{grp.coordKey}</span>
                                  {grp.isLoopClosure && <span className="text-blue-600 font-semibold text-[10px]">(Closure)</span>}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap sm:flex-col gap-1.5 shrink-0 sm:self-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveCsvDuplicates(false)}
                            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white font-bold rounded-lg text-xs transition shadow-xs flex items-center justify-center gap-1"
                            title="Remove all duplicate coordinates, keeping only the first occurrence"
                          >
                            <Trash size={14} /> Remove Duplicates
                          </button>
                          {csvDuplicates.loopClosureGroup && (
                            <button
                              type="button"
                              onClick={() => handleRemoveCsvDuplicates(true)}
                              className="px-3 py-1.5 bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 font-semibold rounded-lg text-xs transition shadow-xs flex items-center justify-center gap-1"
                              title="Remove redundant points but preserve the starting point at the end of the survey"
                            >
                              Keep Loop Closure
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {viewModeCsv === 'text' ? (
                    <textarea
                      readOnly
                      className="w-full flex-grow min-h-[300px] p-4 border border-slate-200 rounded-xl bg-slate-50/50 font-mono text-xs leading-relaxed resize-none text-slate-800"
                      placeholder="Converted CSV points will appear here ready to download or copy..."
                      value={csvOutput}
                    />
                  ) : (
                    <div className="w-full flex-grow min-h-[300px] border border-slate-200 rounded-xl overflow-auto max-h-[360px] bg-white">
                      <table className="min-w-full text-xs text-left">
                        <thead className="bg-slate-100 text-slate-700 sticky top-0 border-b border-slate-200 font-bold">
                          <tr>
                            <th className="px-3 py-2">Point ID</th>
                            <th className="px-3 py-2">Code</th>
                            <th className="px-3 py-2">Easting (X)</th>
                            <th className="px-3 py-2">Northing (Y)</th>
                            <th className="px-3 py-2">Elevation (Z)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-mono">
                          {parsedCsvPoints.map((pt, i) => {
                            const isDup = csvDuplicates.duplicateIndices.has(i);
                            const isClosure = csvDuplicates.loopClosureGroup &&
                              (i === 0 || i === parsedCsvPoints.length - 1) &&
                              csvDuplicates.loopClosureGroup.items.some((it) => it.index === i);

                            return (
                              <tr
                                key={i}
                                className={
                                  isDup
                                    ? isClosure
                                      ? 'bg-blue-50/70 font-mono hover:bg-blue-100/60 border-l-2 border-l-blue-500'
                                      : 'bg-amber-50/70 font-mono hover:bg-amber-100/70 border-l-2 border-l-amber-500'
                                    : 'hover:bg-slate-50 font-mono'
                                }
                              >
                                <td className="px-3 py-1.5 font-bold text-blue-700 flex items-center gap-1.5">
                                  {pt.id}
                                  {isDup && (
                                    <span
                                      className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded border ${
                                        isClosure
                                          ? 'bg-blue-100 text-blue-800 border-blue-200'
                                          : 'bg-amber-200 text-amber-900 border-amber-300'
                                      }`}
                                    >
                                      {isClosure ? 'LOOP CLOSE' : 'DUPLICATE'}
                                    </span>
                                  )}
                                </td>
                                <td className="px-3 py-1.5 text-slate-600">{pt.code}</td>
                                <td className="px-3 py-1.5 text-slate-800 font-semibold">{pt.easting}</td>
                                <td className="px-3 py-1.5 text-slate-800 font-semibold">{pt.northing}</td>
                                <td className="px-3 py-1.5 text-slate-600">{pt.elevation}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 sm:gap-3 mt-4">
                    <button
                      type="button"
                      onClick={() => copyToClipboard(csvOutput, setCopiedCsv)}
                      disabled={!csvOutput}
                      className={`w-full sm:flex-1 min-h-[44px] font-semibold py-2.5 px-3 rounded-xl transition duration-150 flex items-center justify-center gap-2 border text-xs sm:text-sm ${
                        !csvOutput
                          ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                          : 'bg-white border-slate-300 hover:bg-slate-50 active:bg-slate-100 text-slate-700 shadow-sm cursor-pointer'
                      }`}
                    >
                      {copiedCsv ? <CheckCircle className="text-emerald-600" weight="fill" size={18} /> : <Copy weight="bold" size={18} />}
                      {copiedCsv ? 'Copied CSV!' : 'Copy Text'}
                    </button>
                    <button
                      type="button"
                      onClick={downloadCsv}
                      disabled={!csvOutput}
                      className={`w-full sm:flex-1 min-h-[44px] font-bold py-2.5 px-3 rounded-xl transition duration-150 flex items-center justify-center gap-2 text-xs sm:text-sm ${
                        !csvOutput
                          ? 'bg-blue-300 text-white cursor-not-allowed'
                          : 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white shadow-sm cursor-pointer'
                      }`}
                    >
                      <Download weight="bold" size={18} /> Download .csv
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStageFromOtherTab(csvOutput, parsedCsvPoints, uploadedFileName || 'AutoCAD_Survey_Points.csv')}
                      disabled={!csvOutput}
                      className={`w-full sm:flex-1 min-h-[44px] font-bold py-2.5 px-3 rounded-xl transition duration-150 flex items-center justify-center gap-2 text-xs sm:text-sm ${
                        !csvOutput
                          ? 'bg-purple-200 text-purple-400 cursor-not-allowed'
                          : 'bg-purple-600 hover:bg-purple-700 active:bg-purple-800 text-white shadow-sm cursor-pointer'
                      }`}
                      title="Stage to Field Hub with 1-hour auto-delete for your Data Collector"
                    >
                      <Broadcast weight="bold" size={18} /> Stage to PDA Hub
                    </button>
                    <button
                      type="button"
                      onClick={downloadDxfAutoCad}
                      disabled={parsedCsvPoints.length === 0}
                      className={`w-full sm:flex-1 min-h-[44px] font-bold py-2.5 px-3 rounded-xl transition duration-150 flex items-center justify-center gap-2 text-xs sm:text-sm ${
                        parsedCsvPoints.length === 0
                          ? 'bg-emerald-200 text-white cursor-not-allowed'
                          : 'bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white shadow-sm cursor-pointer'
                      }`}
                    >
                      <FileCode weight="bold" size={18} /> Download .dxf
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* 2D Geometric Shape Preview Section */}
            <div className="pt-2">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Eye size={20} className="text-blue-600" />
                  <h3 className="text-lg font-bold text-slate-900">2D Geometry & Closed Plot Preview</h3>
                </div>
                <span className="text-xs font-medium text-slate-500">Equal X/Y scale</span>
              </div>
              <ShapePlotViewer 
                points={parsedCsvPoints} 
                title="AutoCAD to DGPS Closed Plot" 

              />
            </div>
          </motion.div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: CSV to AutoCAD Script */}
        {/* ========================================================================= */}
        {activeTab === 'toScript' && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-8"
          >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Input Column */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
                <div className="p-5 border-b border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-600 text-white font-bold text-xs">1</span>
                    <div>
                      <h2 className="text-base font-bold text-slate-800">Paste or Upload Survey CSV</h2>
                      <p className="text-[11px] text-slate-500">Paste text, drop, or tap to choose file from phone or PC</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        setCsvInput(SAMPLE_CSV_DATA);
                        setUploadedFileNameScript('Survey_Points_Sample.csv');
                        handleGenerateScript(SAMPLE_CSV_DATA);
                      }}
                      className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors border border-blue-200 cursor-pointer"
                      title="Load realistic survey points"
                    >
                      Load Sample
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCsvInput('');
                        setScriptOutput('');
                        setParsedScriptPoints([]);
                        setUploadedFileNameScript('');
                      }}
                      className="text-xs font-semibold p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors border border-transparent hover:border-red-200 cursor-pointer"
                      title="Clear input"
                    >
                      <Trash size={16} />
                    </button>
                  </div>
                </div>

                <div className="p-4 sm:p-6 flex-grow flex flex-col space-y-4">
                  {/* Configuration Options */}
                  <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-100 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2">
                        <label htmlFor="script-column-mapping" className="font-semibold text-slate-700">Column Mapping:</label>
                        <select
                          id="script-column-mapping"
                          value={csvFormatMode}
                          onChange={(e) => setCsvFormatMode(e.target.value)}
                          className="border border-slate-200 rounded-md p-1.5 text-xs bg-white focus:ring-blue-500 focus:border-blue-500 font-medium"
                        >
                          <option value="auto">XYZ / PointID, XYZ (optional code)</option>
                          <option value="P,E,N,Z,D">P, E, N, Z, D (Name, East, North, Elev, Code)</option>
                          <option value="P,D,E,N,Z">P, D, E, N, Z (Name, Code, East, North, Elev)</option>
                          <option value="P,N,E,Z,D">P, N, E, Z, D (Name, North, East, Elev, Code)</option>
                          <option value="P,E,N,Z">P, E, N, Z (Name, East, North, Elev)</option>
                          <option value="E,N,Z">X, Y, Z (Easting, Northing, Elevation)</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-slate-200/60">
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={includeTextLabels}
                          onChange={(e) => setIncludeTextLabels(e.target.checked)}
                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        Add Text Labels
                      </label>

                      {includeTextLabels && (
                        <>
                          <div className="flex items-center gap-1.5 text-xs">
                            <label htmlFor="script-label-style" className="text-slate-600 font-medium">
                              Label:
                            </label>
                            <select
                              id="script-label-style"
                              value={scriptLabelStyle}
                              onChange={(e) => setScriptLabelStyle(e.target.value)}
                              className="border border-slate-200 rounded-md p-1.5 text-xs bg-white focus:ring-blue-500 focus:border-blue-500 font-medium"
                              title="Text written next to each point in AutoCAD"
                            >
                              <option value="number">Number only (1, 2, 3…)</option>
                              <option value="name">Point name</option>
                              <option value="nameCode">Name + code</option>
                              <option value="code">Feature code</option>
                            </select>
                          </div>

                          <div className="flex items-center gap-2 text-xs">
                            <label htmlFor="script-text-height" className="text-slate-600 font-medium">Text Height:</label>
                            <input
                              id="script-text-height"
                              type="text"
                              value={textHeight}
                              onChange={(e) => setTextHeight(e.target.value)}
                              className="w-16 border border-slate-200 rounded p-1 text-xs text-center bg-white font-mono"
                            />
                          </div>
                        </>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-700 pt-1">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer text-sky-700 font-semibold">
                        <input
                          type="checkbox"
                          checked={includePline}
                          onChange={(e) => setIncludePline(e.target.checked)}
                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        Draw Closed Boundary (<code className="text-blue-600">_PLINE _C</code>)
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={includePdmode}
                          onChange={(e) => setIncludePdmode(e.target.checked)}
                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        Point Display (<code className="text-blue-600">PDMODE 35</code>)
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={includeZoomExtents}
                          onChange={(e) => setIncludeZoomExtents(e.target.checked)}
                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        Zoom Extents (<code className="text-blue-600">ZOOM E</code>)
                      </label>
                    </div>
                  </div>

                  {/* Mobile & Desktop File Upload Card */}
                  <MobileFileUploadCard
                    title="Upload CSV Points (Mobile & Desktop)"
                    subtitle="Tap to choose CSV from phone or computer (.csv, .txt, .dat, .xyz)"
                    uploadedFileName={uploadedFileNameScript}
                    onFileLoaded={(file) => handleFileUpload(file, setCsvInput, setUploadedFileNameScript, (text) => handleGenerateScript(text))}
                    onClearFile={() => {
                      setUploadedFileNameScript('');
                      setCsvInput('');
                      setParsedScriptPoints([]);
                      setScriptOutput('');
                    }}
                    accept=".csv,.txt,.dat,.xyz"
                  />

                  {/* Textarea for manual paste / edit */}
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                        handleFileUpload(e.dataTransfer.files[0], setCsvInput, setUploadedFileNameScript, (text) => handleGenerateScript(text));
                      }
                    }}
                    className="relative flex-grow flex flex-col"
                  >
                    <label htmlFor="script-csv-input" className="text-xs font-semibold text-slate-600 mb-1.5">
                      Or Paste CSV / Tabular Survey Points:
                      <span className="block font-normal text-slate-400 mt-0.5">
                        Import X, Y, Z or PointID, X, Y, Z. X → Easting, Y → Northing, Z → Elevation; column order is preserved.
                      </span>
                    </label>
                    <textarea
                      id="script-csv-input"
                      className="w-full flex-grow min-h-[220px] p-4 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono text-xs leading-relaxed resize-none text-slate-800 placeholder-slate-400 bg-white"
                      placeholder={`Paste CSV, Excel, or tabular points here...\nExample:\nPl1, 762636.060, 547651.161, 65.543\nPl2, 762486.991, 547443.525, 62.398\nPl3, 762517.073, 547764.076, 63.988\nPl4, 762530.132, 547759.957, 63.867`}
                      value={csvInput}
                      onChange={(e) => setCsvInput(e.target.value)}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleGenerateScript()}
                    className="w-full min-h-[48px] bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold py-3 px-4 rounded-xl transition duration-150 flex items-center justify-center gap-2 shadow-sm text-xs sm:text-sm cursor-pointer"
                  >
                    <Gear weight="bold" size={18} /> Generate Script, CAD & Plot Shape
                  </button>
                </div>
              </div>

              {/* Output Column */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
                <div className="p-5 border-b border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-emerald-600 text-white font-bold text-xs">2</span>
                    <h2 className="text-base font-bold text-slate-800">AutoCAD Script (.scr)</h2>
                  </div>
                  {parsedScriptPoints.length > 0 && (
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {scriptDuplicates.hasDuplicates ? (
                        <span className="text-xs font-semibold px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-300 rounded-full flex items-center gap-1 shadow-2xs">
                          <Warning size={13} weight="fill" className="text-amber-600" />
                          {scriptDuplicates.groups.length} Duplicate Location{scriptDuplicates.groups.length > 1 ? 's' : ''}
                        </span>
                      ) : (
                        <span className="text-xs font-semibold px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full flex items-center gap-1">
                          <CheckCircle weight="fill" size={13} /> {parsedScriptPoints.length} Points (Unique)
                        </span>
                      )}
                      <div className="inline-flex rounded-md border border-slate-200 p-0.5 bg-white text-xs">
                        <button
                          type="button"
                          aria-pressed={viewModeScript === 'text'}
                          onClick={() => setViewModeScript('text')}
                          className={`px-2.5 py-1 rounded font-medium ${viewModeScript === 'text' ? 'bg-slate-800 text-white' : 'text-slate-600 hover:text-slate-900'}`}
                        >
                          Script
                        </button>
                        <button
                          type="button"
                          aria-pressed={viewModeScript === 'table'}
                          onClick={() => setViewModeScript('table')}
                          className={`px-2.5 py-1 rounded font-medium ${viewModeScript === 'table' ? 'bg-slate-800 text-white' : 'text-slate-600 hover:text-slate-900'}`}
                        >
                          Table
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-6 flex-grow flex flex-col justify-between">
                  <div className="mb-4 rounded-lg border border-sky-200 bg-sky-50 p-3 text-xs text-sky-950">
                    <strong>X → Easting · Y → Northing · Z → Elevation</strong>
                    <p className="mt-1">Coordinates retain their imported order. The coordinate system and geographic position have not been verified.</p>
                  </div>

                  {/* Auto-Detect Duplicate Coordinates Warning Banner */}
                  {scriptDuplicates.hasDuplicates && (
                    <div className="mb-4 p-3.5 rounded-xl bg-amber-50/90 border border-amber-200 text-amber-900 text-xs shadow-xs">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5">
                          <Warning size={18} className="text-amber-600 shrink-0 mt-0.5" weight="fill" />
                          <div>
                            <div className="font-bold text-slate-900 flex flex-wrap items-center gap-2">
                              <span>Auto-Detected {scriptDuplicates.groups.length} Duplicate Coordinate Location{scriptDuplicates.groups.length > 1 ? 's' : ''} ({scriptDuplicates.duplicateCount} points total)</span>
                              {scriptDuplicates.loopClosureGroup ? (
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-semibold border border-blue-200">
                                  Traverse Loop Closure
                                </span>
                              ) : (
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold border border-amber-200">
                                  Redundant Points
                                </span>
                              )}
                            </div>
                            <p className="text-slate-600 mt-1 leading-relaxed text-[11px]">
                              {scriptDuplicates.loopClosureGroup && scriptDuplicates.groups.length === 1
                                ? `Traverse loop closure detected: Start point (${scriptDuplicates.loopClosureGroup.items[0].point.name || scriptDuplicates.loopClosureGroup.items[0].point.id}) matches end point (${scriptDuplicates.loopClosureGroup.items[1].point.name || scriptDuplicates.loopClosureGroup.items[1].point.id}) to close the polygon.`
                                : `Survey coordinates match within standard 5mm tolerance. You can clean redundant duplicates or keep closing point.`}
                            </p>
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              {scriptDuplicates.groups.map((grp, gIdx) => (
                                <span key={gIdx} className="inline-flex items-center gap-1 px-2 py-1 bg-white border border-amber-200 rounded-md text-[11px] font-mono text-slate-700 shadow-2xs">
                                  <span className="font-bold text-amber-800">{grp.pointNames}:</span>
                                  <span>{grp.coordKey}</span>
                                  {grp.isLoopClosure && <span className="text-blue-600 font-semibold text-[10px]">(Closure)</span>}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap sm:flex-col gap-1.5 shrink-0 sm:self-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveScriptDuplicates(false)}
                            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white font-bold rounded-lg text-xs transition shadow-xs flex items-center justify-center gap-1"
                            title="Remove all duplicate coordinates, keeping only the first occurrence"
                          >
                            <Trash size={14} /> Remove Duplicates
                          </button>
                          {scriptDuplicates.loopClosureGroup && (
                            <button
                              type="button"
                              onClick={() => handleRemoveScriptDuplicates(true)}
                              className="px-3 py-1.5 bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 font-semibold rounded-lg text-xs transition shadow-xs flex items-center justify-center gap-1"
                              title="Remove redundant points but preserve the starting point at the end of the survey"
                            >
                              Keep Loop Closure
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="bg-blue-50/70 border border-blue-200/60 p-3 rounded-xl mb-4 text-xs text-blue-900 flex items-start gap-2">
                    <Info size={18} className="text-blue-600 shrink-0 mt-0.5" />
                    <div>
                      <strong>AutoCAD execution:</strong> Drag & drop the downloaded <code>.scr</code> file directly into AutoCAD, or open the <code>.dxf</code> drawing directly. For <code>_-TEXT</code> height prompts, ensure your active AutoCAD text style height is set to <code>0</code>.
                    </div>
                  </div>

                  {viewModeScript === 'text' ? (
                    <textarea
                      readOnly
                      className="w-full flex-grow min-h-[260px] p-4 border border-slate-200 rounded-xl bg-slate-50/50 font-mono text-xs leading-relaxed resize-none text-slate-800"
                      placeholder="Generated AutoCAD script will appear here ready to plot all points instantly..."
                      value={scriptOutput}
                    />
                  ) : (
                    <div className="w-full flex-grow min-h-[260px] border border-slate-200 rounded-xl overflow-auto max-h-[320px] bg-white">
                      <table className="min-w-full text-xs text-left">
                        <thead className="bg-slate-100 text-slate-700 sticky top-0 border-b border-slate-200 font-bold">
                          <tr>
                            <th className="px-3 py-2">Name</th>
                            <th className="px-3 py-2">Code</th>
                            <th className="px-3 py-2">Easting (X)</th>
                            <th className="px-3 py-2">Northing (Y)</th>
                            <th className="px-3 py-2">Elevation (Z)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-mono">
                          {parsedScriptPoints.map((pt, i) => {
                            const isDup = scriptDuplicates.duplicateIndices.has(i);
                            const isClosure = scriptDuplicates.loopClosureGroup &&
                              (i === 0 || i === parsedScriptPoints.length - 1) &&
                              scriptDuplicates.loopClosureGroup.items.some((it) => it.index === i);

                            return (
                              <tr
                                key={i}
                                className={
                                  isDup
                                    ? isClosure
                                      ? 'bg-blue-50/70 font-mono hover:bg-blue-100/60 border-l-2 border-l-blue-500'
                                      : 'bg-amber-50/70 font-mono hover:bg-amber-100/70 border-l-2 border-l-amber-500'
                                    : 'hover:bg-slate-50 font-mono'
                                }
                              >
                                <td className="px-3 py-1.5 font-bold text-blue-700 flex items-center gap-1.5">
                                  {pt.name}
                                  {isDup && (
                                    <span
                                      className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded border ${
                                        isClosure
                                          ? 'bg-blue-100 text-blue-800 border-blue-200'
                                          : 'bg-amber-200 text-amber-900 border-amber-300'
                                      }`}
                                    >
                                      {isClosure ? 'LOOP CLOSE' : 'DUPLICATE'}
                                    </span>
                                  )}
                                </td>
                                <td className="px-3 py-1.5 text-slate-600">{pt.code || '-'}</td>
                                <td className="px-3 py-1.5 text-slate-800 font-semibold">{pt.easting}</td>
                                <td className="px-3 py-1.5 text-slate-800 font-semibold">{pt.northing}</td>
                                <td className="px-3 py-1.5 text-slate-600">{pt.elevation}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 sm:gap-3 mt-4">
                    <button
                      type="button"
                      onClick={() => copyToClipboard(scriptOutput, setCopiedScript)}
                      disabled={!scriptOutput}
                      className={`w-full sm:flex-1 min-h-[44px] font-semibold py-2.5 px-3 rounded-xl transition duration-150 flex items-center justify-center gap-2 border text-xs sm:text-sm ${
                        !scriptOutput
                          ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                          : 'bg-white border-slate-300 hover:bg-slate-50 active:bg-slate-100 text-slate-700 shadow-sm cursor-pointer'
                      }`}
                    >
                      {copiedScript ? <CheckCircle className="text-emerald-600" weight="fill" size={18} /> : <Copy weight="bold" size={18} />}
                      {copiedScript ? 'Copied!' : 'Copy Script'}
                    </button>
                    <button
                      type="button"
                      onClick={downloadScript}
                      disabled={!scriptOutput}
                      className={`w-full sm:flex-1 min-h-[44px] font-bold py-2.5 px-3 rounded-xl transition duration-150 flex items-center justify-center gap-2 text-xs sm:text-sm ${
                        !scriptOutput
                          ? 'bg-blue-300 text-white cursor-not-allowed'
                          : 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white shadow-sm cursor-pointer'
                      }`}
                    >
                      <Download weight="bold" size={18} /> Download .scr
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (parsedScriptPoints.length === 0) return;
                        const dxfContent = generateDxfFile(parsedScriptPoints, {
                          closeLoop: includePline,
                          includeLabels: includeTextLabels,
                          labelMode: scriptLabelStyle,
                          textHeight
                        });
                        triggerFileDownload(
                          dxfContent,
                          `Survey_Drawing_${new Date().toISOString().split('T')[0]}.dxf`,
                          'application/dxf;charset=utf-8;'
                        );
                      }}
                      disabled={parsedScriptPoints.length === 0}
                      className={`w-full sm:flex-1 min-h-[44px] font-bold py-2.5 px-3 rounded-xl transition duration-150 flex items-center justify-center gap-2 text-xs sm:text-sm ${
                        parsedScriptPoints.length === 0
                          ? 'bg-emerald-200 text-white cursor-not-allowed'
                          : 'bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white shadow-sm cursor-pointer'
                      }`}
                    >
                      <FileCode weight="bold" size={18} /> Download .dxf
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* 2D Geometric Shape Preview Section */}
            <div className="pt-2">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Eye size={20} className="text-blue-600" />
                  <h3 className="text-lg font-bold text-slate-900">2D Geometry & Closed Plot Preview</h3>
                </div>
                <span className="text-xs font-medium text-slate-500">Equal X/Y scale</span>
              </div>
              <ShapePlotViewer 
                points={parsedScriptPoints} 
                title="Survey CSV Closed Plot" 

              />
            </div>
          </motion.div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: Datum Transformation (Minna UTM ↔ WGS84 Lat/Long) */}
        {/* ========================================================================= */}
        {activeTab === 'datum' && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-8"
          >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Datum Input Column */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
                <div className="p-5 border-b border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-600 text-white font-bold text-xs">1</span>
                    <div>
                      <h2 className="text-base font-bold text-slate-800">Coordinates to Transform</h2>
                      <p className="text-[11px] text-slate-500">Paste or choose GPS/UTM survey coordinates file from device</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        let sampleText = '';
                        if (datumMode === 'minnaToWgs') {
                          sampleText = `Pl1, 547651.161, 762636.060, 65.543\nPl2, 547443.525, 762486.991, 62.398\nPl3, 547764.076, 762517.073, 63.988\nPl4, 547759.957, 762530.132, 63.867`;
                          setUploadedFileNameDatum('Minna_UTM_Sample.csv');
                        } else {
                          sampleText = `Pl1, 6.4524102, 3.3912044, 25.000\nPl2, 6.4518201, 3.3921005, 24.500\nPl3, 6.4531000, 3.3934000, 26.000\nPl4, 6.4539000, 3.3925000, 25.500`;
                          setUploadedFileNameDatum('WGS84_GPS_Sample.csv');
                        }
                        setDatumInput(sampleText);
                        handleConvertDatum(sampleText);
                      }}
                      className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors border border-blue-200 cursor-pointer"
                    >
                      Load Sample
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDatumInput('');
                        setDatumOutput('');
                        setDatumConvertedPoints([]);
                        setUploadedFileNameDatum('');
                      }}
                      className="text-xs font-semibold p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors border border-transparent hover:border-red-200 cursor-pointer"
                      title="Clear input"
                    >
                      <Trash size={16} />
                    </button>
                  </div>
                </div>

                <div className="p-4 sm:p-6 flex-grow flex flex-col space-y-4">
                  {/* Mode & Zone Selection */}
                  <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label htmlFor="datum-mode" className="font-semibold text-slate-700 block mb-1">Conversion Type:</label>
                      <select
                        id="datum-mode"
                        value={datumMode}
                        onChange={(e) => setDatumMode(e.target.value)}
                        className="w-full border border-slate-200 rounded-md p-1.5 text-xs bg-white focus:ring-blue-500 font-medium"
                      >
                        <option value="minnaToWgs">Minna UTM → WGS84 GPS (Lat/Lon)</option>
                        <option value="wgsToMinna">WGS84 GPS (Lat/Lon) → Minna UTM</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="datum-zone" className="font-semibold text-slate-700 block mb-1">UTM Zone (Nigeria):</label>
                      <select
                        id="datum-zone"
                        value={datumZone}
                        onChange={(e) => setDatumZone(e.target.value)}
                        className="w-full border border-slate-200 rounded-md p-1.5 text-xs bg-white focus:ring-blue-500 font-medium"
                      >
                        <option value="31">UTM Zone 31N (Lagos, Ogun, Oyo, Osun, Ondo, Ekiti)</option>
                        <option value="32">UTM Zone 32N (Abuja, Edo, Delta, Rivers, Enugu, Kano)</option>
                        <option value="33">UTM Zone 33N (Borno, Adamawa, Taraba, Yobe)</option>
                      </select>
                    </div>
                  </div>

                  {/* Mobile & Desktop File Upload Card */}
                  <MobileFileUploadCard
                    title="Upload Coordinates File (Mobile & Desktop)"
                    subtitle="Tap to choose Minna or WGS84 coordinates file (.csv, .txt)"
                    uploadedFileName={uploadedFileNameDatum}
                    onFileLoaded={(file) => handleFileUpload(file, setDatumInput, setUploadedFileNameDatum, (text) => handleConvertDatum(text))}
                    onClearFile={() => {
                      setUploadedFileNameDatum('');
                      setDatumInput('');
                      setDatumConvertedPoints([]);
                      setDatumOutput('');
                    }}
                    accept=".csv,.txt,.dat"
                  />

                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                        handleFileUpload(e.dataTransfer.files[0], setDatumInput, setUploadedFileNameDatum, (text) => handleConvertDatum(text));
                      }
                    }}
                    className="relative flex-grow flex flex-col"
                  >
                    <label htmlFor="datum-coord-input" className="text-xs font-semibold text-slate-600 mb-1">
                      {datumMode === 'minnaToWgs' ? 'Or Paste Minna Easting, Northing Coordinates:' : 'Or Paste WGS84 Latitude, Longitude Coordinates:'}
                    </label>
                    <textarea
                      id="datum-coord-input"
                      className="w-full flex-grow min-h-[220px] p-4 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono text-xs leading-relaxed resize-none text-slate-800 placeholder-slate-400 bg-white"
                      placeholder={datumMode === 'minnaToWgs' ? `Format: PointID, Easting, Northing, Elevation\ne.g. Pillar1, 547651.161, 762636.060, 65.543` : `Format: PointID, Latitude, Longitude, Elevation\ne.g. Pillar1, 6.4524102, 3.3912044, 25.000`}
                      value={datumInput}
                      onChange={(e) => setDatumInput(e.target.value)}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleConvertDatum()}
                    className="w-full min-h-[48px] bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold py-3 px-4 rounded-xl transition duration-150 flex items-center justify-center gap-2 shadow-sm text-xs sm:text-sm cursor-pointer"
                  >
                    <ArrowsClockwise weight="bold" size={18} /> Transform Coordinates
                  </button>
                </div>
              </div>

              {/* Datum Output Column */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
                <div className="p-5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-emerald-600 text-white font-bold text-xs">2</span>
                    <h2 className="text-base font-bold text-slate-800">Transformed Coordinates</h2>
                  </div>
                  {datumConvertedPoints.length > 0 && (
                    <span className="text-xs font-semibold px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full">
                      {datumConvertedPoints.length} Points Converted
                    </span>
                  )}
                </div>

                <div className="p-6 flex-grow flex flex-col justify-between">
                  <textarea
                    readOnly
                    className="w-full flex-grow min-h-[300px] p-4 border border-slate-200 rounded-xl bg-slate-50/50 font-mono text-xs leading-relaxed resize-none text-slate-800"
                    placeholder="Transformed coordinates will appear here ready to copy or download as CSV..."
                    value={datumOutput}
                  />

                  <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 mt-4">
                    <button
                      type="button"
                      onClick={() => copyToClipboard(datumOutput, setCopiedDatum)}
                      disabled={!datumOutput}
                      className={`w-full sm:flex-1 min-h-[44px] font-semibold py-2.5 px-4 rounded-xl transition duration-150 flex items-center justify-center gap-2 border text-xs sm:text-sm ${
                        !datumOutput
                          ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                          : 'bg-white border-slate-300 hover:bg-slate-50 active:bg-slate-100 text-slate-700 shadow-sm cursor-pointer'
                      }`}
                    >
                      {copiedDatum ? <CheckCircle className="text-emerald-600" weight="fill" size={18} /> : <Copy weight="bold" size={18} />}
                      {copiedDatum ? 'Copied!' : 'Copy Converted'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!datumOutput) return;
                        triggerFileDownload(
                          datumOutput,
                          `Datum_Transformed_${new Date().toISOString().split('T')[0]}.csv`,
                          'text/csv;charset=utf-8;'
                        );
                      }}
                      disabled={!datumOutput}
                      className={`w-full sm:flex-1 min-h-[44px] font-bold py-2.5 px-4 rounded-xl transition duration-150 flex items-center justify-center gap-2 text-xs sm:text-sm ${
                        !datumOutput
                          ? 'bg-blue-300 text-white cursor-not-allowed'
                          : 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white shadow-sm cursor-pointer'
                      }`}
                    >
                      <Download weight="bold" size={18} /> Download CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!datumOutput) return;
                        handleStageFromOtherTab(
                          datumOutput,
                          datumConvertedPoints,
                          `Datum_Transformed_Z${datumZone}.csv`,
                          datumMode === 'minnaToWgs'
                        );
                      }}
                      disabled={!datumOutput}
                      className={`w-full sm:flex-1 min-h-[44px] font-bold py-2.5 px-3 rounded-xl transition duration-150 flex items-center justify-center gap-2 text-xs sm:text-sm ${
                        !datumOutput
                          ? 'bg-purple-200 text-purple-400 cursor-not-allowed'
                          : 'bg-purple-600 hover:bg-purple-700 active:bg-purple-800 text-white shadow-sm cursor-pointer'
                      }`}
                      title="Stage transformed coordinates to Field Transfer Hub"
                    >
                      <Broadcast weight="bold" size={18} /> Stage to PDA Hub
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* ==================================================================== */}
        {/* TAB 4: FIELD DATA COLLECTOR TRANSFER HUB (1-HR AUTO-DESTRUCT)        */}
        {/* ==================================================================== */}
        {activeTab === 'fieldTransfer' && (
          <motion.div
            key="fieldTransfer"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="space-y-6"
          >
            {/* Critical Surveyor Safety Notice: Turn Off PDA Wi-Fi */}
            <div className={`p-4 sm:p-5 rounded-2xl border-2 transition-all ${
              wifiOffAcknowledged
                ? 'bg-emerald-50/95 border-emerald-400 text-emerald-950 shadow-sm'
                : 'bg-amber-50/95 border-amber-400 text-amber-950 shadow-md'
            }`}>
              <div className="flex items-start gap-3.5">
                <div className={`p-3 rounded-xl shrink-0 shadow-xs ${
                  wifiOffAcknowledged ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-white'
                }`}>
                  {wifiOffAcknowledged ? <CheckCircle size={28} weight="fill" /> : <WifiSlash size={28} weight="bold" />}
                </div>
                <div className="flex-1 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-extrabold text-sm sm:text-base tracking-tight flex items-center gap-2 text-slate-900">
                      <span>CRITICAL SURVEYOR NOTICE: TURN OFF PDA WI-FI NOW</span>
                    </h3>
                    <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider border ${
                      wifiOffAcknowledged 
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300' 
                        : 'bg-amber-200 text-amber-900 border-amber-300'
                    }`}>
                      {wifiOffAcknowledged ? 'Survey Safe • Ready' : 'Field Protocol'}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                    Once coordinates are downloaded into your Data Collector (Hi-Target, CHCNAV, Trimble, South, FOIF, SurvX, LandStar, SurvCE, or FieldGenius), <strong>immediately TURN OFF WI-FI and Hotspot on your PDA controller</strong> before beginning your RTK setup or survey.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs bg-white/90 p-3 rounded-xl border border-slate-200/90 shadow-2xs">
                    <div className="flex items-start gap-2">
                      <span className="w-2 h-2 rounded-full bg-amber-500 mt-1 shrink-0"></span>
                      <span className="text-slate-700">
                        <strong>Prevents CORS Data Burn:</strong> Handheld controllers often attempt background CORS / NTRIP streaming when Wi-Fi is active, draining mobile data bundles unknowingly.
                      </span>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="w-2 h-2 rounded-full bg-amber-500 mt-1 shrink-0"></span>
                      <span className="text-slate-700">
                        <strong>Prevents Radio Lock Drops:</strong> Disabling Wi-Fi ensures uninterrupted internal UHF radio link between Base and Rover without wireless socket conflicts.
                      </span>
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-2.5 p-2 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-800 cursor-pointer hover:bg-slate-50 select-none shadow-2xs">
                    <input
                      type="checkbox"
                      checked={wifiOffAcknowledged}
                      onChange={(e) => setWifiOffAcknowledged(e.target.checked)}
                      className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 cursor-pointer"
                    />
                    <span>I have downloaded the CSV and confirmed PDA Wi-Fi / Hotspot is switched OFF</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Sub-View Navigation: Upload vs Retrieve */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-2 sm:p-2.5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="grid grid-cols-2 gap-1.5 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setTransferTabSubView('upload')}
                  className={`min-h-[42px] px-4 py-2 rounded-xl font-bold text-xs sm:text-sm transition flex items-center justify-center gap-2 cursor-pointer ${
                    transferTabSubView === 'upload'
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Broadcast size={18} weight={transferTabSubView === 'upload' ? 'fill' : 'regular'} />
                  <span>1. Stage / Upload from Phone</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTransferTabSubView('receive')}
                  className={`min-h-[42px] px-4 py-2 rounded-xl font-bold text-xs sm:text-sm transition flex items-center justify-center gap-2 cursor-pointer ${
                    transferTabSubView === 'receive'
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Radio size={18} weight={transferTabSubView === 'receive' ? 'fill' : 'regular'} />
                  <span>2. Receive on PDA (PIN)</span>
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500 px-3 py-1">
                <ClockCountdown size={16} className="text-purple-600" />
                <span className="font-medium">1-Hour Auto-Purge Protocol</span>
              </div>
            </div>

            {/* Active Staged Transfer Hub Card (if a file is currently active) */}
            {activeTransfer && (
              <div className="bg-white rounded-2xl border border-purple-200 shadow-md overflow-hidden">
                <div className="p-4 sm:p-5 bg-gradient-to-r from-purple-50 via-indigo-50/50 to-purple-50 border-b border-purple-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                    </span>
                    <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                      Active Staged File Ready for Data Collector
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-mono font-bold px-3 py-1 rounded-full border flex items-center gap-1.5 shadow-2xs ${
                      transferCountdown < 600
                        ? 'bg-red-50 text-red-700 border-red-200 animate-pulse'
                        : 'bg-purple-100 text-purple-800 border-purple-200'
                    }`}>
                      <ClockCountdown size={14} weight="bold" />
                      Auto-Destructs in: {formatCountdown(transferCountdown)}
                    </span>
                  </div>
                </div>

                <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Left Column: PIN & QR Code */}
                  <div className="lg:col-span-5 flex flex-col items-center justify-center p-5 bg-slate-50/80 rounded-2xl border border-slate-200 text-center">
                    <span className="text-xs uppercase tracking-wider text-slate-500 font-bold mb-1">
                      Data Collector Transfer PIN
                    </span>
                    <div className="font-mono text-3xl sm:text-4xl font-black text-purple-700 tracking-wider my-2 bg-white px-5 py-2 rounded-xl border border-purple-200 shadow-2xs">
                      {activeTransfer.displayCode || activeTransfer.code}
                    </div>

                    <button
                      type="button"
                      onClick={() => copyToClipboard(activeTransfer.code, setCopiedPin)}
                      className="text-xs text-slate-600 hover:text-purple-700 font-semibold inline-flex items-center gap-1.5 mb-4 cursor-pointer"
                    >
                      {copiedPin ? <CheckCircle className="text-emerald-600" weight="fill" size={14} /> : <Copy size={14} />}
                      {copiedPin ? 'PIN Copied!' : 'Copy 6-Digit PIN'}
                    </button>

                    {/* Local offline-ready QR Code for fast PDA Camera scanning */}
                    <LocalQrCode
                      value={`${window.location.origin}${window.location.pathname}?transfer=${activeTransfer.code}`}
                    />
                    <span className="text-[11px] text-slate-500">
                      Scan with PDA Camera or Barcode Reader
                    </span>
                  </div>

                  {/* Right Column: File Details & Direct Download Action */}
                  <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <span className="text-xs text-slate-500 font-medium">File Name:</span>
                        <span className="text-xs sm:text-sm font-bold font-mono text-slate-800">{activeTransfer.filename}</span>
                      </div>
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <span className="text-xs text-slate-500 font-medium">Point Count:</span>
                        <span className="text-xs sm:text-sm font-bold font-mono text-emerald-700">{activeTransfer.pointCount} Survey Points</span>
                      </div>
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <span className="text-xs text-slate-500 font-medium">File Size:</span>
                        <span className="text-xs sm:text-sm font-mono text-slate-600">{((activeTransfer.fileSize ?? 0) / 1024).toFixed(1)} KB</span>
                      </div>
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <span className="text-xs text-slate-500 font-medium">Auto-Delete Timer:</span>
                        <span className="text-xs font-semibold text-purple-700 font-mono">1 Hour (Self-Purging)</span>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="space-y-2.5 pt-2">
                      <button
                        type="button"
                        onClick={handleDownloadTransferredCsv}
                        className="w-full min-h-[50px] bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-extrabold py-3 px-5 rounded-xl transition duration-150 flex items-center justify-center gap-2 shadow-sm text-sm sm:text-base cursor-pointer"
                      >
                        <Download weight="bold" size={20} />
                        <span>Download CSV to Data Collector</span>
                      </button>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <button
                          type="button"
                          onClick={() => copyToClipboard(activeTransfer.content, setCopiedTransfer)}
                          className="flex-1 min-h-[42px] bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-700 border border-slate-300 font-bold py-2.5 px-3 rounded-xl transition flex items-center justify-center gap-2 text-xs sm:text-sm cursor-pointer shadow-2xs"
                        >
                          {copiedTransfer ? <CheckCircle className="text-emerald-600" weight="fill" size={16} /> : <Copy size={16} />}
                          {copiedTransfer ? 'Copied CSV!' : 'Copy Raw CSV Text'}
                        </button>
                        <button
                          type="button"
                          onClick={handlePurgeTransfer}
                          className="flex-1 min-h-[42px] bg-red-50 hover:bg-red-100 active:bg-red-200 text-red-700 border border-red-200 font-bold py-2.5 px-3 rounded-xl transition flex items-center justify-center gap-2 text-xs sm:text-sm cursor-pointer shadow-2xs"
                          title={
                            activeTransfer.deleteToken
                              ? 'Purge immediately from the hub without waiting for the 1-hour timer'
                              : 'Clear received transfer view from this device'
                          }
                        >
                          {activeTransfer.deleteToken ? <Trash weight="bold" size={16} /> : <X weight="bold" size={16} />}
                          <span>{activeTransfer.deleteToken ? 'Delete & Clear Hub Now' : 'Close Received View'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Geographic Coordinates Notice (WGS84 Lat/Lon staged from Datum Tab) */}
                {activeTransfer.isGeographic && (
                  <div className="p-4 sm:p-5 border-t border-slate-200 bg-sky-50 text-sky-950 text-xs flex items-start gap-2.5">
                    <Globe size={18} className="text-sky-600 shrink-0 mt-0.5" />
                    <div>
                      <strong>WGS84 Geographic Coordinates (Lat/Lon):</strong> This staged file contains decimal degrees rather than projected Easting/Northing meters, so the metric 2D plot preview is hidden. Download or copy the CSV directly to your Data Collector.
                    </div>
                  </div>
                )}

                {/* 2D Cadastral Geometry Preview for Staged Points */}
                {!activeTransfer.isGeographic && transferPoints.length > 0 && (
                  <div className="p-5 sm:p-6 border-t border-slate-200 bg-slate-900/95 text-white">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Eye size={18} className="text-purple-400" />
                        <h4 className="font-bold text-xs sm:text-sm text-slate-200">
                          2D Cadastral Geometry Preview ({transferPoints.length} Points)
                        </h4>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        Verify parcel before field stakeout
                      </span>
                    </div>
                    <ShapePlotViewer points={transferPoints} />
                  </div>
                )}
              </div>
            )}

            {/* Mode 1: Upload / Stage from Phone */}
            {transferTabSubView === 'upload' && (
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-purple-600 text-white font-bold text-xs">
                      +
                    </span>
                    <h2 className="text-base font-bold text-slate-800">
                      Upload CSV from Phone or Computer
                    </h2>
                  </div>
                  <span className="text-xs text-purple-700 bg-purple-50 border border-purple-200 font-semibold px-2.5 py-1 rounded-full">
                    60-Minute Auto-Purge
                  </span>
                </div>

                <div className="p-5 sm:p-6 space-y-4">
                  {/* Native Mobile File Upload Card */}
                  <MobileFileUploadCard
                    title="Upload Survey File (Mobile & Desktop)"
                    subtitle="Tap to choose a CSV from phone or computer (.csv, .txt, .log, .dat)"
                    uploadedFileName={transferFileName}
                    onFileLoaded={(file) => {
                      handleFileUpload(file, setTransferInput, setTransferFileName, (text) => {
                        if (isGeographicCsvContent(text)) {
                          setTransferPoints([]);
                        } else {
                          setTransferPoints(parseAutoCadOrCsv(text, { prefix, startNum, code, defaultElev }));
                        }
                      });
                    }}
                    onClearFile={() => {
                      setTransferFileName('');
                      setTransferInput('');
                      setTransferPoints([]);
                    }}
                    accept=".csv,.txt,.log,.dat"
                  />

                  {/* Manual Paste Textarea */}
                  <div>
                    <label htmlFor="transfer-csv-input" className="text-xs font-semibold text-slate-600 mb-1 block">
                      Or Paste CSV Coordinates Directly:
                    </label>
                    <textarea
                      id="transfer-csv-input"
                      className="w-full min-h-[160px] p-4 border border-slate-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 font-mono text-xs leading-relaxed resize-none text-slate-800 placeholder-slate-400 bg-white"
                      placeholder={`PointID, Easting, Northing, Elevation, Code\nPillar1, 542100.500, 715400.200, 45.200, BND\nPillar2, 542150.800, 715400.200, 45.300, BND\nPillar3, 542150.800, 715460.500, 45.100, BND\nPillar4, 542100.500, 715460.500, 45.000, BND`}
                      value={transferInput}
                      onChange={(e) => setTransferInput(e.target.value)}
                    />
                  </div>

                  {/* Job/Site Name */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="transfer-job-name" className="text-xs font-semibold text-slate-600 mb-1 block">
                        Job / Site Name (Optional):
                      </label>
                      <input
                        id="transfer-job-name"
                        type="text"
                        className="w-full p-2.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-purple-500"
                        placeholder="e.g. Mowe_Ofada_Boundary"
                        value={transferJobName}
                        onChange={(e) => setTransferJobName(e.target.value)}
                      />
                    </div>
                    <div>
                      <label htmlFor="transfer-retention" className="text-xs font-semibold text-slate-600 mb-1 block">
                        File Retention / Auto-Delete:
                      </label>
                      <input
                        id="transfer-retention"
                        type="text"
                        readOnly
                        className="w-full p-2.5 border border-slate-200 rounded-xl text-xs bg-slate-100 text-slate-600 font-mono cursor-not-allowed"
                        value="1 Hour (60 Minutes) — Automatic Self-Destruct"
                      />
                    </div>
                  </div>

                  {/* Stage Button */}
                  <button
                    type="button"
                    onClick={() => handleCreateFieldTransfer()}
                    disabled={isStagingLoading || !transferInput.trim()}
                    className={`w-full min-h-[48px] font-bold py-3 px-4 rounded-xl transition duration-150 flex items-center justify-center gap-2 shadow-sm text-xs sm:text-sm cursor-pointer ${
                      !transferInput.trim()
                        ? 'bg-purple-300 text-white cursor-not-allowed'
                        : 'bg-purple-600 hover:bg-purple-700 active:bg-purple-800 text-white'
                    }`}
                  >
                    {isStagingLoading ? (
                      <span>Staging File to Hub...</span>
                    ) : (
                      <>
                        <Broadcast weight="bold" size={18} />
                        <span>Stage for Data Collector (1-Hour Auto-Delete)</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Mode 2: Receive on PDA (Enter PIN) */}
            {transferTabSubView === 'receive' && (
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-purple-600 text-white font-bold text-xs">
                      PIN
                    </span>
                    <h2 className="text-base font-bold text-slate-800">
                      Receive Staged File on Data Collector
                    </h2>
                  </div>
                  <span className="text-xs text-slate-500">
                    Enter the 6-Digit PIN from your phone
                  </span>
                </div>

                <div className="p-6 sm:p-8 max-w-lg mx-auto text-center space-y-4">
                  <p className="text-xs sm:text-sm text-slate-600">
                    Type the 6-digit PIN displayed on your smartphone screen to download the coordinates directly into this Data Collector.
                  </p>

                  <div className="max-w-xs mx-auto">
                    <input
                      type="text"
                      maxLength={7}
                      value={lookupPin}
                      onChange={(e) => setLookupPin(e.target.value.toUpperCase())}
                      placeholder="e.g. 749-210"
                      className="w-full text-center tracking-widest font-mono text-2xl sm:text-3xl font-black p-3.5 border-2 border-purple-300 focus:border-purple-600 rounded-2xl focus:ring-4 focus:ring-purple-100 uppercase"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleLookupTransferByPin()}
                    disabled={isFetchingPin || !lookupPin.trim()}
                    className={`w-full max-w-xs mx-auto min-h-[46px] font-bold py-3 px-4 rounded-xl transition flex items-center justify-center gap-2 text-xs sm:text-sm cursor-pointer shadow-sm ${
                      !lookupPin.trim()
                        ? 'bg-purple-300 text-white cursor-not-allowed'
                        : 'bg-purple-600 hover:bg-purple-700 active:bg-purple-800 text-white'
                    }`}
                  >
                    {isFetchingPin ? 'Searching Hub...' : 'Retrieve Staged Survey CSV'}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* Informational Guidance Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mt-12">
          <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm">
            <h3 className="font-bold text-slate-800 text-xs sm:text-sm mb-1.5 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-600"></span>
              AutoCAD LIST & ID Support
            </h3>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Extracts coordinates directly from AutoCAD command lines, polylines, and point tables while discarding metadata.
            </p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm">
            <h3 className="font-bold text-slate-800 text-xs sm:text-sm mb-1.5 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
              DXF Vector CAD Export
            </h3>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Export standard ASCII DXF files with layers for survey points, boundary lines, and text labels for any CAD software.
            </p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm">
            <h3 className="font-bold text-slate-800 text-xs sm:text-sm mb-1.5 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-sky-600"></span>
              Closed Plot & Pan/Zoom
            </h3>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Automatically closes the 4th side on 4-point parcels, with real-time area calculation, perimeter, and scroll-to-zoom.
            </p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm">
            <h3 className="font-bold text-slate-800 text-xs sm:text-sm mb-1.5 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-600"></span>
              Auto-Detect Duplicates
            </h3>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Scans coordinates within 5mm tolerance, flags loop closure vs redundant shots, and provides one-click deduplication.
            </p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm">
            <h3 className="font-bold text-slate-800 text-xs sm:text-sm mb-1.5 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-purple-600"></span>
              Minna ↔ WGS84 Datum
            </h3>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Standard Nigerian geodetic datum shifts between Clarke 1880 Minna UTM Zones 31N/32N and WGS84 GPS Lat/Long.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
};

export default PointConverter;
