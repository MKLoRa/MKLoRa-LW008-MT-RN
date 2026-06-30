import {PositioningStrategy} from '../sdk/MKMTSDKDefines';

export const SAVE_VALIDATION_MSG_AUXILIARY =
  'Opps！Save failed. Please check the input characters and try again.';

export const ALARM_TYPE_OPTIONS = ['NO', 'Alert', 'SOS'] as const;

export const ALERT_TRIGGER_MODE_OPTIONS = [
  'Single Click',
  'Double Click',
  'Long Press 1s',
  'Long Press 2s',
  'Long Press 3s',
] as const;

export const SOS_TRIGGER_MODE_OPTIONS = [
  'Double Click',
  'Triple Click',
  'Long Press 1s',
  'Long Press 2s',
  'Long Press 3s',
] as const;

export type DownlinkState = {strategy: number};

export type VibrationState = {
  isOn: boolean;
  reportInterval: string;
  shockTimeout: string;
};

export type ManDownState = {
  isOn: boolean;
  timeout: string;
};

export function filterSignedInt(raw: string, maxLength = 4): string {
  let s = raw.replace(/[^0-9-]/g, '');
  if (s.includes('-')) {
    s = (s.startsWith('-') ? '-' : '') + s.replace(/-/g, '');
  }
  return s.slice(0, maxLength);
}

export function validateVibration(state: VibrationState): boolean {
  const r = parseInt(state.reportInterval, 10);
  const to = parseInt(state.shockTimeout, 10);
  if (
    !state.reportInterval ||
    Number.isNaN(r) ||
    r < 3 ||
    r > 255 ||
    !state.shockTimeout ||
    Number.isNaN(to) ||
    to < 1 ||
    to > 20
  ) {
    return false;
  }
  return true;
}

export function validateManDown(state: ManDownState): boolean {
  const timeout = parseInt(state.timeout, 10);
  if (!state.timeout || Number.isNaN(timeout) || timeout < 1 || timeout > 8760) {
    return false;
  }
  return true;
}

export function clampStrategy(index: number): PositioningStrategy {
  if (index < 0 || index > PositioningStrategy.WiFiAndBleAndGps) {
    return PositioningStrategy.BLE;
  }
  return index as PositioningStrategy;
}
