/**
 * MKMTInterface+MKMTConfig — full write/config API (aligned with iOS SDK)
 */

import {TaskOperationID} from './TaskOperationID';
import {fetchHexValue, hexStringFromSignedNumber} from '../utils/BleHexUtils';
import {
  BluetoothFixMechanism,
  DeviceMode,
  LoRaWanModem,
  FilterByOther,
  LoRaWanRegion,
  PositioningStrategy,
  TxPower,
  LowPowerPrompt,
  FilterRelationship,
  FilterByTLMVersion,
  MessageType,
  DataFormat,
  PHYMode,
  PositioningSystem,
} from './MKMTSDKDefines';
import type {IndicatorSettings} from './MKMTSDKDataAdopter';
import {
  fetchDataFormatString,
  fetchPHYTypeString,
  fetchLRPositioningSystemString,
} from './MKMTSDKDataAdopter'
import {
  type FailedBlock,
  type SucBlock,
  buildAsciiContentCommand,
  buildAsciiNameCommand,
  buildFilterMacListCommand,
  buildFilterOtherConditionsCommand,
  buildFilterTagOrTofListCommand,
  buildHexFieldCommand,
  buildVariableHexCommand,
  configBool,
  configData,
  fetchBluetoothFixMechanismString,
  fetchDeviceModeValue,
  fetchPositioningStrategyCommand,
  fetchTimingModeReportingTimePoint,
  fetchTxPower,
  lorawanRegionString,
  paramsError,
  parseIndicatorSettingsCommand,
  parseOtherRelationshipToCmd,
  passwordToHex,
  sendChunkedAdvNameList,
} from './MKMTConfigSupport';
import { 
  type BLEFilterRawData,
  type TimingTimePoint, 
} from './MKMTSDKDefines';

const SucBlockVoid = (suc?: SucBlock) => suc?.();

export const MKMTInterfaceConfig = {
  // ==================== Battery ====================
  configLowPowerLoRaVoltageThreshold(threshold: number, suc?: SucBlock, failed?: FailedBlock) {
    if (threshold < 44 || threshold > 64) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigLowPowerLoRaVoltageThresholdOperation, `ed010101${fetchHexValue(threshold, 1)}`, suc, failed);
  },
  configLowPowerLoRaMinSampleInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 1 || interval > 1440) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigLowPowerLoRaMinSampleIntervalOperation, `ed010202${fetchHexValue(interval, 2)}`, suc, failed);
  },
  configLowPowerLoRaSampleTimes(times: number, suc?: SucBlock, failed?: FailedBlock) {
    if (times < 1 || times > 100) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigLowPowerLoRaSampleTimesOperation, `ed010301${fetchHexValue(times, 1)}`, suc, failed);
  },
  configLowPowerGPSVoltageThreshold(threshold: number, suc?: SucBlock, failed?: FailedBlock) {
    if (threshold < 44 || threshold > 64) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigLowPowerGPSVoltageThresholdOperation, `ed010401${fetchHexValue(threshold, 1)}`, suc, failed);
  },
  configLowPowerGPSMinSampleInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 1 || interval > 1440) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigLowPowerGPSMinSampleIntervalOperation, `ed010502${fetchHexValue(interval, 2)}`, suc, failed);
  },
  configLowPowerGPSSampleTimes(times: number, suc?: SucBlock, failed?: FailedBlock) {
    if (times < 1 || times > 100) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigLowPowerGPSSampleTimesOperation, `ed010601${fetchHexValue(times, 1)}`, suc, failed);
  },
  batteryNewReset(suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_mt_taskBatteryNewResetOperation, 'ed010700', suc, failed);
  },

  // ==================== System ====================
  powerOff(suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_mt_taskPowerOffOperation, 'ed011000', suc, failed);
  },
  restartDevice(suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_mt_taskRestartDeviceOperation, 'ed011100', suc, failed);
  },
  factoryReset(suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_mt_taskFactoryResetOperation, 'ed011200', suc, failed);
  },
  configDeviceTime(timestamp: number, suc?: SucBlock, failed?: FailedBlock) {
    const value = fetchHexValue(timestamp, 4);
    configData(TaskOperationID.mk_mt_taskConfigDeviceTimeOperation, `ed011304${value}`, suc, failed);
  },
  configTimeZone(timeZone: number, suc?: SucBlock, failed?: FailedBlock) {
    if (timeZone < -24 || timeZone > 28) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigTimeZoneOperation, `ed011401${hexStringFromSignedNumber(timeZone)}`, suc, failed);
  },
  configWorkMode(deviceMode: DeviceMode, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_mt_taskConfigWorkModeOperation, `ed011501${fetchDeviceModeValue(deviceMode)}`, suc, failed);
  },
  configIndicatorSettings(settings: IndicatorSettings, suc?: SucBlock, failed?: FailedBlock) {
    const value = parseIndicatorSettingsCommand(settings);
    if (!value) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigIndicatorSettingsOperation, `ed011601${value}`, suc, failed);
  },
  configHeartbeatInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 300 || interval > 86400) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigHeartbeatIntervalOperation, `ed011704${fetchHexValue(interval, 4)}`, suc, failed);
  },
  configShutdownPayloadStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigShutdownPayloadStatusOperation, isOn, 'ed01190101', 'ed01190100', suc, failed);
  },
  configOfflineFix(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigOfflineFixOperation, isOn, 'ed011a0101', 'ed011a0100', suc, failed);
  },
  configLowPowerPayloadStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigLowPowerPayloadStatusOperation, isOn, 'ed011b0101', 'ed011b0100', suc, failed);
  },
  configLowPowerPrompt(prompt: LowPowerPrompt, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_mt_taskConfigLowPowerPromptOperation, `ed011c01${fetchHexValue(prompt, 1)}`, suc, failed);
  },
  batteryReset(suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_mt_taskBatteryResetOperation, 'ed012600', suc, failed);
  },
  configAxisSwitchStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigAxisSwitchStatusOperation, isOn, 'ed01290101', 'ed01290100', suc, failed);
  },

  // ==================== BLE Params ====================
  configNeedPassword(need: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigNeedPasswordOperation, need, 'ed01300101', 'ed01300100', suc, failed);
  },
  configPassword(password: string, suc?: SucBlock, failed?: FailedBlock) {
    if (!password || password.length !== 8) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigPasswordOperation, `ed013108${passwordToHex(password)}`, suc, failed);
  },
  configBroadcastTimeout(timeout: number, suc?: SucBlock, failed?: FailedBlock) {
    if (timeout < 1 || timeout > 60) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigBroadcastTimeoutOperation, `ed013201${fetchHexValue(timeout, 1)}`, suc, failed);
  },
  configTxPower(txPower: TxPower, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_mt_taskConfigTxPowerOperation, `ed013301${fetchTxPower(txPower)}`, suc, failed);
  },
  configDeviceName(deviceName: string, suc?: SucBlock, failed?: FailedBlock) {
    if (!deviceName || deviceName.length > 16) { paramsError(failed); return; }
    const cmd = buildAsciiNameCommand('ed0134', deviceName);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigDeviceNameOperation, cmd, suc, failed);
  },

  // ==================== Mode ====================
  configPeriodicModePositioningStrategy(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_mt_taskConfigPeriodicModePositioningStrategyOperation, `ed014001${fetchPositioningStrategyCommand(strategy)}`, suc, failed);
  },
  configPeriodicModeReportInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 30 || interval > 86400) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigPeriodicModeReportIntervalOperation, `ed014104${fetchHexValue(interval, 4)}`, suc, failed);
  },
  configTimingModePositioningStrategy(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_mt_taskConfigTimingModePositioningStrategyOperation, `ed014201${fetchPositioningStrategyCommand(strategy)}`, suc, failed);
  },
  configTimingModeReportingTimePoint(dataList: TimingTimePoint[], suc?: SucBlock, failed?: FailedBlock) {
    const d = fetchTimingModeReportingTimePoint(dataList);
    if (!d) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigTimingModeReportingTimePointOperation, `ed0143${d}`, suc, failed);
  },
  configMotionModeEvents(protocol: {
    notifyEventOnStart: boolean;
    fixOnStart: boolean;
    notifyEventInTrip: boolean;
    fixInTrip: boolean;
    notifyEventOnEnd: boolean;
    fixOnEnd: boolean;
  }, suc?: SucBlock, failed?: FailedBlock) {
    const notifyEventOnStart = protocol.notifyEventOnStart ? '1' : '0';
    const fixOnStart = protocol.fixOnStart ? '1' : '0';
    const notifyEventInTrip = protocol.notifyEventInTrip ? '1' : '0';
    const fixInTrip = protocol.fixInTrip ? '1' : '0';
    const notifyEventOnEnd = protocol.notifyEventOnEnd ? '1' : '0';
    const fixOnEnd = protocol.fixOnEnd ? '1' : '0';
    const binary = `00${fixOnEnd}${notifyEventOnEnd}${fixInTrip}${notifyEventInTrip}${fixOnStart}${notifyEventOnStart}`;
    const cmdValue = parseInt(binary, 2).toString(16).padStart(2, '0');
    configData(TaskOperationID.mk_mt_taskConfigMotionModeEventsOperation, `ed014401${cmdValue}`, suc, failed);
  },
  configMotionModeNumberOfFixOnStart(number: number, suc?: SucBlock, failed?: FailedBlock) {
    if (number < 1 || number > 255) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigMotionModeNumberOfFixOnStartOperation, `ed014501${fetchHexValue(number, 1)}`, suc, failed);
  },
  configMotionModePosStrategyOnStart(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_mt_taskConfigMotionModePosStrategyOnStartOperation, `ed014601${fetchPositioningStrategyCommand(strategy)}`, suc, failed);
  },
  configMotionModeReportIntervalInTrip(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 10 || interval > 86400) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigMotionModeReportIntervalInTripOperation, `ed014704${fetchHexValue(interval, 4)}`, suc, failed);
  },
  configMotionModePosStrategyInTrip(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_mt_taskConfigMotionModePosStrategyInTripOperation, `ed014801${fetchPositioningStrategyCommand(strategy)}`, suc, failed);
  },
  configMotionModeTripEndTimeout(time: number, suc?: SucBlock, failed?: FailedBlock) {
    if (time < 3 || time > 180) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigMotionModeTripEndTimeoutOperation, `ed014901${fetchHexValue(time, 1)}`, suc, failed);
  },
  configMotionModeNumberOfFixOnEnd(number: number, suc?: SucBlock, failed?: FailedBlock) {
    if (number < 1 || number > 255) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigMotionModeNumberOfFixOnEndOperation, `ed014a01${fetchHexValue(number, 1)}`, suc, failed);
  },
  configMotionModeReportIntervalOnEnd(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 10 || interval > 300) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigMotionModeReportIntervalOnEndOperation, `ed014b02${fetchHexValue(interval, 2)}`, suc, failed);
  },
  configMotionModePosStrategyOnEnd(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_mt_taskConfigMotionModePosStrategyOnEndOperation, `ed014c01${fetchPositioningStrategyCommand(strategy)}`, suc, failed);
  },

  // ==================== Positioning ====================
  configWifiDataType(dataType: DataFormat, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_mt_taskConfigWifiDataTypeOperation, `ed015001${fetchDataFormatString(dataType)}`, suc, failed);
  },
  configWifiPositioningTimeout(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 1 || interval > 4) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigWifiPositioningTimeoutOperation, `ed015101${fetchHexValue(interval, 1)}`, suc, failed);
  },
  configWifiNumberOfBSSID(number: number, suc?: SucBlock, failed?: FailedBlock) {
    if (number < 1 || number > 5) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigWifiNumberOfBSSIDOperation, `ed015201${fetchHexValue(number, 1)}`, suc, failed);
  },
  configBlePositioningTimeout(timeout: number, suc?: SucBlock, failed?: FailedBlock) {
    if (timeout < 1 || timeout > 10) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigBlePositioningTimeoutOperation, `ed015301${fetchHexValue(timeout, 1)}`, suc, failed);
  },
  configBlePositioningNumberOfMac(number: number, suc?: SucBlock, failed?: FailedBlock) {
    if (number < 1 || number > 5) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigBlePositioningNumberOfMacOperation, `ed015401${fetchHexValue(number, 1)}`, suc, failed);
  },
  configRssiFilterValue(rssi: number, suc?: SucBlock, failed?: FailedBlock) {
    if (rssi < -127 || rssi > 0) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigRssiFilterValueOperation, `ed015501${hexStringFromSignedNumber(rssi)}`, suc, failed);
  },
  configScanningPHYType(mode: PHYMode, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_mt_taskConfigScanningPHYTypeOperation, `ed015601${fetchPHYTypeString(mode)}`, suc, failed);
  },
  configFilterRelationship(relationship: FilterRelationship, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_mt_taskConfigFilterRelationshipOperation, `ed015701${fetchHexValue(relationship, 1)}`, suc, failed);
  },
  configFilterByMacPreciseMatch(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigFilterByMacPreciseMatchOperation, isOn, 'ed01580101', 'ed01580100', suc, failed);
  },
  configFilterByMacReverseFilter(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigFilterByMacReverseFilterOperation, isOn, 'ed01590101', 'ed01590100', suc, failed);
  },
  configFilterMACAddressList(macList: string[], suc?: SucBlock, failed?: FailedBlock) {
    if (macList.length > 10) { paramsError(failed); return; }
    const cmd = buildFilterMacListCommand(macList);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigFilterMACAddressListOperation, cmd, suc, failed);
  },
  configFilterByAdvNamePreciseMatch(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigFilterByAdvNamePreciseMatchOperation, isOn, 'ed015b0101', 'ed015b0100', suc, failed);
  },
  configFilterByAdvNameReverseFilter(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigFilterByAdvNameReverseFilterOperation, isOn, 'ed015c0101', 'ed015c0100', suc, failed);
  },
  configFilterAdvNameList(nameList: string[], suc?: SucBlock, failed?: FailedBlock) {
    sendChunkedAdvNameList(nameList, suc, failed);
  },
  configFilterByBeaconStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigFilterByBeaconStatusOperation, isOn, 'ed015f0101', 'ed015f0100', suc, failed);
  },
  configFilterByBeaconMajor(isOn: boolean, minValue: number, maxValue: number, suc?: SucBlock, failed?: FailedBlock) {
    if (isOn && (minValue < 0 || minValue > 65535 || maxValue < minValue || maxValue > 65535)) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigFilterByBeaconMajorOperation, `ed016005${isOn ? '01' : '00'}${fetchHexValue(minValue, 2)}${fetchHexValue(maxValue, 2)}`, suc, failed);
  },
  configFilterByBeaconMinor(isOn: boolean, minValue: number, maxValue: number, suc?: SucBlock, failed?: FailedBlock) {
    if (isOn && (minValue < 0 || minValue > 65535 || maxValue < minValue || maxValue > 65535)) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigFilterByBeaconMinorOperation, `ed016105${isOn ? '01' : '00'}${fetchHexValue(minValue, 2)}${fetchHexValue(maxValue, 2)}`, suc, failed);
  },
  configFilterByBeaconUUID(uuid: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildVariableHexCommand('ed0162', uuid, 16);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigFilterByBeaconUUIDOperation, cmd, suc, failed);
  },
  configFilterByBXPBeaconStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigFilterByBXPBeaconStatusOperation, isOn, 'ed01630101', 'ed01630100', suc, failed);
  },
  configFilterByBXPBeaconMajor(isOn: boolean, minValue: number, maxValue: number, suc?: SucBlock, failed?: FailedBlock) {
    if (isOn && (minValue < 0 || minValue > 65535 || maxValue < minValue || maxValue > 65535)) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigFilterByBXPBeaconMajorOperation, `ed016405${isOn ? '01' : '00'}${fetchHexValue(minValue, 2)}${fetchHexValue(maxValue, 2)}`, suc, failed);
  },
  configFilterByBXPBeaconMinor(isOn: boolean, minValue: number, maxValue: number, suc?: SucBlock, failed?: FailedBlock) {
    if (isOn && (minValue < 0 || minValue > 65535 || maxValue < minValue || maxValue > 65535)) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigFilterByBXPBeaconMinorOperation, `ed016505${isOn ? '01' : '00'}${fetchHexValue(minValue, 2)}${fetchHexValue(maxValue, 2)}`, suc, failed);
  },
  configFilterByBXPBeaconUUID(uuid: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildVariableHexCommand('ed0166', uuid, 16);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigFilterByBXPBeaconUUIDOperation, cmd, suc, failed);
  },
  configFilterByBXPTagIDStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigFilterByBXPTagIDStatusOperation, isOn, 'ed01670101', 'ed01670100', suc, failed);
  },
  configPreciseMatchTagIDStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigPreciseMatchTagIDStatusOperation, isOn, 'ed01680101', 'ed01680100', suc, failed);
  },
  configReverseFilterTagIDStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigReverseFilterTagIDStatusOperation, isOn, 'ed01690101', 'ed01690100', suc, failed);
  },
  configFilterBXPTagIDList(tagIDList: string[], suc?: SucBlock, failed?: FailedBlock) {
    if (tagIDList.length > 10) { paramsError(failed); return; }
    const cmd = buildFilterTagOrTofListCommand('ed016a', tagIDList, 6);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigFilterBXPTagIDListOperation, cmd, suc, failed);
  },
  configFilterByUIDStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigFilterByUIDStatusOperation, isOn, 'ed016b0101', 'ed016b0100', suc, failed);
  },
  configFilterByUIDNamespaceID(namespaceID: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildVariableHexCommand('ed016c', namespaceID, 10);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigFilterByUIDNamespaceIDOperation, cmd, suc, failed);
  },
  configFilterByUIDInstanceID(instanceID: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildVariableHexCommand('ed016d', instanceID, 6);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigFilterByUIDInstanceIDOperation, cmd, suc, failed);
  },
  configFilterByURLStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigFilterByURLStatusOperation, isOn, 'ed016e0101', 'ed016e0100', suc, failed);
  },
  configFilterByURLContent(content: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildAsciiContentCommand('ed016f', content, 100);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigFilterByURLContentOperation, cmd, suc, failed);
  },
  configFilterByTLMStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigFilterByTLMStatusOperation, isOn, 'ed01700101', 'ed01700100', suc, failed);
  },
  configFilterByTLMVersion(version: FilterByTLMVersion, suc?: SucBlock, failed?: FailedBlock) {
    let versionString = '00';
    if (version === FilterByTLMVersion.V0) { versionString = '01'; }
    else if (version === FilterByTLMVersion.V1) { versionString = '02'; }
    configData(TaskOperationID.mk_mt_taskConfigFilterByTLMVersionOperation, `ed017101${versionString}`, suc, failed);
  },
  configBXPAccFilterStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigBXPAccFilterStatusOperation, isOn, 'ed01720101', 'ed01720100', suc, failed);
  },
  configBXPTHFilterStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigBXPTHFilterStatusOperation, isOn, 'ed01730101', 'ed01730100', suc, failed);
  },
  configFilterByOtherStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigFilterByOtherStatusOperation, isOn, 'ed01740101', 'ed01740100', suc, failed);
  },
  configFilterByOtherRelationship(relationship: FilterByOther, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_mt_taskConfigFilterByOtherRelationshipOperation, `ed017501${parseOtherRelationshipToCmd(relationship)}`, suc, failed);
  },
  configFilterByOtherConditions(conditions: BLEFilterRawData[], suc?: SucBlock, failed?: FailedBlock) {
    if (!conditions || conditions.length > 3) { paramsError(failed); return; }
    const cmd = buildFilterOtherConditionsCommand(conditions);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigFilterByOtherConditionsOperation, cmd, suc, failed);
  },

  // ==================== GPS (L76C) ====================
  configLCPositioningTimeout(timeout: number, suc?: SucBlock, failed?: FailedBlock) {
    if (timeout < 60 || timeout > 600) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigLCPositioningTimeoutOperation, `ed017702${fetchHexValue(timeout, 2)}`, suc, failed);
  },
  configLCPDOP(pdop: number, suc?: SucBlock, failed?: FailedBlock) {
    if (pdop < 25 || pdop > 100) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigLCPDOPOperation, `ed017801${fetchHexValue(pdop, 1)}`, suc, failed);
  },
  configLCGpsExtrmeModeStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigLCGpsExtrmeModeStatusOperation, isOn, 'ed01790101', 'ed01790100', suc, failed);
  },

  // ==================== GPS (LR1110) ====================
  configLRPositioningTimeout(timeout: number, suc?: SucBlock, failed?: FailedBlock) {
    if (timeout < 1 || timeout > 5) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigLRPositioningTimeoutOperation, `ed017a01${fetchHexValue(timeout, 1)}`, suc, failed);
  },
  configLRStatelliteThreshold(threshold: number, suc?: SucBlock, failed?: FailedBlock) {
    if (threshold < 4 || threshold > 10) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigLRStatelliteThresholdOperation, `ed017b01${fetchHexValue(threshold, 1)}`, suc, failed);
  },
  configLRGPSDataType(format: DataFormat, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_mt_taskConfigLRGPSDataTypeOperation, `ed017c01${fetchDataFormatString(format)}`, suc, failed);
  },
  configLRPositioningSystem(system: PositioningSystem, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_mt_taskConfigLRPositioningSystemOperation, `ed017d01${fetchLRPositioningSystemString(system)}`, suc, failed);
  },
  configLRAutonomousAiding(aiding: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_mt_taskConfigLRAutonomousAidingOperation, aiding ? 'ed017e0100' : 'ed017e0101', suc, failed);
  },
  configLRLatitudeLongitude(latitude: number, longitude: number, suc?: SucBlock, failed?: FailedBlock) {
    if (latitude < -9000000 || latitude > 9000000 || longitude < -18000000 || longitude > 18000000) { paramsError(failed); return; }
    const latitudeStr = (latitude & 0xFFFFFFFF).toString(16).padStart(8, '0');
    const longitudeStr = (longitude & 0xFFFFFFFF).toString(16).padStart(8, '0');
    configData(TaskOperationID.mk_mt_taskConfigLRLatitudeLongitudeOperation, `ed017f08${latitudeStr}${longitudeStr}`, suc, failed);
  },
  configLRNotifyOnEphemerisStartStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigLRNotifyOnEphemerisStartStatusOperation, isOn, 'ed01800101', 'ed01800100', suc, failed);
  },
  configLRNotifyOnEphemerisEndStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigLRNotifyOnEphemerisEndStatusOperation, isOn, 'ed01810101', 'ed01810100', suc, failed);
  },

  // ==================== BXP Filter ====================
  configFilterByBXPDeviceInfoStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigFilterByBXPDeviceInfoStatusOperation, isOn, 'ed01820101', 'ed01820100', suc, failed);
  },
  configFilterByBXPButtonStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigFilterByBXPButtonStatusOperation, isOn, 'ed01830101', 'ed01830100', suc, failed);
  },
  configFilterByBXPButtonAlarmStatus(singlePress: boolean, doublePress: boolean, longPress: boolean, abnormalInactivity: boolean, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = `ed018404${singlePress ? '01' : '00'}${doublePress ? '01' : '00'}${longPress ? '01' : '00'}${abnormalInactivity ? '01' : '00'}`;
    configData(TaskOperationID.mk_mt_taskConfigFilterByBXPButtonAlarmStatusOperation, cmd, suc, failed);
  },
  configBluetoothFixMechanism(priority: BluetoothFixMechanism, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_mt_taskConfigBluetoothFixMechanismOperation, `ed018501${fetchBluetoothFixMechanismString(priority)}`, suc, failed);
  },

  // ==================== LoRaWAN ====================
  configRegion(region: LoRaWanRegion, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_mt_taskConfigRegionOperation, `ed019101${lorawanRegionString(region)}`, suc, failed);
  },
  configModem(modem: LoRaWanModem, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_mt_taskConfigModemOperation, modem === LoRaWanModem.ABP ? 'ed01920101' : 'ed01920102', suc, failed);
  },
  configDEVEUI(devEUI: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildHexFieldCommand('ed019308', devEUI, 16);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigDEVEUIOperation, cmd, suc, failed);
  },
  configAPPEUI(appEUI: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildHexFieldCommand('ed019408', appEUI, 16);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigAPPEUIOperation, cmd, suc, failed);
  },
  configAPPKEY(appKey: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildHexFieldCommand('ed019510', appKey, 32);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigAPPKEYOperation, cmd, suc, failed);
  },
  configDEVADDR(devAddr: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildHexFieldCommand('ed019604', devAddr, 8);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigDEVADDROperation, cmd, suc, failed);
  },
  configAPPSKEY(appSkey: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildHexFieldCommand('ed019710', appSkey, 32);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigAPPSKEYOperation, cmd, suc, failed);
  },
  configNWKSKEY(nwkSkey: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildHexFieldCommand('ed019810', nwkSkey, 32);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigNWKSKEYOperation, cmd, suc, failed);
  },
  configMessageType(messageType: MessageType, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_mt_taskConfigMessageTypeOperation, messageType === MessageType.Unconfirm ? 'ed01990100' : 'ed01990101', suc, failed);
  },
  configCHL(chlValue: number, chhValue: number, suc?: SucBlock, failed?: FailedBlock) {
    if (chlValue < 0 || chlValue > 95 || chhValue < chlValue || chhValue > 95) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigCHValueOperation, `ed019a02${fetchHexValue(chlValue, 1)}${fetchHexValue(chhValue, 1)}`, suc, failed);
  },
  configDR(drValue: number, suc?: SucBlock, failed?: FailedBlock) {
    if (drValue < 0 || drValue > 5) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigDRValueOperation, `ed019b01${fetchHexValue(drValue, 1)}`, suc, failed);
  },
  configUplinkStrategy(isOn: boolean, transmissions: number, drl: number, drh: number, suc?: SucBlock, failed?: FailedBlock) {
    if (!isOn && (drl < 0 || drl > 6 || drh < drl || drh > 6 || transmissions < 1 || transmissions > 2)) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigUplinkStrategyOperation, `ed019c04${isOn ? '01' : '00'}${fetchHexValue(transmissions, 1)}${fetchHexValue(drl, 1)}${fetchHexValue(drh, 1)}`, suc, failed);
  },
  configDutyCycleStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigDutyCycleStatusOperation, isOn, 'ed019d0101', 'ed019d0100', suc, failed);
  },
  configTimeSyncInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 0 || interval > 255) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigTimeSyncIntervalOperation, `ed019e01${fetchHexValue(interval, 1)}`, suc, failed);
  },
  configLorawanNetworkCheckInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 0 || interval > 255) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigNetworkCheckIntervalOperation, `ed019f01${fetchHexValue(interval, 1)}`, suc, failed);
  },
  configLorawanADRACKLimit(value: number, suc?: SucBlock, failed?: FailedBlock) {
    if (value < 1 || value > 255) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigLorawanADRACKLimitOperation, `ed01a001${fetchHexValue(value, 1)}`, suc, failed);
  },
  configLorawanADRACKDelay(value: number, suc?: SucBlock, failed?: FailedBlock) {
    if (value < 1 || value > 255) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigLorawanADRACKDelayOperation, `ed01a101${fetchHexValue(value, 1)}`, suc, failed);
  },
  configLorawanMaxRetransmissionTimes(times: number, suc?: SucBlock, failed?: FailedBlock) {
    if (times < 1 || times > 4) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigMaxRetransmissionTimesOperation, `ed01a201${fetchHexValue(times, 1)}`, suc, failed);
  },

  // ==================== Auxiliary Functions ====================
  configDownlinkPositioningStrategy(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_mt_taskConfigDownlinkPositioningStrategyyOperation, `ed01b001${fetchPositioningStrategyCommand(strategy)}`, suc, failed);
  },
  configThreeAxisWakeupConditions(threshold: number, duration: number, suc?: SucBlock, failed?: FailedBlock) {
    if (threshold < 1 || threshold > 20 || duration < 1 || duration > 10) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigThreeAxisWakeupConditionsOperation, `ed01b102${fetchHexValue(threshold, 1)}${fetchHexValue(duration, 1)}`, suc, failed);
  },
  configThreeAxisMotionParameters(threshold: number, duration: number, suc?: SucBlock, failed?: FailedBlock) {
    if (threshold < 10 || threshold > 250 || duration < 1 || duration > 50) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigThreeAxisMotionParametersOperation, `ed01b202${fetchHexValue(threshold, 1)}${fetchHexValue(duration, 1)}`, suc, failed);
  },
  configShockDetectionStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigShockDetectionStatusOperation, isOn, 'ed01b30101', 'ed01b30100', suc, failed);
  },
  configShockThresholds(threshold: number, suc?: SucBlock, failed?: FailedBlock) {
    if (threshold < 10 || threshold > 255) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigShockThresholdsOperation, `ed01b401${fetchHexValue(threshold, 1)}`, suc, failed);
  },
  configShockDetectionReportInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 3 || interval > 255) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigShockDetectionReportIntervalOperation, `ed01b501${fetchHexValue(interval, 1)}`, suc, failed);
  },
  configShockTimeout(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 1 || interval > 20) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigShockTimeoutOperation, `ed01b601${fetchHexValue(interval, 1)}`, suc, failed);
  },
  configManDownDetectionStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigManDownDetectionStatusOperation, isOn, 'ed01b70101', 'ed01b70100', suc, failed);
  },
  configIdleDetectionTimeout(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 1 || interval > 8760) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigIdleDetectionTimeoutOperation, `ed01b802${fetchHexValue(interval, 2)}`, suc, failed);
  },
  configIdleStutasReset(suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_mt_taskConfigIdleStutasResetOperation, 'ed01b900', suc, failed);
  },
  configActiveStateCountStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_mt_taskConfigActiveStateCountStatusOperation, isOn, 'ed01ba0101', 'ed01ba0100', suc, failed);
  },
  configActiveStateTimeout(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 1 || interval > 86400) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskConfigActiveStateTimeoutOperation, `ed01bb04${fetchHexValue(interval, 4)}`, suc, failed);
  },

  // ==================== Storage ====================
  readNumberOfDaysStoredData(days: number, suc?: SucBlock, failed?: FailedBlock) {
    if (days < 1 || days > 65535) { paramsError(failed); return; }
    configData(TaskOperationID.mk_mt_taskReadNumberOfDaysStoredDataOperation, `ed01c002${fetchHexValue(days, 2)}`, suc, failed);
  },
  clearAllDatas(suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_mt_taskClearAllDatasOperation, 'ed01c100', suc, failed);
  },
  pauseSendLocalData(pause: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_mt_taskPauseSendLocalDataOperation, pause ? 'ed01c20100' : 'ed01c20101', suc, failed);
  },
};

export default MKMTInterfaceConfig;
export {passwordToHex} from './MKMTConfigSupport';