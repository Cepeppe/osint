// Military ICAO hex ranges - STRICT military-only sub-ranges
// Country-wide blocks include ALL aircraft (civil + military).
// Only include ranges that are specifically allocated to military.
const MILITARY_HEX_RANGES: Array<{ start: number; end: number; country: string }> = [
  // United States DoD
  { start: 0xADF7C8, end: 0xAFFFFF, country: 'US' },
  // United Kingdom RAF
  { start: 0x43C000, end: 0x43CFFF, country: 'UK' },
  // France military
  { start: 0x3A8000, end: 0x3A9FFF, country: 'FR' },
  // Germany Luftwaffe
  { start: 0x3F4000, end: 0x3F5FFF, country: 'DE' },
  // Australia RAAF
  { start: 0x7CF800, end: 0x7CFFFF, country: 'AU' },
  // Canada military
  { start: 0xC0CDF9, end: 0xC0FFFF, country: 'CA' },
  // NATO
  { start: 0x0A4000, end: 0x0A4FFF, country: 'NATO' },
];

// Military callsign prefixes (high confidence - these are exclusively military)
const MILITARY_CALLSIGN_PREFIXES = [
  'RCH',    // US Air Mobility Command (C-17, C-5)
  'EVAC',   // US Aeromedical evacuation
  'DOOM',   // US B-52 / bomber
  'KNIFE',  // US special operations
  'FORTE',  // US Global Hawk (RQ-4)
  'HOMER',  // US P-8 Poseidon
  'NATO',   // NATO operations
  'NAVY',   // US Navy
  'DUKE',   // US military
  'TOPCAT', // US military
  'SPAR',   // US government (SAM)
  'MOOSE',  // US KC-135
  'SWIFT',  // UK RAF
  'ASCOT',  // UK RAF
  'GAF',    // German Air Force
  'BAF',    // Belgian Air Force
  'FAF',    // French Air Force
  'IAM',    // Italian Air Force
  'PLF',    // Polish Air Force
  'RRR',    // Royal Australian Air Force
  'CANF',   // Canadian Air Force
  'TUAF',   // Turkish Air Force
  'RFR',    // Russian Air Force
  'CFC',    // Chinese military
];

// Military aircraft type designators
const MILITARY_AIRCRAFT_TYPES = new Set([
  'C17', 'C5M', 'C5', 'KC135', 'KC10', 'KC46', 'B52', 'B1', 'B2',
  'F15', 'F16', 'F18', 'F22', 'F35', 'A10', 'E3', 'E6', 'E8', 'P8',
  'RC135', 'EC130', 'MC130', 'AC130', 'V22', 'CV22', 'MV22',
  'RQ4', 'MQ9', 'MQ1', 'C40', 'C32', 'C37', 'C20',
  'UH60', 'CH47', 'AH64', 'AH1',
  'SU27', 'SU30', 'SU34', 'SU35', 'SU57', 'MIG29', 'MIG31',
  'TU95', 'TU160', 'TU22', 'IL76', 'IL78', 'AN124',
  'KA52', 'MI24', 'MI28',
  'EF2K', 'RFAL', 'A400',
  'EUFI', 'HAWK',
]);

export function isMilitaryHex(icaoHex: string): { isMilitary: boolean; country?: string } {
  const hexNum = parseInt(icaoHex, 16);
  for (const range of MILITARY_HEX_RANGES) {
    if (hexNum >= range.start && hexNum <= range.end) {
      return { isMilitary: true, country: range.country };
    }
  }
  return { isMilitary: false };
}

export function isMilitaryCallsign(callsign: string): boolean {
  if (!callsign) return false;
  const cs = callsign.trim().toUpperCase();
  return MILITARY_CALLSIGN_PREFIXES.some(prefix => cs.startsWith(prefix));
}

export function isMilitaryAircraftType(typeCode: string): boolean {
  if (!typeCode) return false;
  return MILITARY_AIRCRAFT_TYPES.has(typeCode.trim().toUpperCase());
}

export function classifyAircraft(icaoHex: string, callsign: string, typeCode?: string): {
  isMilitary: boolean;
  militaryCountry?: string;
  confidence: 'high' | 'medium' | 'low';
} {
  const hexResult = isMilitaryHex(icaoHex);
  const callsignMatch = isMilitaryCallsign(callsign);
  const typeMatch = typeCode ? isMilitaryAircraftType(typeCode) : false;

  const matchCount = [hexResult.isMilitary, callsignMatch, typeMatch].filter(Boolean).length;

  if (matchCount >= 2) {
    return { isMilitary: true, militaryCountry: hexResult.country, confidence: 'high' };
  }
  // Single match: only count as military if it's a callsign or hex match (not just type alone)
  if (callsignMatch || (hexResult.isMilitary && matchCount === 1)) {
    return { isMilitary: true, militaryCountry: hexResult.country, confidence: 'medium' };
  }
  return { isMilitary: false, confidence: 'low' };
}
