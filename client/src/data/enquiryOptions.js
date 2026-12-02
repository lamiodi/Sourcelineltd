export const WHATSAPP_NUMBER = '2348034618227';

export const SERVICE_OPTIONS = [
  { id: 'Boundary & Land Survey', label: 'Boundary & Land Survey', hint: 'Demarcation, beacons & C of O' },
  { id: 'Land Verification & Charting', label: 'Land Verification', hint: 'Check acquisition & zoning status' },
  { id: 'Topographic Survey', label: 'Topographic Survey', hint: 'Contours, elevations & drainage' },
  { id: 'Engineering & Setting Out', label: 'Engineering Survey', hint: 'Site control & construction layout' },
  { id: 'Drone & GIS Mapping', label: 'Drone & GIS Mapping', hint: 'Aerial orthophotos & spatial data' },
  { id: 'Estate Layout & Partitioning', label: 'Estate Layout', hint: 'Multi-plot subdivision & roads' },
];

export const LOCATION_OPTIONS = [
  'Sangotedo / Ajah',
  'Ibeju-Lekki',
  'Epe',
  'Lekki / Ikoyi / VI',
  'Ogun State',
  'Other Location',
];

export const LAND_SIZE_OPTIONS = [
  '1 Plot',
  '2–5 Plots',
  '1 Acre+',
  'Estate / Hectares',
  'Not Sure Yet',
];

export const URGENCY_OPTIONS = [
  'Urgent (This Week)',
  'Within 2 Weeks',
  'Planning Ahead',
];

/**
 * Builds a pre-filled WhatsApp click-to-chat URL containing only the populated inquiry options.
 */
export function buildWhatsAppBriefUrl({
  reqId,
  serviceType,
  location,
  landSize,
  urgency,
  name,
  phone,
  email,
  message,
} = {}) {
  const header = reqId
    ? `*New Survey Request [${reqId}]*`
    : '*Quick Survey Brief — Sourceline Limited*';

  const lines = [header, ''];
  if (serviceType) lines.push(`*Service:* ${serviceType}`);
  if (location) lines.push(`*Location:* ${location}`);
  if (landSize) lines.push(`*Land Size:* ${landSize}`);
  if (urgency) lines.push(`*Timeline:* ${urgency}`);
  if (name) lines.push(`*Name:* ${name}`);
  if (phone) lines.push(`*Phone:* ${phone}`);
  if (email) lines.push(`*Email:* ${email}`);
  if (message && message.trim()) {
    lines.push('', '*Notes:*', message.trim());
  }

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
}
