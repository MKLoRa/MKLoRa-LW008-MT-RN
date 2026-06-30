import {LoRaWanModem, LoRaWanRegion, MessageType} from '../sdk/MKMTSDKDefines';

export const REGION_OPTIONS = [
  'AS923',
  'AU915',
  'CN470',
  'CN779',
  'EU433',
  'EU868',
  'KR920',
  'IN865',
  'US915',
  'RU864',
] as const;

export const MODEM_OPTIONS = ['ABP', 'OTAA'] as const;
export const CLASS_TYPE_OPTIONS = ['Class A', 'Class C'] as const;
export const MESSAGE_TYPE_OPTIONS = ['Unconfirmed', 'Confirmed'] as const;
export const TRANSMISSIONS_OPTIONS = ['1', '2'] as const;
export const RETRANSMISSION_OPTIONS = ['0', '1', '2', '3'] as const;

/** 对齐 MKMTLoRaSettingConfigModel（不含 Server Platform） */
export type ConnectionSettingsConfig = {
  supportClassType: boolean;
  supportMessageType: boolean;
  supportMaxRetransmissionTimes: boolean;
};

export const DEFAULT_CONNECTION_SETTINGS_CONFIG: ConnectionSettingsConfig = {
  supportClassType: false,
  supportMessageType: true,
  supportMaxRetransmissionTimes: false,
};

/** 1=ABP, 2=OTAA (iOS model) */
export type ConnectionSettingsState = {
  modem: number;
  devEUI: string;
  appEUI: string;
  appKey: string;
  devAddr: string;
  appSKey: string;
  nwkSKey: string;
  region: number;
  messageType: number;
  classType: number;
  needAdvanceSetting: boolean;
  advancedStatus: boolean;
  CHL: number;
  CHH: number;
  dutyIsOn: boolean;
  join: number;
  adrIsOn: boolean;
  transmissions: number;
  DRL: number;
  DRH: number;
  retransmission: number;
  ackLimit: string;
  ackDelay: string;
};

export const DEFAULT_CONNECTION_SETTINGS: ConnectionSettingsState = {
  modem: 1,
  devEUI: '',
  appEUI: '',
  appKey: '',
  devAddr: '',
  appSKey: '',
  nwkSKey: '',
  region: 0,
  messageType: 0,
  classType: 0,
  needAdvanceSetting: true,
  advancedStatus: false,
  CHL: 0,
  CHH: 15,
  dutyIsOn: false,
  join: 0,
  adrIsOn: true,
  transmissions: 0,
  DRL: 0,
  DRH: 0,
  retransmission: 0,
  ackLimit: '1',
  ackDelay: '1',
};

export function exchangeRegionFromDevice(deviceRegion: number): number {
  if (deviceRegion >= 0 && deviceRegion <= 9) {
    return deviceRegion;
  }
  return 0;
}

export function configRegionValue(region: number): LoRaWanRegion {
  if (region >= 0 && region <= 9) {
    return region as LoRaWanRegion;
  }
  return LoRaWanRegion.AS923;
}

export function deviceModemToUiModel(deviceModem: number): number {
  if (deviceModem === 1 || deviceModem === 2) {
    return deviceModem;
  }
  return deviceModem === 0 ? 2 : 1;
}

export function uiModemToDeviceModem(uiModem: number): LoRaWanModem {
  return (uiModem - 1) as LoRaWanModem;
}

export function uiMessageTypeToDevice(messageType: number): MessageType {
  return messageType === 1 ? MessageType.Confirm : MessageType.Unconfirm;
}

function loadStringWithMaxValue(max: number): string[] {
  return Array.from({length: max + 1}, (_, i) => String(i));
}

export function chlValueList(region: number): string[] {
  if (region === 1 || region === 8) {
    return loadStringWithMaxValue(63);
  }
  if (region === 2) {
    return loadStringWithMaxValue(95);
  }
  if (region === 3 || region === 4 || region === 5 || region === 6 || region === 7) {
    return loadStringWithMaxValue(2);
  }
  return loadStringWithMaxValue(1);
}

export function chhValueList(region: number, chl: number): string[] {
  const list = chlValueList(region);
  return list.slice(chl);
}

export function drValueList(region: number): string[] {
  if (region === 0) {
    return ['2', '3', '4', '5'];
  }
  if (region === 1) {
    return ['2', '3', '4', '5', '6'];
  }
  if (region === 8) {
    return loadStringWithMaxValue(4);
  }
  return loadStringWithMaxValue(5);
}

export function drlValueList(region: number): string[] {
  return drValueList(region);
}

export function drhValueList(region: number, drl: number): string[] {
  const list = drlValueList(region);
  const lowIndex = Math.max(
    0,
    list.findIndex(v => Number(v) === drl),
  );
  return list.slice(lowIndex);
}

export function indexInList(list: string[], value: number): number {
  const idx = list.findIndex(v => Number(v) === value);
  return idx >= 0 ? idx : 0;
}

export function showCHSection(region: number): boolean {
  return region === 1 || region === 2 || region === 8;
}

export function showDutySection(region: number): boolean {
  return region === 3 || region === 4 || region === 5 || region === 9;
}

export function showJoinSection(region: number): boolean {
  return (
    region === 2 ||
    region === 3 ||
    region === 4 ||
    region === 5 ||
    region === 6 ||
    region === 7 ||
    region === 9
  );
}

/** 对齐 iOS configAdvanceSettingDefaultParams (Third Party NS) */
export function advanceDefaultsForRegion(
  region: number,
): Partial<ConnectionSettingsState> {
  const next: Partial<ConnectionSettingsState> = {
    CHL: 0,
    CHH: 15,
    dutyIsOn: false,
    adrIsOn: true,
    join: 0,
    DRL: 0,
    DRH: 0,
  };

  if (region === 1 || region === 8) {
    next.CHL = 8;
    next.CHH = 15;
  } else if (region === 2) {
    next.CHH = 7;
  } else if (region === 3 || region === 4 || region === 5 || region === 6 || region === 7) {
    next.CHH = 2;
  } else if (region === 0 || region === 9) {
    next.CHH = 1;
  }

  if (region === 0 || region === 1) {
    next.join = 2;
    next.DRL = 2;
    next.DRH = 2;
  }

  return next;
}

const HEX_RE = /^[0-9a-fA-F]*$/;

export function isValidHex(s: string, len?: number): boolean {
  if (!s || !HEX_RE.test(s)) {
    return false;
  }
  if (len != null && s.length !== len) {
    return false;
  }
  return true;
}

export function filterDigits(text: string, maxLength: number): string {
  return text.replace(/\D/g, '').slice(0, maxLength);
}

/** 对齐 iOS MKMTLoRaSettingModel checkParams */
export function validateConnectionSettings(s: ConnectionSettingsState): boolean {
  if (s.modem !== 1 && s.modem !== 2) {
    return false;
  }
  if (!isValidHex(s.devEUI, 16) || !isValidHex(s.appEUI, 16)) {
    return false;
  }
  if (s.modem === 1) {
    if (
      !isValidHex(s.devAddr, 8) ||
      !isValidHex(s.nwkSKey, 32) ||
      !isValidHex(s.appSKey, 32)
    ) {
      return false;
    }
  } else if (!isValidHex(s.appKey, 32)) {
    return false;
  }
  if (s.region < 0 || s.region > 9) {
    return false;
  }
  if (s.messageType !== 0 && s.messageType !== 1) {
    return false;
  }
  if (!s.needAdvanceSetting) {
    return true;
  }

  if (showCHSection(s.region)) {
    if (s.CHL < 0 || s.CHL > 95 || s.CHH < s.CHL || s.CHH > 95) {
      return false;
    }
  }
  if (showJoinSection(s.region)) {
    if (s.join < 0 || s.join > 5) {
      return false;
    }
  }
  if (s.retransmission < 0 || s.retransmission > 3) {
    return false;
  }
  if (s.DRL < 0 || s.DRL > 6 || s.DRH < s.DRL || s.DRH > 6) {
    return false;
  }
  if (s.transmissions < 0 || s.transmissions > 1) {
    return false;
  }
  const limit = Number(s.ackLimit);
  const delay = Number(s.ackDelay);
  if (!s.ackLimit || limit < 1 || limit > 255) {
    return false;
  }
  if (!s.ackDelay || delay < 1 || delay > 255) {
    return false;
  }
  return true;
}

export const SAVE_VALIDATION_MSG =
  'Opps！Save failed. Please check the input characters and try again.';
