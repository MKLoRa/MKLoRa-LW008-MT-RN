import {TxPower} from '../sdk/MKMTSDKDefines';

export type BleSettingsState = {
  advName: string;
  timeout: string;
  needPassword: boolean;
  txPower: TxPower;
};

export const DEFAULT_BLE_SETTINGS: BleSettingsState = {
  advName: '',
  timeout: '',
  needPassword: false,
  txPower: TxPower.Neg4dBm,
};

export const SAVE_VALIDATION_MSG_BLE_SETTINGS =
  'Opps！Save failed. Please check the input characters and try again.';

const TX_POWER_LABELS: Record<TxPower, string> = {
  [TxPower.Neg40dBm]: '-40dBm',
  [TxPower.Neg20dBm]: '-20dBm',
  [TxPower.Neg16dBm]: '-16dBm',
  [TxPower.Neg12dBm]: '-12dBm',
  [TxPower.Neg8dBm]: '-8dBm',
  [TxPower.Neg4dBm]: '-4dBm',
  [TxPower.dBm0]: '0dBm',
  [TxPower.dBm2]: '2dBm',
  [TxPower.dBm3]: '3dBm',
  [TxPower.dBm4]: '4dBm',
  [TxPower.dBm5]: '5dBm',
  [TxPower.dBm6]: '6dBm',
  [TxPower.dBm7]: '7dBm',
  [TxPower.dBm8]: '8dBm',
};

export function txPowerLabel(power: TxPower): string {
  return TX_POWER_LABELS[power] ?? '0dBm';
}

/** 设备读回为 dBm 文案（MKMTTaskAdopter fetchTxPowerValueString） */
export function txPowerFromLabel(label: string): TxPower {
  const entry = Object.entries(TX_POWER_LABELS).find(([, v]) => v === label);
  if (entry) {
    return Number(entry[0]) as TxPower;
  }
  return TxPower.Neg4dBm;
}

export function validateBleSettings(state: BleSettingsState): boolean {
  if (state.advName.length > 16) {
    return false;
  }
  const timeout = parseInt(state.timeout, 10);
  if (!state.timeout || Number.isNaN(timeout) || timeout < 1 || timeout > 60) {
    return false;
  }
  return true;
}

export function validateBleSettingsOrMessage(
  state: BleSettingsState,
): string | null {
  if (!validateBleSettings(state)) {
    return SAVE_VALIDATION_MSG_BLE_SETTINGS;
  }
  return null;
}