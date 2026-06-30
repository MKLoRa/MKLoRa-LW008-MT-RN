import {BluetoothFixMechanism, PHYMode} from '../sdk/MKMTSDKDefines';

export const BLE_FIX_MECHANISM_OPTIONS = [
  'Time Priority',
  'RSSI Priority',
] as const;

export const PHY_MODE_OPTIONS = [
  '1M PHY (BLE 4.x)',
  '1M PHY (BLE 5)',
  '1M PHY (BLE 4.x + BLE 5)',
  'Coded PHY (BLE 5)',
] as const;

export const FILTER_RELATIONSHIP_OPTIONS = [
  'Null',
  'Only MAC',
  'Only ADV Name',
  'Only Raw Data',
  'ADV Name & Raw Data',
  'MAC & ADV Name & Raw Data',
  'ADV Name | Raw Data',
] as const;

export type BleFixState = {
  timeout: string;        // 1~10
  number: string;         // 1~5
  priority: number;       // 0:Time Priority, 1:RSSI Priority
  rssi: number;           // -127~0
  phy: number;            // 0~3
  relationship: number;   // 0~6
};

export const DEFAULT_BLE_FIX: BleFixState = {
  timeout: '',
  number: '',
  priority: BluetoothFixMechanism.TimePriority,
  rssi: -127,
  phy: PHYMode.BLE4,
  relationship: 0,
};

export const SAVE_VALIDATION_MSG_BLE_FIX =
  'Opps！Save failed. Please check the input characters and try again.';

export function validateBleFix(s: BleFixState): boolean {
  const t = parseInt(s.timeout, 10);
  const n = parseInt(s.number, 10);
  if (!s.timeout || t < 1 || t > 10) {
    return false;
  }
  if (!s.number || n < 1 || n > 5) {
    return false;
  }
  if (s.rssi < -127 || s.rssi > 0) {
    return false;
  }
  if (s.priority < 0 || s.priority > 1) {
    return false;
  }
  if (s.phy < 0 || s.phy > 3) {
    return false;
  }
  if (s.relationship < 0 || s.relationship > 6) {
    return false;
  }
  return true;
}

export function mechanismLabel(index: number): string {
  return BLE_FIX_MECHANISM_OPTIONS[index] ?? BLE_FIX_MECHANISM_OPTIONS[0];
}

export function phyModeLabel(index: number): string {
  return PHY_MODE_OPTIONS[index] ?? PHY_MODE_OPTIONS[0];
}

export function filterRelationshipLabel(index: number): string {
  return FILTER_RELATIONSHIP_OPTIONS[index] ?? FILTER_RELATIONSHIP_OPTIONS[0];
}