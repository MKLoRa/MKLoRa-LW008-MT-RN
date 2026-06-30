// gpsFixModel.ts

// ==================== LC GPS Fix (L76C) ====================

export type LCGpsFixState = {
  timeout: string;      // 60~600
  pdop: string;         // 25~100
  extrmeMode: boolean;
};

export const DEFAULT_LC_GPS_FIX: LCGpsFixState = {
  timeout: '',
  pdop: '',
  extrmeMode: false,
};

export const SAVE_VALIDATION_MSG_LC_GPS =
  'Opps！Save failed. Please check the input characters and try again.';

export function validateLCGpsFix(s: LCGpsFixState): boolean {
  const t = parseInt(s.timeout, 10);
  const p = parseInt(s.pdop, 10);
  if (!s.timeout || t < 60 || t > 600) {
    return false;
  }
  if (!s.pdop || p < 25 || p > 100) {
    return false;
  }
  return true;
}

// ==================== LR GPS Fix (LR1110) ====================

export const DATA_TYPE_OPTIONS = ['DAS', 'Customer'] as const;
export const POSITIONING_SYSTEM_OPTIONS = ['GPS', 'Beidou', 'GPS&Beidou'] as const;

export type LRGpsFixState = {
  timeout: string;           // 1~5
  threshold: string;         // 4~10
  dataType: number;          // 0:DAS, 1:Customer
  positionSystem: number;    // 0:GPS, 1:Beidou, 2:GPS&Beidou
  aiding: boolean;
  latitude: string;          // -9000000~9000000
  longitude: string;         // -18000000~18000000
  start: boolean;
  end: boolean;
};

export const DEFAULT_LR_GPS_FIX: LRGpsFixState = {
  timeout: '',
  threshold: '',
  dataType: 0,
  positionSystem: 0,
  aiding: false,
  latitude: '',
  longitude: '',
  start: false,
  end: false,
};

export const SAVE_VALIDATION_MSG_LR_GPS =
  'Opps！Save failed. Please check the input characters and try again.';

export function validateLRGpsFix(s: LRGpsFixState): boolean {
  const t = parseInt(s.timeout, 10);
  const th = parseInt(s.threshold, 10);
  if (!s.timeout || t < 1 || t > 5) {
    return false;
  }
  if (!s.threshold || th < 4 || th > 10) {
    return false;
  }
  if (s.dataType < 0 || s.dataType > 1) {
    return false;
  }
  if (s.positionSystem < 0 || s.positionSystem > 2) {
    return false;
  }
  if (s.aiding) {
    const lat = parseInt(s.latitude, 10);
    const lng = parseInt(s.longitude, 10);
    if (!s.latitude || lat < -9000000 || lat > 9000000) {
      return false;
    }
    if (!s.longitude || lng < -18000000 || lng > 18000000) {
      return false;
    }
  }
  return true;
}

export function dataTypeLabel(index: number): string {
  return DATA_TYPE_OPTIONS[index] ?? DATA_TYPE_OPTIONS[0];
}

export function positioningSystemLabel(index: number): string {
  return POSITIONING_SYSTEM_OPTIONS[index] ?? POSITIONING_SYSTEM_OPTIONS[0];
}