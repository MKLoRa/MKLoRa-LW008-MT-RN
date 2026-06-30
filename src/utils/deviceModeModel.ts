import {DeviceMode, PositioningStrategy} from '../sdk/MKMTSDKDefines';

export const DEVICE_MODE_OPTIONS = [
  'Standby Mode',
  'Timing Mode',
  'Periodic Mode',
  'Motion Mode',
] as const;

export const POSITIONING_STRATEGY_IN_TRIP_OPTIONS = [
  'WIFI',
  'BLE',
  'GPS',
  'WIFI+GPS',
  'BLE+GPS',
  'WIFI+BLE',
  'WIFI+BLE+GPS',
] as const;

export function positioningStrategyInTripLabel(index: number): string {
  return (
    POSITIONING_STRATEGY_IN_TRIP_OPTIONS[index] ??
    POSITIONING_STRATEGY_IN_TRIP_OPTIONS[0]
  );
}

export function deviceModeFromPickerIndex(index: number): DeviceMode {
  return index as DeviceMode;
}

export function pickerIndexFromDeviceMode(mode: number): number {
  if (mode < 0 || mode > DeviceMode.Motion) {
    return 0;
  }
  return mode;
}

// ==================== Timing Mode ====================

/** Timing Mode 时间点模型 */
export type TimingTimePoint = {
  hour: number;        // 0~23
  minuteGear: number;  // 0:00  1:15  2:30  3:45
};

/** Timing Mode 状态 */
export type TimingModeState = {
  strategy: number;     // PositioningStrategy
  pointList: TimingTimePoint[];
};

export const DEFAULT_TIMING_MODE: TimingModeState = {
  strategy: PositioningStrategy.BLE,
  pointList: [],
};

export const SAVE_VALIDATION_MSG_TIMING =
  'Opps！Save failed. Please check the input characters and try again.';

/** Timing Mode：0–23 时 */
export const HOUR_OPTIONS = Array.from({length: 24}, (_, i) =>
  i < 10 ? `0${i}` : String(i),
);

/** 分钟档位：0:00, 1:15, 2:30, 3:45 */
export const MINUTE_GEAR_OPTIONS = ['00', '15', '30', '45'];

/** 获取分钟档位对应的分钟数 */
export function minuteGearToMinutes(gear: number): number {
  return gear * 15;
}

/** 获取分钟对应的档位 */
export function minutesToMinuteGear(minutes: number): number {
  return Math.round(minutes / 15);
}

/** 验证 Timing Mode 时间点 */
export function validateTimingPoints(points: TimingTimePoint[]): boolean {
  if (points.length > 10) {
    return false;
  }
  for (const p of points) {
    if (p.hour < 0 || p.hour > 23) {
      return false;
    }
    if (p.minuteGear < 0 || p.minuteGear > 3) {
      return false;
    }
  }
  return true;
}

// ==================== Time-Segmented Mode ====================

export type TimeSegmentedPeriod = {
  startHour: number;
  startMinuteGear: number;
  endHour: number;
  endMinuteGear: number;
  interval: string;
};

// ==================== Motion Mode ====================

export type MotionModeState = {
  fixOnStart: boolean;
  numberOfFixOnStart: string;
  posStrategyOnStart: number;
  fixInTrip: boolean;
  reportIntervalInTrip: string;
  posStrategyInTrip: number;
  fixOnEnd: boolean;
  tripEndTimeout: string;
  numberOfFixOnEnd: string;
  reportIntervalOnEnd: string;
  posStrategyOnEnd: number;
  notifyEventOnStart: boolean;
  notifyEventInTrip: boolean;
  notifyEventOnEnd: boolean;
};

export const DEFAULT_MOTION_MODE: MotionModeState = {
  fixOnStart: false,
  numberOfFixOnStart: '',
  posStrategyOnStart: 1,
  fixInTrip: false,
  reportIntervalInTrip: '',
  posStrategyInTrip: 1,
  fixOnEnd: false,
  tripEndTimeout: '',
  numberOfFixOnEnd: '',
  reportIntervalOnEnd: '',
  posStrategyOnEnd: 1,
  notifyEventOnStart: false,
  notifyEventInTrip: false,
  notifyEventOnEnd: false,
};

export const SAVE_VALIDATION_MSG =
  'Opps！Save failed. Please check the input characters and try again.';

export function validatePeriodicInterval(interval: string): boolean {
  const n = parseInt(interval, 10);
  return !!interval && !Number.isNaN(n) && n >= 1 && n <= 14400;
}

export function validateMotionMode(s: MotionModeState): boolean {
  const nStart = parseInt(s.numberOfFixOnStart, 10);
  const nTrip = parseInt(s.reportIntervalInTrip, 10);
  const nTimeout = parseInt(s.tripEndTimeout, 10);
  const nEndNum = parseInt(s.numberOfFixOnEnd, 10);
  const nEnd = parseInt(s.reportIntervalOnEnd, 10);
  
  if (!s.numberOfFixOnStart || nStart < 1 || nStart > 255) {
    return false;
  }
  if (!s.reportIntervalInTrip || nTrip < 10 || nTrip > 86400) {
    return false;
  }
  if (!s.tripEndTimeout || nTimeout < 3 || nTimeout > 180) {
    return false;
  }
  if (!s.numberOfFixOnEnd || nEndNum < 1 || nEndNum > 255) {
    return false;
  }
  if (!s.reportIntervalOnEnd || nEnd < 10 || nEnd > 300) {
    return false;
  }
  return true;
}