/**
 * MKMTTaskAdopter — TypeScript port of MKMTTaskAdopter.m
 */

import {
  hexStringFromData,
  getDecimalWithHex,
  getDecimalStringWithHex,
  signedHexTurnString,
} from '../utils/BleHexUtils';
import {TaskOperationID} from './TaskOperationID';
import {
  fetchIndicatorSettings,
  fetchTxPowerValueString,
  parseFilterMacList,
  parseTimingModeReportingTimePoint,
  parseOtherRelationship,
  parseOtherFilterConditionList,
} from './MKMTSDKDataAdopter';
import {utf8Decode} from '../utils/base64';

export const mk_mt_totalNumKey = 'mk_mt_totalNumKey';
export const mk_mt_totalIndexKey = 'mk_mt_totalIndexKey';
export const mk_mt_contentKey = 'mk_mt_contentKey';

export type TaskParseResult =
  | {operationID: TaskOperationID; result: Record<string, unknown>}
  | {};

function normalizeUuid(uuid: string): string {
  return uuid.replace(/-/g, '').toUpperCase();
}

function hexSubstring(hex: string, start: number, length: number): string {
  return hex.substring(start, start + length);
}

function utf8StringFromData(data: Uint8Array, start: number): string {
  try {
    const slice = data.subarray(start);
    return utf8Decode(slice);
  } catch {
    return '';
  }
}

function isValidStr(value: string | null | undefined): boolean {
  return typeof value === 'string' && value !== '';
}

function isValidArray(value: unknown): value is unknown[] {
  return Array.isArray(value) && value.length > 0;
}

const HEX_BINARY_MAP: Record<string, string> = {
  '0': '0000', '1': '0001', '2': '0010', '3': '0011', '4': '0100', '5': '0101',
  '6': '0110', '7': '0111', '8': '1000', '9': '1001', A: '1010', a: '1010',
  B: '1011', b: '1011', C: '1100', c: '1100', D: '1101', d: '1101',
  E: '1110', e: '1110', F: '1111', f: '1111',
};

function binaryByHex(hex: string): string {
  if (!isValidStr(hex) || !/^[0-9A-Fa-f]+$/.test(hex)) {
    return '';
  }
  let normalized = hex;
  if (normalized.length % 2 !== 0) {
    normalized = '0'.repeat(2 - (normalized.length % 2)) + normalized;
  }
  let binaryString = '';
  for (let i = 0; i < normalized.length; i++) {
    binaryString += HEX_BINARY_MAP[normalized[i]] ?? '';
  }
  return binaryString;
}

function dataParserGetDataSuccess(
  returnData: Record<string, unknown> | null | undefined,
  operationID: TaskOperationID,
): TaskParseResult {
  if (!returnData) {
    return {};
  }
  return {operationID, result: returnData};
}

function parseCustomData(readData: Uint8Array): TaskParseResult {
  const readString = hexStringFromData(readData);
  const headerString = readString.substring(0, 2);
  if (headerString === 'ee') {
    return parsePacketData(readData);
  }
  if (headerString !== 'ed') {
    return {};
  }
  // 对齐 iOS: dataLen 从 index 6 开始，但 readString 中 index 6 是 dataLen 的位置
  // ed + flag(2) + cmd(2) + dataLen(2) + data
  const dataLen = getDecimalWithHex(readString, 6, 2);
  const flag = readString.substring(2, 4);
  const cmd = readString.substring(4, 6);
  const content = readString.substring(8, 8 + dataLen * 2);
  if (flag === '00') {
    return parseCustomReadData(content, cmd, readData);
  }
  if (flag === '01') {
    return parseCustomConfigData(content, cmd);
  }
  return {};
}

function parsePacketData(readData: Uint8Array): TaskParseResult {
  const readString = hexStringFromData(readData);
  const flag = readString.substring(2, 4);
  const cmd = readString.substring(4, 6);
  if (flag === '00') {
    const totalNum = getDecimalStringWithHex(readString, 6, 2);
    const index = getDecimalStringWithHex(readString, 8, 2);
    const len = getDecimalWithHex(readString, 10, 2);
    if (Number(index) >= Number(totalNum)) {
      return {};
    }
    let operationID = TaskOperationID.mk_mt_defaultTaskOperationID;
    const subData = readData.subarray(6, 6 + len);
    const resultDic: Record<string, unknown> = {
      [mk_mt_totalNumKey]: totalNum,
      [mk_mt_totalIndexKey]: index,
      [mk_mt_contentKey]: subData,
    };
    if (cmd === '5d') {
      operationID = TaskOperationID.mk_mt_taskReadFilterAdvNameListOperation;
    }
    return dataParserGetDataSuccess(resultDic, operationID);
  }
  if (flag === '01') {
    let operationID = TaskOperationID.mk_mt_defaultTaskOperationID;
    const content = readString.substring(8, 10);
    const success = content === '01';
    if (cmd === '5d') {
      operationID = TaskOperationID.mk_mt_taskConfigFilterAdvNameListOperation;
    }
    return dataParserGetDataSuccess({success}, operationID);
  }
  return {};
}

function parseCustomReadData(
  content: string,
  cmd: string,
  data: Uint8Array,
): TaskParseResult {
  let operationID = TaskOperationID.mk_mt_defaultTaskOperationID;
  let result: Record<string, unknown> = {};

  if (cmd === '01') {
    // 读取LORA低电判定条件-电压值
    result = {
      threshold: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadLowPowerLoRaVoltageThresholdOperation;
  } else if (cmd === '02') {
    // 读取LORA低电判定条件-最小采样间隔
    result = {
      interval: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadLowPowerLoRaMinSampleIntervalOperation;
  } else if (cmd === '03') {
    // 读取LORA低电判定条件-连续采样次数
    result = {
      times: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadLowPowerLoRaSampleTimesOperation;
  } else if (cmd === '04') {
    // 读取GPS低电判定条件-电压值
    result = {
      threshold: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadLowPowerGPSVoltageThresholdOperation;
  } else if (cmd === '05') {
    // 读取GPS低电判定条件-最小采样间隔
    result = {
      interval: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadLowPowerGPSMinSampleIntervalOperation;
  } else if (cmd === '06') {
    // 读取GPS低电判定条件-连续采样次数
    result = {
      times: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadLowPowerGPSSampleTimesOperation;
  } else if (cmd === '08') {
    // 读取电池信息 (New Battery Information)
    let idx = 0;
    const workTimes = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const advCount = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const axisWakeupTimes = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const bleScanTime = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const wifiScanTime = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const gpsL76PositionTime = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const gpsLR1110PositionTime = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const stationaryTotalTime = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const motionPositionTime = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const loraSendCount = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const loraPowerConsumption = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const batteryPower = getDecimalStringWithHex(content, idx, 8);

    result = {
      workTimes,
      advCount,
      axisWakeupTimes,
      bleScanTime,
      wifiScanTime,
      gpsL76PositionTime,
      gpsLR1110PositionTime,
      stationaryTotalTime,
      motionPositionTime,
      loraSendCount,
      loraPowerConsumption,
      batteryPower,
    };
    operationID = TaskOperationID.mk_mt_taskReadNewBatteryInformationOperation;
  } else if (cmd === '09') {
    // 读取上一周期电池电量消耗
    let idx = 0;
    const workTimes = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const advCount = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const axisWakeupTimes = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const bleScanTime = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const wifiScanTime = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const gpsL76PositionTime = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const gpsLR1110PositionTime = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const stationaryTotalTime = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const motionPositionTime = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const loraSendCount = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const loraPowerConsumption = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const batteryPower = getDecimalStringWithHex(content, idx, 8);

    result = {
      workTimes,
      advCount,
      axisWakeupTimes,
      bleScanTime,
      wifiScanTime,
      gpsL76PositionTime,
      gpsLR1110PositionTime,
      stationaryTotalTime,
      motionPositionTime,
      loraSendCount,
      loraPowerConsumption,
      batteryPower,
    };
    operationID = TaskOperationID.mk_mt_taskReadNewLastCycleBatteryInformationOperation;
  } else if (cmd === '0a') {
    // 读取所有周期电池电量消耗
    let idx = 0;
    const workTimes = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const advCount = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const axisWakeupTimes = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const bleScanTime = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const wifiScanTime = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const gpsL76PositionTime = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const gpsLR1110PositionTime = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const stationaryTotalTime = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const motionPositionTime = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const loraSendCount = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const loraPowerConsumption = getDecimalStringWithHex(content, idx, 8);
    idx += 8;
    const batteryPower = getDecimalStringWithHex(content, idx, 8);

    result = {
      workTimes,
      advCount,
      axisWakeupTimes,
      bleScanTime,
      wifiScanTime,
      gpsL76PositionTime,
      gpsLR1110PositionTime,
      stationaryTotalTime,
      motionPositionTime,
      loraSendCount,
      loraPowerConsumption,
      batteryPower,
    };
    operationID = TaskOperationID.mk_mt_taskReadNewAllCycleBatteryInformationOperation;
  } else if (cmd === '14') {
    // 读取时区
    result = {
      timeZone: signedHexTurnString(content),
    };
    operationID = TaskOperationID.mk_mt_taskReadTimeZoneOperation;
  } else if (cmd === '15') {
    // 读取工作模式
    const mode = getDecimalWithHex(content, 0, content.length);
    result = {
      mode: String(mode - 1),
    };
    operationID = TaskOperationID.mk_mt_taskReadWorkModeOperation;
  } else if (cmd === '16') {
    // 读取指示灯功能
    const indicatorSettings = fetchIndicatorSettings(content);
    result = {
      indicatorSettings,
    };
    operationID = TaskOperationID.mk_mt_taskReadIndicatorSettingsOperation;
  } else if (cmd === '17') {
    // 读取设备心跳间隔
    result = {
      interval: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadHeartbeatIntervalOperation;
  } else if (cmd === '19') {
    // 读取关机信息上报
    const isOn = content === '01';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadShutdownPayloadStatusOperation;
  } else if (cmd === '1a') {
    // 读取离线定位功能开关状态
    const isOn = content === '01';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadOfflineFixStatusOperation;
  } else if (cmd === '1b') {
    // 读取低电触发心跳开关状态
    const isOn = content === '01';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadLowPowerPayloadStatusOperation;
  } else if (cmd === '1c') {
    // 读取低电百分比
    result = {
      prompt: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadLowPowerPromptOperation;
  } else if (cmd === '20') {
    // 读取电池电压
    result = {
      voltage: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadBatteryVoltageOperation;
  } else if (cmd === '21') {
    // 读取MAC地址
    const macAddress =
      `${hexSubstring(content, 0, 2)}:${hexSubstring(content, 2, 2)}:${hexSubstring(content, 4, 2)}:${hexSubstring(content, 6, 2)}:${hexSubstring(content, 8, 2)}:${hexSubstring(content, 10, 2)}`;
    result = {macAddress: macAddress.toUpperCase()};
    operationID = TaskOperationID.mk_mt_taskReadMacAddressOperation;
  } else if (cmd === '22') {
    // 读取产测状态
    result = {
      status: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadPCBAStatusOperation;
  } else if (cmd === '23') {
    // 读取自检故障原因
    result = {
      status: content,
    };
    operationID = TaskOperationID.mk_mt_taskReadSelftestStatusOperation;
  } else if (cmd === '25') {
    // 读取电池信息 (Battery Information)
    const workTimes = getDecimalStringWithHex(content, 0, 8);
    const advCount = getDecimalStringWithHex(content, 8, 8);
    const flashOperationCount = getDecimalStringWithHex(content, 16, 8);
    const axisWakeupTimes = getDecimalStringWithHex(content, 24, 8);
    const blePostionTimes = getDecimalStringWithHex(content, 32, 8);
    const wifiPostionTimes = getDecimalStringWithHex(content, 40, 8);
    const gpsPostionTimes = getDecimalStringWithHex(content, 48, 8);
    const loraSendCount = getDecimalStringWithHex(content, 56, 8);
    const loraPowerConsumption = getDecimalStringWithHex(content, 64, 8);
    const batteryPower = getDecimalStringWithHex(content, 72, 8);

    result = {
      workTimes,
      advCount,
      flashOperationCount,
      axisWakeupTimes,
      blePostionTimes,
      wifiPostionTimes,
      gpsPostionTimes,
      loraSendCount,
      loraPowerConsumption,
      batteryPower,
    };
    operationID = TaskOperationID.mk_mt_taskReadBatteryInformationOperation;
  } else if (cmd === '29') {
    // 读取三轴功能开关
    const isOn = content === '01';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadAxisSwitchStatusOperation;
  } else if (cmd === '30') {
    // 读取密码开关
    const need = content === '01';
    result = {need};
    operationID = TaskOperationID.mk_mt_taskReadConnectationNeedPasswordOperation;
  } else if (cmd === '31') {
    // 读取密码
    const password = utf8StringFromData(data, 4);
    result = {
      password: isValidStr(password) ? password : '',
    };
    operationID = TaskOperationID.mk_mt_taskReadPasswordOperation;
  } else if (cmd === '32') {
    // 读取广播超时时长
    result = {
      timeout: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadBroadcastTimeoutOperation;
  } else if (cmd === '33') {
    // 读取设备Tx Power
    const txPower = fetchTxPowerValueString(content);
    result = {txPower};
    operationID = TaskOperationID.mk_mt_taskReadTxPowerOperation;
  } else if (cmd === '34') {
    // 读取设备广播名称
    const deviceName = utf8StringFromData(data, 4);
    result = {
      deviceName: isValidStr(deviceName) ? deviceName : '',
    };
    operationID = TaskOperationID.mk_mt_taskReadDeviceNameOperation;
  } else if (cmd === '40') {
    // 读取定期模式定位策略
    result = {
      strategy: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadPeriodicModePositioningStrategyOperation;
  } else if (cmd === '41') {
    // 读取定期模式上报间隔
    result = {
      interval: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadPeriodicModeReportIntervalOperation;
  } else if (cmd === '42') {
    // 读取定时模式定位策略
    result = {
      strategy: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadTimingModePositioningStrategyOperation;
  } else if (cmd === '43') {
    // 读取定时模式时间点
    const pointList = parseTimingModeReportingTimePoint(content);
    result = {pointList};
    operationID = TaskOperationID.mk_mt_taskReadTimingModeReportingTimePointOperation;
  } else if (cmd === '44') {
    // 读取运动模式事件
    const binary = binaryByHex(content.substring(0, content.length));
    const notifyEventOnStart = binary.length > 7 && binary.charAt(7) === '1';
    const fixOnStart = binary.length > 6 && binary.charAt(6) === '1';
    const notifyEventInTrip = binary.length > 5 && binary.charAt(5) === '1';
    const fixInTrip = binary.length > 4 && binary.charAt(4) === '1';
    const notifyEventOnEnd = binary.length > 3 && binary.charAt(3) === '1';
    const fixOnEnd = binary.length > 2 && binary.charAt(2) === '1';
    result = {
      notifyEventOnStart,
      fixOnStart,
      notifyEventInTrip,
      fixInTrip,
      notifyEventOnEnd,
      fixOnEnd,
    };
    operationID = TaskOperationID.mk_mt_taskReadMotionModeEventsOperation;
  } else if (cmd === '45') {
    // 读取运动开始定位上报次数
    result = {
      number: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadMotionModeNumberOfFixOnStartOperation;
  } else if (cmd === '46') {
    // 读取运动开始定位策略
    result = {
      strategy: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadMotionModePosStrategyOnStartOperation;
  } else if (cmd === '47') {
    // 读取运动中定位间隔
    result = {
      interval: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadMotionModeReportIntervalInTripOperation;
  } else if (cmd === '48') {
    // 读取运动中定位策略
    result = {
      strategy: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadMotionModePosStrategyInTripOperation;
  } else if (cmd === '49') {
    // 读取运动结束判断时间
    result = {
      time: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadMotionModeTripEndTimeoutOperation;
  } else if (cmd === '4a') {
    // 读取运动结束定位次数
    result = {
      number: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadMotionModeNumberOfFixOnEndOperation;
  } else if (cmd === '4b') {
    // 读取运动结束定位间隔
    result = {
      interval: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadMotionModeReportIntervalOnEndOperation;
  } else if (cmd === '4c') {
    // 读取运动结束定位策略
    result = {
      strategy: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadMotionModePosStrategyOnEndOperation;
  } else if (cmd === '50') {
    // 读取WIFI定位数据格式
    result = {
      dataType: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadWifiDataTypeOperation;
  } else if (cmd === '51') {
    // 读取WIFI定位超时时间
    result = {
      interval: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadWifiPositioningTimeoutOperation;
  } else if (cmd === '52') {
    // 读取WIFI定位成功BSSID数量
    result = {
      number: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadWifiNumberOfBSSIDOperation;
  } else if (cmd === '53') {
    // 读取蓝牙定位超时时间
    result = {
      timeout: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadBlePositioningTimeoutOperation;
  } else if (cmd === '54') {
    // 读取蓝牙定位MAC数量
    result = {
      number: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadBlePositioningNumberOfMacOperation;
  } else if (cmd === '55') {
    // 读取RSSI过滤规则
    const rssi = parseInt(signedHexTurnString(content), 10) || 0;
    result = {
      rssi: String(rssi),
    };
    operationID = TaskOperationID.mk_mt_taskReadRssiFilterValueOperation;
  } else if (cmd === '56') {
    // 读取蓝牙扫描phy选择
    result = {
      phyType: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadScanningPHYTypeOperation;
  } else if (cmd === '57') {
    // 读取广播内容过滤逻辑
    result = {
      relationship: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadFilterRelationshipOperation;
  } else if (cmd === '58') {
    // 读取精准过滤MAC开关
    const isOn = content === '01';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadFilterByMacPreciseMatchOperation;
  } else if (cmd === '59') {
    // 读取反向过滤MAC开关
    const isOn = content === '01';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadFilterByMacReverseFilterOperation;
  } else if (cmd === '5a') {
    // 读取MAC过滤列表
    const macList = parseFilterMacList(content);
    result = {
      macList: isValidArray(macList) ? macList : [],
    };
    operationID = TaskOperationID.mk_mt_taskReadFilterMACAddressListOperation;
  } else if (cmd === '5b') {
    // 读取精准过滤Adv Name开关
    const isOn = content === '01';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadFilterByAdvNamePreciseMatchOperation;
  } else if (cmd === '5c') {
    // 读取反向过滤Adv Name开关
    const isOn = content === '01';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadFilterByAdvNameReverseFilterOperation;
  } else if (cmd === '5e') {
    // 读取过滤设备类型开关
    const iBeacon = hexSubstring(content, 0, 2) === '01';
    const uid = hexSubstring(content, 2, 2) === '01';
    const url = hexSubstring(content, 4, 2) === '01';
    const tlm = hexSubstring(content, 6, 2) === '01';
    const bxp_beacon = hexSubstring(content, 8, 2) === '01';
    const bxp_deviceInfo = hexSubstring(content, 10, 2) === '01';
    const bxp_acc = hexSubstring(content, 12, 2) === '01';
    const bxp_th = hexSubstring(content, 14, 2) === '01';
    const bxp_button = hexSubstring(content, 16, 2) === '01';
    const bxp_tag = hexSubstring(content, 18, 2) === '01';
    const other = hexSubstring(content, 20, 2) === '01';
    result = {
      iBeacon,
      uid,
      url,
      tlm,
      bxp_beacon,
      bxp_deviceInfo,
      bxp_acc,
      bxp_th,
      bxp_button,
      bxp_tag,
      other,
    };
    operationID = TaskOperationID.mk_mt_taskReadFilterTypeStatusOperation;
  } else if (cmd === '5f') {
    // 读取iBeacon类型过滤开关
    const isOn = content === '01';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadFilterByBeaconStatusOperation;
  } else if (cmd === '60') {
    // 读取iBeacon类型过滤的Major范围
    const isOn = hexSubstring(content, 0, 2) === '01';
    const minValue = getDecimalStringWithHex(content, 2, 4);
    const maxValue = getDecimalStringWithHex(content, 6, 4);
    result = {isOn, minValue, maxValue};
    operationID = TaskOperationID.mk_mt_taskReadFilterByBeaconMajorRangeOperation;
  } else if (cmd === '61') {
    // 读取iBeacon类型过滤的Minor范围
    const isOn = hexSubstring(content, 0, 2) === '01';
    const minValue = getDecimalStringWithHex(content, 2, 4);
    const maxValue = getDecimalStringWithHex(content, 6, 4);
    result = {isOn, minValue, maxValue};
    operationID = TaskOperationID.mk_mt_taskReadFilterByBeaconMinorRangeOperation;
  } else if (cmd === '62') {
    // 读取iBeacon类型过滤的UUID
    result = {uuid: content};
    operationID = TaskOperationID.mk_mt_taskReadFilterByBeaconUUIDOperation;
  } else if (cmd === '63') {
    // 读取BXP-iBeacon类型过滤开关
    const isOn = content === '01';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadFilterByBXPBeaconStatusOperation;
  } else if (cmd === '64') {
    // 读取BXP-iBeacon类型过滤的Major范围
    const isOn = hexSubstring(content, 0, 2) === '01';
    const minValue = getDecimalStringWithHex(content, 2, 4);
    const maxValue = getDecimalStringWithHex(content, 6, 4);
    result = {isOn, minValue, maxValue};
    operationID = TaskOperationID.mk_mt_taskReadFilterByBXPBeaconMajorRangeOperation;
  } else if (cmd === '65') {
    // 读取BXP-iBeacon类型过滤的Minor范围
    const isOn = hexSubstring(content, 0, 2) === '01';
    const minValue = getDecimalStringWithHex(content, 2, 4);
    const maxValue = getDecimalStringWithHex(content, 6, 4);
    result = {isOn, minValue, maxValue};
    operationID = TaskOperationID.mk_mt_taskReadFilterByBXPBeaconMinorRangeOperation;
  } else if (cmd === '66') {
    // 读取BXP-iBeacon类型过滤的UUID
    result = {uuid: content};
    operationID = TaskOperationID.mk_mt_taskReadFilterByBXPBeaconUUIDOperation;
  } else if (cmd === '67') {
    // 读取BXP-TagID类型开关
    const isOn = content === '01';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadFilterByBXPTagIDStatusOperation;
  } else if (cmd === '68') {
    // 读取BXP-TagID类型精准过滤tagID开关
    const isOn = content === '01';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadPreciseMatchTagIDStatusOperation;
  } else if (cmd === '69') {
    // 读取BXP-TagID类型反向过滤tagID开关
    const isOn = content === '01';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadReverseFilterTagIDStatusOperation;
  } else if (cmd === '6a') {
    // 读取BXP-TagID过滤规则
    const tagIDList = parseFilterMacList(content);
    result = {
      tagIDList: isValidArray(tagIDList) ? tagIDList : [],
    };
    operationID = TaskOperationID.mk_mt_taskReadFilterBXPTagIDListOperation;
  } else if (cmd === '6b') {
    // 读取UID类型过滤开关
    const isOn = content === '01';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadFilterByUIDStatusOperation;
  } else if (cmd === '6c') {
    // 读取UID类型过滤的Namespace ID
    result = {namespaceID: content};
    operationID = TaskOperationID.mk_mt_taskReadFilterByUIDNamespaceIDOperation;
  } else if (cmd === '6d') {
    // 读取UID类型过滤的Instance ID
    result = {instanceID: content};
    operationID = TaskOperationID.mk_mt_taskReadFilterByUIDInstanceIDOperation;
  } else if (cmd === '6e') {
    // 读取URL类型过滤开关
    const isOn = content === '01';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadFilterByURLStatusOperation;
  } else if (cmd === '6f') {
    // 读取URL类型过滤内容
    let url = '';
    if (content.length > 0) {
      url = utf8StringFromData(data, 4);
    }
    result = {
      url: isValidStr(url) ? url : '',
    };
    operationID = TaskOperationID.mk_mt_taskReadFilterByURLContentOperation;
  } else if (cmd === '70') {
    // 读取TLM类型过滤开关
    const isOn = content === '01';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadFilterByTLMStatusOperation;
  } else if (cmd === '71') {
    // 读取TLM过滤数据类型
    result = {
      version: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadFilterByTLMVersionOperation;
  } else if (cmd === '72') {
    // 读取BeaconX Pro-ACC设备过滤开关
    const isOn = content === '01';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadBXPAccFilterStatusOperation;
  } else if (cmd === '73') {
    // 读取BeaconX Pro-T&H设备过滤开关
    const isOn = content === '01';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadBXPTHFilterStatusOperation;
  } else if (cmd === '74') {
    // 读取Other过滤条件开关
    const isOn = content === '01';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadFilterByOtherStatusOperation;
  } else if (cmd === '75') {
    // 读取Other过滤条件的逻辑关系
    const relationship = parseOtherRelationship(content);
    result = {relationship};
    operationID = TaskOperationID.mk_mt_taskReadFilterByOtherRelationshipOperation;
  } else if (cmd === '76') {
    // 读取Other的过滤条件列表
    const conditionList = parseOtherFilterConditionList(content);
    result = {conditionList};
    operationID = TaskOperationID.mk_mt_taskReadFilterByOtherConditionsOperation;
  } else if (cmd === '77') {
    // 读取GPS定位超时时间(L76C)
    result = {
      timeout: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadLCPositioningTimeoutOperation;
  } else if (cmd === '78') {
    // 读取PDOP(L76C)
    result = {
      pdop: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadLCPDOPOperation;
  } else if (cmd === '79') {
    // 读取GPS极限上传模式
    const isOn = content === '01';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadLCGpsExtrmeModeStatusOperation;
  } else if (cmd === '7a') {
    // 读取GPS定位超时时间(LR1110)
    result = {
      timeout: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadLRPositioningTimeoutOperation;
  } else if (cmd === '7b') {
    // 读取GPS搜星数量(LR1110)
    result = {
      number: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadLRStatelliteThresholdOperation;
  } else if (cmd === '7c') {
    // 读取GPS定位数据格式(LR1110)
    result = {
      dataType: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadLRGPSDataTypeOperation;
  } else if (cmd === '7d') {
    // 读取定位系统(LR1110)
    result = {
      type: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadLRPositioningSystemOperation;
  } else if (cmd === '7e') {
    // 读取定位方式选择(LR1110)
    const isOn = content === '00';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadLRAutonomousAidingOperation;
  } else if (cmd === '7f') {
    // 读取辅助定位经纬度(LR1110)
    const latitude = signedHexTurnString(hexSubstring(content, 0, 8));
    const longitude = signedHexTurnString(hexSubstring(content, 8, 8));
    result = {
      latitude: String(latitude),
      longitude: String(longitude),
    };
    operationID = TaskOperationID.mk_mt_taskReadLRLatitudeLongitudeOperation;
  } else if (cmd === '80') {
    // 读取星历开始更新事件开关(LR1110)
    const isOn = content === '01';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadLRNotifyOnEphemerisStartStatusOperation;
  } else if (cmd === '81') {
    // 读取星历结束更新事件开关(LR1110)
    const isOn = content === '01';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadLRNotifyOnEphemerisEndStatusOperation;
  } else if (cmd === '82') {
    // 读取BXP-DeviceInfo过滤条件开关
    const isOn = content === '01';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadBXPDeviceInfoFilterStatusOperation;
  } else if (cmd === '83') {
    // 读取BXP-Button过滤条件开关
    const isOn = content === '01';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadBXPButtonFilterStatusOperation;
  } else if (cmd === '84') {
    // 读取BXP-Button报警过滤开关
    const singlePresse = hexSubstring(content, 0, 2) === '01';
    const doublePresse = hexSubstring(content, 2, 2) === '01';
    const longPresse = hexSubstring(content, 4, 2) === '01';
    const abnormal = hexSubstring(content, 6, 2) === '01';
    result = {
      singlePresse,
      doublePresse,
      longPresse,
      abnormal,
    };
    operationID = TaskOperationID.mk_mt_taskReadBXPButtonAlarmFilterStatusOperation;
  } else if (cmd === '85') {
    // 读取蓝牙定位机制选择
    result = {
      priority: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadBluetoothFixMechanismOperation;
  } else if (cmd === '90') {
    // 读取LoRaWAN网络状态
    result = {
      status: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadLorawanNetworkStatusOperation;
  } else if (cmd === '91') {
    // 读取LoRaWAN频段
    result = {
      region: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadLorawanRegionOperation;
  } else if (cmd === '92') {
    // 读取LoRaWAN入网类型
    result = {
      modem: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadLorawanModemOperation;
  } else if (cmd === '93') {
    // 读取LoRaWAN DEVEUI
    result = {devEUI: content};
    operationID = TaskOperationID.mk_mt_taskReadLorawanDEVEUIOperation;
  } else if (cmd === '94') {
    // 读取LoRaWAN APPEUI
    result = {appEUI: content};
    operationID = TaskOperationID.mk_mt_taskReadLorawanAPPEUIOperation;
  } else if (cmd === '95') {
    // 读取LoRaWAN APPKEY
    result = {appKey: content};
    operationID = TaskOperationID.mk_mt_taskReadLorawanAPPKEYOperation;
  } else if (cmd === '96') {
    // 读取LoRaWAN DEVADDR
    result = {devAddr: content};
    operationID = TaskOperationID.mk_mt_taskReadLorawanDEVADDROperation;
  } else if (cmd === '97') {
    // 读取LoRaWAN APPSKEY
    result = {appSkey: content};
    operationID = TaskOperationID.mk_mt_taskReadLorawanAPPSKEYOperation;
  } else if (cmd === '98') {
    // 读取LoRaWAN nwkSkey
    result = {nwkSkey: content};
    operationID = TaskOperationID.mk_mt_taskReadLorawanNWKSKEYOperation;
  } else if (cmd === '99') {
    // 读取LoRaWAN 上行数据类型
    result = {
      messageType: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadLorawanMessageTypeOperation;
  } else if (cmd === '9a') {
    // 读取LoRaWAN CH
    result = {
      CHL: getDecimalStringWithHex(content, 0, 2),
      CHH: getDecimalStringWithHex(content, 2, 2),
    };
    operationID = TaskOperationID.mk_mt_taskReadLorawanCHOperation;
  } else if (cmd === '9b') {
    // 读取LoRaWAN DR
    result = {
      DR: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadLorawanDROperation;
  } else if (cmd === '9c') {
    // 读取LoRaWAN 数据发送策略
    const isOn = hexSubstring(content, 0, 2) === '01';
    const transmissions = getDecimalStringWithHex(content, 2, 2);
    const DRL = getDecimalStringWithHex(content, 4, 2);
    const DRH = getDecimalStringWithHex(content, 6, 2);
    result = {
      isOn,
      transmissions,
      DRL,
      DRH,
    };
    operationID = TaskOperationID.mk_mt_taskReadLorawanUplinkStrategyOperation;
  } else if (cmd === '9d') {
    // 读取LoRaWAN duty cycle
    const isOn = content === '01';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadLorawanDutyCycleStatusOperation;
  } else if (cmd === '9e') {
    // 读取LoRaWAN devtime指令同步间隔
    result = {
      interval: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadLorawanDevTimeSyncIntervalOperation;
  } else if (cmd === '9f') {
    // 读取LoRaWAN LinkCheckReq指令间隔
    result = {
      interval: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadLorawanNetworkCheckIntervalOperation;
  } else if (cmd === 'a0') {
    // 读取ADR_ACK_LIMIT
    result = {
      value: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadLorawanADRACKLimitOperation;
  } else if (cmd === 'a1') {
    // 读取ADR_ACK_DELAY
    result = {
      value: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadLorawanADRACKDelayOperation;
  } else if (cmd === 'a2') {
    // 读取LoRaWAN 重传次数
    result = {
      number: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadLorawanMaxRetransmissionTimesOperation;
  } else if (cmd === 'b0') {
    // 读取下行请求定位策略
    result = {
      strategy: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadDownlinkPositioningStrategyOperation;
  } else if (cmd === 'b1') {
    // 读取三轴唤醒条件
    const threshold = getDecimalStringWithHex(content, 0, 2);
    const duration = getDecimalStringWithHex(content, 2, 2);
    result = {threshold, duration};
    operationID = TaskOperationID.mk_mt_taskReadThreeAxisWakeupConditionsOperation;
  } else if (cmd === 'b2') {
    // 读取运动检测判断
    const threshold = getDecimalStringWithHex(content, 0, 2);
    const duration = getDecimalStringWithHex(content, 2, 2);
    result = {threshold, duration};
    operationID = TaskOperationID.mk_mt_taskReadThreeAxisMotionParametersOperation;
  } else if (cmd === 'b3') {
    // 读取震动检测开关状态
    const isOn = content === '01';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadShockDetectionStatusOperation;
  } else if (cmd === 'b4') {
    // 读取震动检测阈值
    result = {
      threshold: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadShockThresholdsOperation;
  } else if (cmd === 'b5') {
    // 读取震动上发间隔
    result = {
      interval: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadShockDetectionReportIntervalOperation;
  } else if (cmd === 'b6') {
    // 读取震动次数判断间隔
    result = {
      interval: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadShockTimeoutOperation;
  } else if (cmd === 'b7') {
    // 读取闲置功能使能
    const isOn = content === '01';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadManDownDetectionOperation;
  } else if (cmd === 'b8') {
    // 读取闲置超时时间
    result = {
      interval: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadIdleDetectionTimeoutOperation;
  } else if (cmd === 'ba') {
    // 读取活动记录使能
    const isOn = content === '01';
    result = {isOn};
    operationID = TaskOperationID.mk_mt_taskReadActiveStateCountStatusOperation;
  } else if (cmd === 'bb') {
    // 读取活动判定间隔
    result = {
      interval: getDecimalStringWithHex(content, 0, content.length),
    };
    operationID = TaskOperationID.mk_mt_taskReadActiveStateTimeoutOperation;
  }

  return dataParserGetDataSuccess(result, operationID);
}

function parseCustomConfigData(content: string, cmd: string): TaskParseResult {
  let operationID = TaskOperationID.mk_mt_defaultTaskOperationID;
  const success = content === '01';

  if (cmd === '01') {
    // 配置LoRa低电判断条件:低电电压值
    operationID = TaskOperationID.mk_mt_taskConfigLowPowerLoRaVoltageThresholdOperation;
  } else if (cmd === '02') {
    // 配置LoRa低电判断条件:最小采样间隔
    operationID = TaskOperationID.mk_mt_taskConfigLowPowerLoRaMinSampleIntervalOperation;
  } else if (cmd === '03') {
    // 配置LoRa低电判断条件:连续采样次数
    operationID = TaskOperationID.mk_mt_taskConfigLowPowerLoRaSampleTimesOperation;
  } else if (cmd === '04') {
    // 配置GPS低电判断条件:低电电压值
    operationID = TaskOperationID.mk_mt_taskConfigLowPowerGPSVoltageThresholdOperation;
  } else if (cmd === '05') {
    // 配置GPS低电判断条件:最小采样间隔
    operationID = TaskOperationID.mk_mt_taskConfigLowPowerGPSMinSampleIntervalOperation;
  } else if (cmd === '06') {
    // 配置GPS低电判断条件:连续采样次数
    operationID = TaskOperationID.mk_mt_taskConfigLowPowerGPSSampleTimesOperation;
  } else if (cmd === '07') {
    // 清除电池电量数据
    operationID = TaskOperationID.mk_mt_taskBatteryNewResetOperation;
  } else if (cmd === '10') {
    // 关机
    operationID = TaskOperationID.mk_mt_taskPowerOffOperation;
  } else if (cmd === '11') {
    // 配置LoRaWAN 入网
    operationID = TaskOperationID.mk_mt_taskRestartDeviceOperation;
  } else if (cmd === '12') {
    // 恢复出厂设置
    operationID = TaskOperationID.mk_mt_taskFactoryResetOperation;
  } else if (cmd === '13') {
    // 配置时间戳
    operationID = TaskOperationID.mk_mt_taskConfigDeviceTimeOperation;
  } else if (cmd === '14') {
    // 配置时区
    operationID = TaskOperationID.mk_mt_taskConfigTimeZoneOperation;
  } else if (cmd === '15') {
    // 配置工作模式
    operationID = TaskOperationID.mk_mt_taskConfigWorkModeOperation;
  } else if (cmd === '16') {
    // 配置指示灯开关状态
    operationID = TaskOperationID.mk_mt_taskConfigIndicatorSettingsOperation;
  } else if (cmd === '17') {
    // 配置设备心跳间隔
    operationID = TaskOperationID.mk_mt_taskConfigHeartbeatIntervalOperation;
  } else if (cmd === '19') {
    // 配置关机信息上报状态
    operationID = TaskOperationID.mk_mt_taskConfigShutdownPayloadStatusOperation;
  } else if (cmd === '1a') {
    // 配置离线定位功能开关
    operationID = TaskOperationID.mk_mt_taskConfigOfflineFixOperation;
  } else if (cmd === '1b') {
    // 配置低电触发心跳开关状态
    operationID = TaskOperationID.mk_mt_taskConfigLowPowerPayloadStatusOperation;
  } else if (cmd === '1c') {
    // 配置低电百分比
    operationID = TaskOperationID.mk_mt_taskConfigLowPowerPromptOperation;
  } else if (cmd === '26') {
    // 清除电池电量数据
    operationID = TaskOperationID.mk_mt_taskBatteryResetOperation;
  } else if (cmd === '29') {
    // 配置三轴功能开关
    operationID = TaskOperationID.mk_mt_taskConfigAxisSwitchStatusOperation;
  } else if (cmd === '30') {
    // 配置是否需要连接密码
    operationID = TaskOperationID.mk_mt_taskConfigNeedPasswordOperation;
  } else if (cmd === '31') {
    // 配置连接密码
    operationID = TaskOperationID.mk_mt_taskConfigPasswordOperation;
  } else if (cmd === '32') {
    // 配置蓝牙广播超时时间
    operationID = TaskOperationID.mk_mt_taskConfigBroadcastTimeoutOperation;
  } else if (cmd === '33') {
    // 配置蓝牙TX Power
    operationID = TaskOperationID.mk_mt_taskConfigTxPowerOperation;
  } else if (cmd === '34') {
    // 配置蓝牙广播名称
    operationID = TaskOperationID.mk_mt_taskConfigDeviceNameOperation;
  } else if (cmd === '40') {
    // 设置定期模式定位策略
    operationID = TaskOperationID.mk_mt_taskConfigPeriodicModePositioningStrategyOperation;
  } else if (cmd === '41') {
    // 设置定期模式上报间隔
    operationID = TaskOperationID.mk_mt_taskConfigPeriodicModeReportIntervalOperation;
  } else if (cmd === '42') {
    // 设置定时模式定位策略
    operationID = TaskOperationID.mk_mt_taskConfigTimingModePositioningStrategyOperation;
  } else if (cmd === '43') {
    // 设置定时模式时间点
    operationID = TaskOperationID.mk_mt_taskConfigTimingModeReportingTimePointOperation;
  } else if (cmd === '44') {
    // 设置运动模式事件
    operationID = TaskOperationID.mk_mt_taskConfigMotionModeEventsOperation;
  } else if (cmd === '45') {
    // 设置运动开始定位上报次数
    operationID = TaskOperationID.mk_mt_taskConfigMotionModeNumberOfFixOnStartOperation;
  } else if (cmd === '46') {
    // 设置运动开始定位策略
    operationID = TaskOperationID.mk_mt_taskConfigMotionModePosStrategyOnStartOperation;
  } else if (cmd === '47') {
    // 设置运动中定位间隔
    operationID = TaskOperationID.mk_mt_taskConfigMotionModeReportIntervalInTripOperation;
  } else if (cmd === '48') {
    // 设置运动中定位策略
    operationID = TaskOperationID.mk_mt_taskConfigMotionModePosStrategyInTripOperation;
  } else if (cmd === '49') {
    // 设置运动结束判断时间
    operationID = TaskOperationID.mk_mt_taskConfigMotionModeTripEndTimeoutOperation;
  } else if (cmd === '4a') {
    // 设置运动结束定位次数
    operationID = TaskOperationID.mk_mt_taskConfigMotionModeNumberOfFixOnEndOperation;
  } else if (cmd === '4b') {
    // 设置运动结束定位间隔
    operationID = TaskOperationID.mk_mt_taskConfigMotionModeReportIntervalOnEndOperation;
  } else if (cmd === '4c') {
    // 设置运动结束定位策略
    operationID = TaskOperationID.mk_mt_taskConfigMotionModePosStrategyOnEndOperation;
  } else if (cmd === '50') {
    // 配置WIFI定位数据格式
    operationID = TaskOperationID.mk_mt_taskConfigWifiDataTypeOperation;
  } else if (cmd === '51') {
    // 配置WIFI扫描超时时间
    operationID = TaskOperationID.mk_mt_taskConfigWifiPositioningTimeoutOperation;
  } else if (cmd === '52') {
    // 配置WIFI定位成功BSSID数量
    operationID = TaskOperationID.mk_mt_taskConfigWifiNumberOfBSSIDOperation;
  } else if (cmd === '53') {
    // 配置蓝牙定位超时时间
    operationID = TaskOperationID.mk_mt_taskConfigBlePositioningTimeoutOperation;
  } else if (cmd === '54') {
    // 配置蓝牙定位mac数量
    operationID = TaskOperationID.mk_mt_taskConfigBlePositioningNumberOfMacOperation;
  } else if (cmd === '55') {
    // 配置rssi过滤规则
    operationID = TaskOperationID.mk_mt_taskConfigRssiFilterValueOperation;
  } else if (cmd === '56') {
    // 配置蓝牙扫描PHY选择
    operationID = TaskOperationID.mk_mt_taskConfigScanningPHYTypeOperation;
  } else if (cmd === '57') {
    // 配置广播内容过滤逻辑
    operationID = TaskOperationID.mk_mt_taskConfigFilterRelationshipOperation;
  } else if (cmd === '58') {
    // 配置精准过滤MAC开关
    operationID = TaskOperationID.mk_mt_taskConfigFilterByMacPreciseMatchOperation;
  } else if (cmd === '59') {
    // 配置反向过滤MAC开关
    operationID = TaskOperationID.mk_mt_taskConfigFilterByMacReverseFilterOperation;
  } else if (cmd === '5a') {
    // 配置MAC过滤规则
    operationID = TaskOperationID.mk_mt_taskConfigFilterMACAddressListOperation;
  } else if (cmd === '5b') {
    // 配置精准过滤Adv Name开关
    operationID = TaskOperationID.mk_mt_taskConfigFilterByAdvNamePreciseMatchOperation;
  } else if (cmd === '5c') {
    // 配置反向过滤Adv Name开关
    operationID = TaskOperationID.mk_mt_taskConfigFilterByAdvNameReverseFilterOperation;
  } else if (cmd === '5d') {
    // 配置Adv Name过滤规则 (分包)
    operationID = TaskOperationID.mk_mt_taskConfigFilterAdvNameListOperation;
  } else if (cmd === '5f') {
    // 配置iBeacon类型过滤开关
    operationID = TaskOperationID.mk_mt_taskConfigFilterByBeaconStatusOperation;
  } else if (cmd === '60') {
    // 配置iBeacon类型过滤Major范围
    operationID = TaskOperationID.mk_mt_taskConfigFilterByBeaconMajorOperation;
  } else if (cmd === '61') {
    // 配置iBeacon类型过滤Minor范围
    operationID = TaskOperationID.mk_mt_taskConfigFilterByBeaconMinorOperation;
  } else if (cmd === '62') {
    // 配置iBeacon类型过滤UUID
    operationID = TaskOperationID.mk_mt_taskConfigFilterByBeaconUUIDOperation;
  } else if (cmd === '63') {
    // 配置BXP-iBeacon类型过滤开关
    operationID = TaskOperationID.mk_mt_taskConfigFilterByBXPBeaconStatusOperation;
  } else if (cmd === '64') {
    // 配置BXP-iBeacon类型过滤Major范围
    operationID = TaskOperationID.mk_mt_taskConfigFilterByBXPBeaconMajorOperation;
  } else if (cmd === '65') {
    // 配置BXP-iBeacon类型过滤Minor范围
    operationID = TaskOperationID.mk_mt_taskConfigFilterByBXPBeaconMinorOperation;
  } else if (cmd === '66') {
    // 配置BXP-iBeacon类型过滤UUID
    operationID = TaskOperationID.mk_mt_taskConfigFilterByBXPBeaconUUIDOperation;
  } else if (cmd === '67') {
    // 配置BXP-TagID类型过滤开关
    operationID = TaskOperationID.mk_mt_taskConfigFilterByBXPTagIDStatusOperation;
  } else if (cmd === '68') {
    // 配置BXP-TagID类型精准过滤Tag-ID开关
    operationID = TaskOperationID.mk_mt_taskConfigPreciseMatchTagIDStatusOperation;
  } else if (cmd === '69') {
    // 配置BXP-TagID类型反向过滤Tag-ID开关
    operationID = TaskOperationID.mk_mt_taskConfigReverseFilterTagIDStatusOperation;
  } else if (cmd === '6a') {
    // 配置BXP-TagID过滤规则
    operationID = TaskOperationID.mk_mt_taskConfigFilterBXPTagIDListOperation;
  } else if (cmd === '6b') {
    // 配置UID类型过滤开关
    operationID = TaskOperationID.mk_mt_taskConfigFilterByUIDStatusOperation;
  } else if (cmd === '6c') {
    // 配置UID类型过滤Namespace ID
    operationID = TaskOperationID.mk_mt_taskConfigFilterByUIDNamespaceIDOperation;
  } else if (cmd === '6d') {
    // 配置UID类型过滤Instance ID
    operationID = TaskOperationID.mk_mt_taskConfigFilterByUIDInstanceIDOperation;
  } else if (cmd === '6e') {
    // 配置URL类型过滤开关
    operationID = TaskOperationID.mk_mt_taskConfigFilterByURLStatusOperation;
  } else if (cmd === '6f') {
    // 配置URL类型过滤的内容
    operationID = TaskOperationID.mk_mt_taskConfigFilterByURLContentOperation;
  } else if (cmd === '70') {
    // 配置TLM类型开关
    operationID = TaskOperationID.mk_mt_taskConfigFilterByTLMStatusOperation;
  } else if (cmd === '71') {
    // 配置TLM过滤数据类型
    operationID = TaskOperationID.mk_mt_taskConfigFilterByTLMVersionOperation;
  } else if (cmd === '72') {
    // 配置BeaconX Pro-ACC设备过滤开关
    operationID = TaskOperationID.mk_mt_taskConfigBXPAccFilterStatusOperation;
  } else if (cmd === '73') {
    // 配置BeaconX Pro-TH设备过滤开关
    operationID = TaskOperationID.mk_mt_taskConfigBXPTHFilterStatusOperation;
  } else if (cmd === '74') {
    // 配置Other过滤关系开关
    operationID = TaskOperationID.mk_mt_taskConfigFilterByOtherStatusOperation;
  } else if (cmd === '75') {
    // 配置Other过滤条件逻辑关系
    operationID = TaskOperationID.mk_mt_taskConfigFilterByOtherRelationshipOperation;
  } else if (cmd === '76') {
    // 配置Other过滤条件列表
    operationID = TaskOperationID.mk_mt_taskConfigFilterByOtherConditionsOperation;
  } else if (cmd === '77') {
    // 配置GPS定位超时时间(L76C)
    operationID = TaskOperationID.mk_mt_taskConfigLCPositioningTimeoutOperation;
  } else if (cmd === '78') {
    // 配置PDOP(L76C)
    operationID = TaskOperationID.mk_mt_taskConfigLCPDOPOperation;
  } else if (cmd === '79') {
    // 配置GPS极限上传模式(L76C)
    operationID = TaskOperationID.mk_mt_taskConfigLCGpsExtrmeModeStatusOperation;
  } else if (cmd === '7a') {
    // 配置GPS定位超时时间(LR1110)
    operationID = TaskOperationID.mk_mt_taskConfigLRPositioningTimeoutOperation;
  } else if (cmd === '7b') {
    // 配置GPS搜星数量(LR1110)
    operationID = TaskOperationID.mk_mt_taskConfigLRStatelliteThresholdOperation;
  } else if (cmd === '7c') {
    // 配置GPS定位数据格式(LR1110)
    operationID = TaskOperationID.mk_mt_taskConfigLRGPSDataTypeOperation;
  } else if (cmd === '7d') {
    // 配置GPS定位星座(LR1110)
    operationID = TaskOperationID.mk_mt_taskConfigLRPositioningSystemOperation;
  } else if (cmd === '7e') {
    // 配置定位方式选择(LR1110)
    operationID = TaskOperationID.mk_mt_taskConfigLRAutonomousAidingOperation;
  } else if (cmd === '7f') {
    // 配置辅助定位经纬度(LR1110)
    operationID = TaskOperationID.mk_mt_taskConfigLRLatitudeLongitudeOperation;
  } else if (cmd === '80') {
    // 配置星历开始更新事件开关(LR1110)
    operationID = TaskOperationID.mk_mt_taskConfigLRNotifyOnEphemerisStartStatusOperation;
  } else if (cmd === '81') {
    // 配置星历结束更新事件开关(LR1110)
    operationID = TaskOperationID.mk_mt_taskConfigLRNotifyOnEphemerisEndStatusOperation;
  } else if (cmd === '82') {
    // 配置BXP-DeviceInfo过滤开关
    operationID = TaskOperationID.mk_mt_taskConfigFilterByBXPDeviceInfoStatusOperation;
  } else if (cmd === '83') {
    // 配置BXP-Button过滤开关
    operationID = TaskOperationID.mk_mt_taskConfigFilterByBXPButtonStatusOperation;
  } else if (cmd === '84') {
    // 配置BXP-Button类型过滤内容
    operationID = TaskOperationID.mk_mt_taskConfigFilterByBXPButtonAlarmStatusOperation;
  } else if (cmd === '85') {
    // 配置蓝牙定位机制
    operationID = TaskOperationID.mk_mt_taskConfigBluetoothFixMechanismOperation;
  } else if (cmd === '91') {
    // 配置LoRaWAN频段
    operationID = TaskOperationID.mk_mt_taskConfigRegionOperation;
  } else if (cmd === '92') {
    // 配置LoRaWAN入网类型
    operationID = TaskOperationID.mk_mt_taskConfigModemOperation;
  } else if (cmd === '93') {
    // 配置LoRaWAN DEVEUI
    operationID = TaskOperationID.mk_mt_taskConfigDEVEUIOperation;
  } else if (cmd === '94') {
    // 配置LoRaWAN APPEUI
    operationID = TaskOperationID.mk_mt_taskConfigAPPEUIOperation;
  } else if (cmd === '95') {
    // 配置LoRaWAN APPKEY
    operationID = TaskOperationID.mk_mt_taskConfigAPPKEYOperation;
  } else if (cmd === '96') {
    // 配置LoRaWAN DEVADDR
    operationID = TaskOperationID.mk_mt_taskConfigDEVADDROperation;
  } else if (cmd === '97') {
    // 配置LoRaWAN APPSKEY
    operationID = TaskOperationID.mk_mt_taskConfigAPPSKEYOperation;
  } else if (cmd === '98') {
    // 配置LoRaWAN nwkSkey
    operationID = TaskOperationID.mk_mt_taskConfigNWKSKEYOperation;
  } else if (cmd === '99') {
    // 配置LoRaWAN 上行数据类型
    operationID = TaskOperationID.mk_mt_taskConfigMessageTypeOperation;
  } else if (cmd === '9a') {
    // 配置LoRaWAN CH
    operationID = TaskOperationID.mk_mt_taskConfigCHValueOperation;
  } else if (cmd === '9b') {
    // 配置LoRaWAN DR
    operationID = TaskOperationID.mk_mt_taskConfigDRValueOperation;
  } else if (cmd === '9c') {
    // 配置LoRaWAN 数据发送策略
    operationID = TaskOperationID.mk_mt_taskConfigUplinkStrategyOperation;
  } else if (cmd === '9d') {
    // 配置LoRaWAN duty cycle
    operationID = TaskOperationID.mk_mt_taskConfigDutyCycleStatusOperation;
  } else if (cmd === '9e') {
    // 配置LoRaWAN devtime指令同步间隔
    operationID = TaskOperationID.mk_mt_taskConfigTimeSyncIntervalOperation;
  } else if (cmd === '9f') {
    // 配置LoRaWAN LinkCheckReq指令间隔
    operationID = TaskOperationID.mk_mt_taskConfigNetworkCheckIntervalOperation;
  } else if (cmd === 'a0') {
    // 配置ADR_ACK_LIMIT
    operationID = TaskOperationID.mk_mt_taskConfigLorawanADRACKLimitOperation;
  } else if (cmd === 'a1') {
    // 配置ADR_ACK_DELAY
    operationID = TaskOperationID.mk_mt_taskConfigLorawanADRACKDelayOperation;
  } else if (cmd === 'a2') {
    // 配置LoRaWAN 重传次数
    operationID = TaskOperationID.mk_mt_taskConfigMaxRetransmissionTimesOperation;
  } else if (cmd === 'b0') {
    // 配置下行请求定位策略
    operationID = TaskOperationID.mk_mt_taskConfigDownlinkPositioningStrategyyOperation;
  } else if (cmd === 'b1') {
    // 配置三轴唤醒条件
    operationID = TaskOperationID.mk_mt_taskConfigThreeAxisWakeupConditionsOperation;
  } else if (cmd === 'b2') {
    // 配置运动检测判断
    operationID = TaskOperationID.mk_mt_taskConfigThreeAxisMotionParametersOperation;
  } else if (cmd === 'b3') {
    // 配置震动检测使能
    operationID = TaskOperationID.mk_mt_taskConfigShockDetectionStatusOperation;
  } else if (cmd === 'b4') {
    // 配置震动检测阈值
    operationID = TaskOperationID.mk_mt_taskConfigShockThresholdsOperation;
  } else if (cmd === 'b5') {
    // 配置震动上发间隔
    operationID = TaskOperationID.mk_mt_taskConfigShockDetectionReportIntervalOperation;
  } else if (cmd === 'b6') {
    // 配置震动次数判断间隔
    operationID = TaskOperationID.mk_mt_taskConfigShockTimeoutOperation;
  } else if (cmd === 'b7') {
    // 配置闲置功能使能
    operationID = TaskOperationID.mk_mt_taskConfigManDownDetectionStatusOperation;
  } else if (cmd === 'b8') {
    // 配置闲置超时时间
    operationID = TaskOperationID.mk_mt_taskConfigIdleDetectionTimeoutOperation;
  } else if (cmd === 'b9') {
    // 闲置状态清除
    operationID = TaskOperationID.mk_mt_taskConfigIdleStutasResetOperation;
  } else if (cmd === 'ba') {
    // 配置活动记录使能
    operationID = TaskOperationID.mk_mt_taskConfigActiveStateCountStatusOperation;
  } else if (cmd === 'bb') {
    // 配置活动判定间隔
    operationID = TaskOperationID.mk_mt_taskConfigActiveStateTimeoutOperation;
  } else if (cmd === 'c0') {
    // 读取多少天本地存储的数据
    operationID = TaskOperationID.mk_mt_taskReadNumberOfDaysStoredDataOperation;
  } else if (cmd === 'c1') {
    // 清除存储的所有数据
    operationID = TaskOperationID.mk_mt_taskClearAllDatasOperation;
  } else if (cmd === 'c2') {
    // 暂停/恢复数据传输
    operationID = TaskOperationID.mk_mt_taskPauseSendLocalDataOperation;
  }

  return dataParserGetDataSuccess({success}, operationID);
}

export function parseReadDataWithCharacteristic(
  uuid: string,
  data: Uint8Array,
): TaskParseResult {
  const normalized = normalizeUuid(uuid);
  if (normalized === '2A24') {
    const modeID = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {modeID},
      TaskOperationID.mk_mt_taskReadDeviceModelOperation,
    );
  }
  if (normalized === '2A26') {
    const firmware = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {firmware},
      TaskOperationID.mk_mt_taskReadFirmwareOperation,
    );
  }
  if (normalized === '2A27') {
    const hardware = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {hardware},
      TaskOperationID.mk_mt_taskReadHardwareOperation,
    );
  }
  if (normalized === '2A28') {
    const software = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {software},
      TaskOperationID.mk_mt_taskReadSoftwareOperation,
    );
  }
  if (normalized === '2A29') {
    const manufacturer = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {manufacturer},
      TaskOperationID.mk_mt_taskReadManufacturerOperation,
    );
  }
  if (normalized === 'AA00') {
    const hexContent = hexStringFromData(data);
    let state = '';
    if (hexContent.length === 10) {
      state = hexContent.substring(8, 10);
    }
    return dataParserGetDataSuccess(
      {state},
      TaskOperationID.mk_mt_connectPasswordOperation,
    );
  }
  if (normalized === 'AA02') {
    return parseCustomData(data);
  }
  return {};
}

export function parseWriteDataWithCharacteristic(
  _uuid: string,
  _data: Uint8Array,
): TaskParseResult {
  return {};
}