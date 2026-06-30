/**
 * MKMTSDKDataAdopter — TypeScript port of MKMTSDKDataAdopter.m
 */

import {
  binaryByHex,
  fetchHexValue,
  getDecimalStringWithHex,
  getDecimalWithHex,
  getHexByBinary,
} from '../utils/BleHexUtils';
import {
  BluetoothFixMechanism,
  DeviceMode,
  FilterByOther,
  LoRaWanRegion,
  PositioningStrategy,
  TxPower,
  DataFormat,
  PHYMode,
  PositioningSystem,
} from './MKMTSDKDefines';
import {utf8Decode} from '../utils/base64';

// ==================== Tx Power ====================

export function fetchTxPowerValueString(content: string): string {
  const map: Record<string, string> = {
    '08': '8dBm',
    '07': '7dBm',
    '06': '6dBm',
    '05': '5dBm',
    '04': '4dBm',
    '03': '3dBm',
    '02': '2dBm',
    '00': '0dBm',
    'fc': '-4dBm',
    'f8': '-8dBm',
    'f4': '-12dBm',
    'f0': '-16dBm',
    'ec': '-20dBm',
    'd8': '-40dBm',
  };
  return map[content.toLowerCase()] ?? '0dBm';
}

export function fetchTxPower(txPower: TxPower): string {
  const map: Record<number, string> = {
    [TxPower.dBm8]: '08',
    [TxPower.dBm7]: '07',
    [TxPower.dBm6]: '06',
    [TxPower.dBm5]: '05',
    [TxPower.dBm4]: '04',
    [TxPower.dBm3]: '03',
    [TxPower.dBm2]: '02',
    [TxPower.dBm0]: '00',
    [TxPower.Neg4dBm]: 'fc',
    [TxPower.Neg8dBm]: 'f8',
    [TxPower.Neg12dBm]: 'f4',
    [TxPower.Neg16dBm]: 'f0',
    [TxPower.Neg20dBm]: 'ec',
    [TxPower.Neg40dBm]: 'd8',
  };
  return map[txPower] ?? '00';
}

// ==================== Data Format ====================

export function fetchDataFormatString(dataType: DataFormat): string {
  switch (dataType) {
    case DataFormat.DAS:
      return '00';
    case DataFormat.Customer:
      return '01';
    default:
      return '00';
  }
}

// ==================== PHY Mode ====================

export function fetchPHYTypeString(mode: PHYMode): string {
  switch (mode) {
    case PHYMode.BLE4:
      return '00';
    case PHYMode.BLE5:
      return '01';
    case PHYMode.BLE4AndBLE5:
      return '02';
    case PHYMode.CodedBLE5:
      return '03';
    default:
      return '00';
  }
}

// ==================== 过滤 MAC 列表 ====================

export function parseFilterMacList(content: string): string[] {
  if (!content || content.length < 4) {
    return [];
  }
  let index = 0;
  const dataList: string[] = [];
  for (let i = 0; i < content.length; i++) {
    if (index >= content.length) {
      break;
    }
    const subLen = getDecimalWithHex(content, index, 2);
    index += 2;
    if (content.length < index + subLen * 2) {
      break;
    }
    dataList.push(content.substring(index, index + subLen * 2));
    index += subLen * 2;
  }
  return dataList;
}

// ==================== 过滤 Adv Name 列表 ====================

export function parseFilterAdvNameList(
  contentList: Uint8Array[] | null | undefined,
): string[] {
  if (!contentList?.length) {
    return [];
  }
  const totalLen = contentList.reduce((n, c) => n + c.length, 0);
  const merged = new Uint8Array(totalLen);
  let offset = 0;
  for (const chunk of contentList) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }
  const names: string[] = [];
  let index = 0;
  while (index < merged.length) {
    const subLen = merged[index];
    if (subLen <= 0 || index + 1 + subLen > merged.length) {
      break;
    }
    const sub = merged.subarray(index + 1, index + 1 + subLen);
    try {
      const name = utf8Decode(sub);
      if (name) {
        names.push(name);
      }
    } catch {
      /* skip invalid utf8 */
    }
    index += subLen + 1;
  }
  return names;
}

// ==================== 过滤 URL 内容 ====================

export function parseFilterUrlContent(
  contentList: Uint8Array[] | null | undefined,
): string {
  if (!contentList?.length) {
    return '';
  }
  const totalLen = contentList.reduce((n, c) => n + c.length, 0);
  const merged = new Uint8Array(totalLen);
  let offset = 0;
  for (const chunk of contentList) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }
  try {
    const url = utf8Decode(merged);
    return url || '';
  } catch {
    return '';
  }
}

// ==================== Other 过滤关系 ====================

export function parseOtherRelationship(other: string): string {
  const map: Record<string, string> = {
    '00': '0',
    '01': '1',
    '02': '2',
    '03': '3',
    '04': '4',
    '05': '5',
  };
  return map[other] ?? '0';
}

export function parseOtherRelationshipToCmd(relationship: FilterByOther): string {
  switch (relationship) {
    case FilterByOther.A:
      return '00';
    case FilterByOther.AB:
      return '01';
    case FilterByOther.AOrB:
      return '02';
    case FilterByOther.ABC:
      return '03';
    case FilterByOther.ABOrC:
      return '04';
    case FilterByOther.AOrBOrC:
      return '05';
    default:
      return '00';
  }
}

// ==================== Other 过滤条件列表 ====================

export function parseOtherFilterConditionList(content: string): Array<{
  type: string;
  start: string;
  end: string;
  data: string;
}> {
  if (!content || content.length < 4) {
    return [];
  }
  let index = 0;
  const dataList: Array<{type: string; start: string; end: string; data: string}> = [];
  for (let i = 0; i < content.length; i++) {
    if (index >= content.length) {
      break;
    }
    const subLen = getDecimalWithHex(content, index, 2);
    index += 2;
    if (content.length < index + subLen * 2) {
      break;
    }
    const subContent = content.substring(index, index + subLen * 2);
    dataList.push({
      type: subContent.substring(0, 2),
      start: getDecimalStringWithHex(subContent, 2, 2),
      end: getDecimalStringWithHex(subContent, 4, 2),
      data: subContent.substring(6) || '',
    });
    index += subLen * 2;
  }
  return dataList;
}

// ==================== BLEFilterRawDataProtocol ====================

export interface BLEFilterRawDataProtocol {
  dataType?: string;
  minIndex: number;
  maxIndex: number;
  rawData: string;
}

export function isConfirmRawFilterProtocol(
  protocol: BLEFilterRawDataProtocol,
): boolean {
  if (!protocol.dataType) {
    protocol.dataType = '00';
  }
  if (protocol.dataType === '00') {
    protocol.minIndex = 0;
    protocol.maxIndex = 0;
  }
  if (!protocol.dataType || protocol.dataType.length !== 2 || !/^[0-9A-Fa-f]{2}$/.test(protocol.dataType)) {
    return false;
  }
  if (protocol.minIndex === 0 && protocol.maxIndex === 0) {
    if (!protocol.rawData || protocol.rawData.length > 58 || protocol.rawData.length % 2 !== 0 || !/^[0-9A-Fa-f]*$/.test(protocol.rawData)) {
      return false;
    }
    return true;
  }
  if (protocol.minIndex < 0 || protocol.minIndex > 29 || protocol.maxIndex < 0 || protocol.maxIndex > 29) {
    return false;
  }
  if (protocol.minIndex === 0 && protocol.maxIndex !== 0) {
    return false;
  }
  if (protocol.maxIndex < protocol.minIndex) {
    return false;
  }
  if (!protocol.rawData || protocol.rawData.length > 58 || !/^[0-9A-Fa-f]*$/.test(protocol.rawData)) {
    return false;
  }
  const totalLen = (protocol.maxIndex - protocol.minIndex + 1) * 2;
  if (protocol.rawData.length !== totalLen) {
    return false;
  }
  return true;
}

// ==================== 设备模式 ====================

export function fetchDeviceModeValue(deviceMode: DeviceMode): string {
  switch (deviceMode) {
    case DeviceMode.Standby:
      return '01';
    case DeviceMode.Timing:
      return '02';
    case DeviceMode.Periodic:
      return '03';
    case DeviceMode.Motion:
      return '04';
    default:
      return '01';
  }
}

// ==================== 定位策略 ====================

export function fetchPositioningStrategyCommand(strategy: PositioningStrategy): string {
  switch (strategy) {
    case PositioningStrategy.WiFi:
      return '00';
    case PositioningStrategy.BLE:
      return '01';
    case PositioningStrategy.GPS:
      return '02';
    case PositioningStrategy.WiFiAndGps:
      return '03';
    case PositioningStrategy.BleAndGps:
      return '04';
    case PositioningStrategy.WiFiAndBle:
      return '05';
    case PositioningStrategy.WiFiAndBleAndGps:
      return '06';
    default:
      return '00';
  }
}

// ==================== LoRaWAN 频段 ====================

export function lorawanRegionString(region: LoRaWanRegion): string {
  switch (region) {
    case LoRaWanRegion.AS923:
      return '00';
    case LoRaWanRegion.AU915:
      return '01';
    case LoRaWanRegion.CN470:
      return '02';
    case LoRaWanRegion.CN779:
      return '03';
    case LoRaWanRegion.EU433:
      return '04';
    case LoRaWanRegion.EU868:
      return '05';
    case LoRaWanRegion.KR920:
      return '06';
    case LoRaWanRegion.IN865:
      return '07';
    case LoRaWanRegion.US915:
      return '08';
    case LoRaWanRegion.RU864:
      return '09';
    default:
      return '00';
  }
}

// ==================== 指示灯设置 ====================

export interface IndicatorSettings {
  LowPower: boolean;
  NetworkCheck: boolean;
  InFix: boolean;
  FixSuccessful: boolean;
  FailToFix: boolean;
}

export function fetchIndicatorSettings(content: string): IndicatorSettings {
  const binary = binaryByHex(content.substring(0, 2));
  const lowPower = binary.length > 7 && binary.charAt(7) === '1';
  const networkCheck = binary.length > 6 && binary.charAt(6) === '1';
  const inFix = binary.length > 5 && binary.charAt(5) === '1';
  const fixSuccessful = binary.length > 4 && binary.charAt(4) === '1';
  const failToFix = binary.length > 3 && binary.charAt(3) === '1';

  return {
    LowPower: lowPower,
    NetworkCheck: networkCheck,
    InFix: inFix,
    FixSuccessful: fixSuccessful,
    FailToFix: failToFix,
  };
}

export function parseIndicatorSettingsCommand(
  mode: IndicatorSettings,
): string {
  const lowPower = mode.LowPower ? '1' : '0';
  const networkCheck = mode.NetworkCheck ? '1' : '0';
  const inFix = mode.InFix ? '1' : '0';
  const fixSuccessful = mode.FixSuccessful ? '1' : '0';
  const failToFix = mode.FailToFix ? '1' : '0';

  // 对齐 iOS: @"000" + FailToFix + FixSuccessful + InFix + NetworkCheck + LowPower
  const binary = `000${failToFix}${fixSuccessful}${inFix}${networkCheck}${lowPower}`;
  return getHexByBinary(binary);
}

// ==================== 定时模式时间点 ====================

export interface TimingModeReportingTimePointProtocol {
  hour: number;       // 0~23
  minuteGear: number; // 0:00  1:15  2:30  3:45
}

export function parseTimingModeReportingTimePoint(
  content: string,
): TimingModeReportingTimePointProtocol[] {
  if (!content || content.length < 2) {
    return [];
  }
  if (content === '00') {
    return [];
  }
  const totalByte = content.length / 2;
  const tempList: TimingModeReportingTimePointProtocol[] = [];
  for (let i = 0; i < totalByte; i++) {
    const tempString = content.substring(i * 2, i * 2 + 2);
    const tempValue = getDecimalWithHex(tempString, 0, tempString.length);
    let hour = 0;
    let minuteGear = 0;
    if (tempValue < 96) {
      hour = Math.floor(tempValue / 4);
      minuteGear = tempValue % 4;
    }
    tempList.push({hour, minuteGear});
  }
  return tempList;
}

export function fetchTimingModeReportingTimePoint(
  dataList: TimingModeReportingTimePointProtocol[],
): string {
  if (dataList.length > 10) {
    return '';
  }
  if (!dataList.length) {
    return '00';
  }
  let result = fetchHexValue(dataList.length, 1);
  for (const data of dataList) {
    if (data.hour < 0 || data.hour > 23 || data.minuteGear < 0 || data.minuteGear > 3) {
      return '';
    }
    let timeValue = 0;
    if (data.hour === 0 && data.minuteGear === 0) {
      timeValue = 96;
    } else {
      timeValue = 4 * data.hour + data.minuteGear;
    }
    result += fetchHexValue(timeValue, 1);
  }
  return result;
}

// ==================== 定位系统 ====================

export function fetchLRPositioningSystemString(system: PositioningSystem): string {
  switch (system) {
    case PositioningSystem.GPS:
      return '00';
    case PositioningSystem.Beidou:
      return '01';
    case PositioningSystem.GPSAndBeidou:
      return '02';
    default:
      return '00';
  }
}

// ==================== 蓝牙修复机制 ====================

export function fetchBluetoothFixMechanismString(
  priority: BluetoothFixMechanism,
): string {
  switch (priority) {
    case BluetoothFixMechanism.TimePriority:
      return '00';
    case BluetoothFixMechanism.RssiPriority:
      return '01';
    default:
      return '00';
  }
}