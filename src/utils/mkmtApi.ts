import MKMTInterface from '../sdk/MKMTInterface';
import MKMTInterfaceConfig from '../sdk/MKMTInterfaceConfig';
import MKMTCentralManager from '../sdk/MKMTCentralManager';
import {parseFilterAdvNameList} from '../sdk/MKMTSDKDataAdopter';
import {
  BluetoothFixMechanism, 
  LoRaWanModem, 
  MessageType, 
  PositioningStrategy,
  TimingTimePoint
} from '../sdk/MKMTSDKDefines';
import {
  SAVE_VALIDATION_MSG_BLE_FIX,
  validateBleFix,
  BleFixState
} from './bleFixModel';
import {
  type LCGpsFixState,
  type LRGpsFixState,
  SAVE_VALIDATION_MSG_LC_GPS,
  SAVE_VALIDATION_MSG_LR_GPS,
  validateLCGpsFix,
  validateLRGpsFix,
} from './gpsFixModel';
import {
  type FilterByListState,
  SAVE_VALIDATION_MSG_FILTER,
  formatHexList,
  validateAdvNameList,
  validateMacList,
} from './filterByListModel';
import {
  type ConnectionSettingsState,
  DEFAULT_CONNECTION_SETTINGS,
  SAVE_VALIDATION_MSG,
  deviceModemToUiModel,
  showCHSection,
  showDutySection,
  showJoinSection,
  uiModemToDeviceModem,
  uiMessageTypeToDevice,
  validateConnectionSettings,
  exchangeRegionFromDevice,
  configRegionValue
} from './connectionSettingsModel';

type ReadFn = (
  suc?: (data: {result: Record<string, unknown>}) => void,
  failed?: (e: Error) => void,
) => void;

type ConfigFn = (suc?: () => void, failed?: (e: Error) => void) => void;

/** 全局串行 BLE 队列，避免多 Tab / 并发导致应答错位、超时 */
let bleReadChain: Promise<unknown> = Promise.resolve();

function enqueueBleRead<T>(fn: () => Promise<T>): Promise<T> {
  const run = () => bleReadChain.then(fn, fn);
  const result = run();
  bleReadChain = result.catch(() => undefined);
  return result;
}

export function readPromise(fn: ReadFn): Promise<Record<string, unknown>> {
  return enqueueBleRead(
    () =>
      new Promise((resolve, reject) => {
        fn(
          data => {
            const payload = data as {result?: Record<string, unknown>} | undefined;
            if (payload?.result != null) {
              resolve(payload.result);
              return;
            }
            reject(new Error('Request data error'));
          },
          err => reject(err),
        );
      }),
  );
}

export function configPromise(fn: ConfigFn): Promise<void> {
  return enqueueBleRead(
    () =>
      new Promise((resolve, reject) => {
        fn(
          () => resolve(),
          err => reject(err),
        );
      }),
  );
}

/** 等待全局 BLE Promise 队列空闲（例如 LoRa App 页 0540 读完后，再进 Message Type） */
export async function waitForBleIdle(): Promise<void> {
  await bleReadChain;
}

export async function waitForBleReady(timeoutMs = 5000): Promise<boolean> {
  const central = MKMTCentralManager.shared();
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (central.isReadyToCommunicate()) {
      return true;
    }
    await new Promise<void>(r => setTimeout(r, 80));
  }
  return central.isReadyToCommunicate();
}

export const mkmuRead = {
  lorawanModem: () => readPromise(MKMTInterface.read_lorawan_modem as ReadFn),
  lorawanRegion: () => readPromise(MKMTInterface.read_lorawan_region as ReadFn),
  lorawanMessageType: () =>readPromise(MKMTInterface.read_lorawan_message_type as ReadFn),
  lorawanNetworkStatus: () =>
    readPromise(MKMTInterface.read_lorawan_network_status as ReadFn),
  offlineFixStatus: () =>
    readPromise(MKMTInterface.read_offline_fix_status as ReadFn),
  heartbeatInterval: () =>
    readPromise(MKMTInterface.read_heartbeat_interval as ReadFn),
  shutdownPayloadStatus: () =>
    readPromise(MKMTInterface.read_shutdown_payload_status as ReadFn),
  timeZone: () => readPromise(MKMTInterface.read_time_zone as ReadFn),
  lowPowerPayloadStatus: () =>
    readPromise(MKMTInterface.read_low_power_payload_status as ReadFn),
  lowPowerPrompt: () =>
    readPromise(MKMTInterface.read_low_power_prompt as ReadFn),
  lorawanDevTimeSyncInterval: () =>
    readPromise(MKMTInterface.read_lorawan_time_sync_interval as ReadFn),
  lorawanNetworkCheckInterval: () =>
    readPromise(MKMTInterface.read_lorawan_network_check_interval as ReadFn),
  lorawanDEVEUI: () => readPromise(MKMTInterface.read_lorawan_deveui as ReadFn),
  lorawanAPPEUI: () => readPromise(MKMTInterface.read_lorawan_appeui as ReadFn),
  lorawanAPPKEY: () => readPromise(MKMTInterface.read_lorawan_appkey as ReadFn),
  lorawanDEVADDR: () =>
    readPromise(MKMTInterface.read_lorawan_devaddr as ReadFn),
  lorawanAPPSKEY: () =>
    readPromise(MKMTInterface.read_lorawan_appskey as ReadFn),
  lorawanNWKSKEY: () =>
    readPromise(MKMTInterface.read_lorawan_nwkskey as ReadFn),
  lorawanCH: () => readPromise(MKMTInterface.read_lorawan_ch as ReadFn),
  lorawanDR: () => readPromise(MKMTInterface.read_lorawan_dr as ReadFn),
  lorawanUplinkStrategy: () =>
    readPromise(MKMTInterface.read_lorawan_uplink_strategy as ReadFn),
  lorawanDutyCycleStatus: () =>
    readPromise(MKMTInterface.read_lorawan_duty_cycle_status as ReadFn),
  lorawanADRACKLimit: () =>
    readPromise(MKMTInterface.read_lorawan_adrack_limit as ReadFn),
  lorawanADRACKDelay: () =>
    readPromise(MKMTInterface.read_lorawan_adrack_delay as ReadFn),
  filterByMacPreciseMatch: () =>
    readPromise(MKMTInterface.read_filter_by_mac_precise_match as ReadFn),
  filterByMacReverseFilter: () =>
    readPromise(MKMTInterface.read_filter_by_mac_reverse_filter as ReadFn),
  filterMACAddressList: () =>
    readPromise(MKMTInterface.read_filter_mac_address_list as ReadFn),
  filterByAdvNamePreciseMatch: () =>
    readPromise(MKMTInterface.read_filter_by_adv_name_precise_match as ReadFn),
  filterByAdvNameReverseFilter: () =>
    readPromise(MKMTInterface.read_filter_by_adv_name_reverse_filter as ReadFn),
  // ==================== WIFI Fix ====================
  wifiPositioningTimeout: () =>
    readPromise(MKMTInterface.read_wifi_positioning_timeout as ReadFn),
  wifiNumberOfBSSID: () =>
    readPromise(MKMTInterface.read_wifi_number_of_bssid as ReadFn),
  wifiDataType: () =>
    readPromise(MKMTInterface.read_wifi_data_type as ReadFn),
  // Ble Fix
  blePositioningTimeout: () =>
    readPromise(MKMTInterface.read_ble_positioning_timeout as ReadFn),
  blePositioningNumberOfMac: () =>
    readPromise(MKMTInterface.read_ble_positioning_number_of_mac as ReadFn),
  bluetoothFixMechanism: () =>
    readPromise(MKMTInterface.read_bluetooth_fix_mechanism as ReadFn),
  rssiFilterValue: () =>
    readPromise(MKMTInterface.read_rssi_filter_value as ReadFn),
  scanningPHYType: () =>
    readPromise(MKMTInterface.read_scanning_phy_type as ReadFn),
  filterRelationship: () =>
    readPromise(MKMTInterface.read_filter_relationship as ReadFn),
  lcPositioningTimeout: () =>
    readPromise(MKMTInterface.read_lc_positioning_timeout as ReadFn),
  lcPDOP: () =>
    readPromise(MKMTInterface.read_lcpdop as ReadFn),
  lcGpsExtrmeModeStatus: () =>
    readPromise(MKMTInterface.read_lc_gps_extrme_mode_status as ReadFn),
  lrPositioningTimeout: () =>
    readPromise(MKMTInterface.read_lr_positioning_timeout as ReadFn),
  lrStatelliteThreshold: () =>
    readPromise(MKMTInterface.read_lr_statellite_threshold as ReadFn),
  lrGPSDataType: () =>
    readPromise(MKMTInterface.read_lrgps_data_type as ReadFn),
  lrPositioningSystem: () =>
    readPromise(MKMTInterface.read_lr_positioning_system as ReadFn),
  lrAutonomousAiding: () =>
    readPromise(MKMTInterface.read_lr_autonomous_aiding as ReadFn),
  lrLatitudeLongitude: () =>
    readPromise(MKMTInterface.read_lr_latitude_longitude as ReadFn),
  lrNotifyOnEphemerisStartStatus: () =>
    readPromise(MKMTInterface.read_lr_notify_on_ephemeris_start_status as ReadFn),
  lrNotifyOnEphemerisEndStatus: () =>
    readPromise(MKMTInterface.read_lr_notify_on_ephemeris_end_status as ReadFn),
  axisSwitchStatus: () =>
    readPromise(MKMTInterface.read_axis_switch_status as ReadFn),
  timingModePositioningStrategy: () =>
    readPromise(MKMTInterface.read_timing_mode_positioning_strategy as ReadFn),
  timingModeReportingTimePoint: () =>
    readPromise(MKMTInterface.read_timing_mode_reporting_time_point as ReadFn),
  // ==================== mkmuRead 中添加 Motion Mode ====================
  motionModeEvents: () =>
    readPromise(MKMTInterface.read_motion_mode_events as ReadFn),
  motionModeNumberOfFixOnStart: () =>
    readPromise(MKMTInterface.read_motion_mode_number_of_fix_on_start as ReadFn),
  motionModePosStrategyOnStart: () =>
    readPromise(MKMTInterface.read_motion_mode_pos_strategy_on_start as ReadFn),
  motionModeReportIntervalInTrip: () =>
    readPromise(MKMTInterface.read_motion_mode_report_interval_in_trip as ReadFn),
  motionModePosStrategyInTrip: () =>
    readPromise(MKMTInterface.read_motion_mode_pos_strategy_in_trip as ReadFn),
  motionModeTripEndTimeout: () =>
    readPromise(MKMTInterface.read_motion_mode_trip_end_timeout as ReadFn),
  motionModeNumberOfFixOnEnd: () =>
    readPromise(MKMTInterface.read_motion_mode_number_of_fix_on_end as ReadFn),
  motionModeReportIntervalOnEnd: () =>
    readPromise(MKMTInterface.read_motion_mode_report_interval_on_end as ReadFn),
  motionModePosStrategyOnEnd: () =>
    readPromise(MKMTInterface.read_motion_mode_pos_strategy_on_end as ReadFn),
  // ==================== mkmuRead 中添加 Active State ====================
  activeStateCountStatus: () =>
    readPromise(MKMTInterface.read_active_state_count_status as ReadFn),
  activeStateTimeout: () =>
    readPromise(MKMTInterface.read_active_state_timeout as ReadFn),
};

export const mkmuConfig = {
  offlineFix: (isOn: boolean) =>
    configPromise((s, f) => MKMTInterfaceConfig.configOfflineFix(isOn, s, f)),
  heartbeatInterval: (interval: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configHeartbeatInterval(interval, s, f),
    ),
  timeZone: (timeZone: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configTimeZone(timeZone, s, f),
    ),
  lowPowerPayloadStatus: (isOn: boolean) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configLowPowerPayloadStatus(isOn, s, f),
    ),
  factoryReset: () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.factoryReset(s, f),
    ),
  lorawanDevTimeSyncInterval: (interval: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configTimeSyncInterval(interval, s, f),
    ),
  lorawanNetworkCheckInterval: (interval: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configLorawanNetworkCheckInterval(interval, s, f),
    ),
  modem: (modem: LoRaWanModem) => 
    configPromise((s, f) => MKMTInterfaceConfig.configModem(modem, s, f)),
  region: (uiIndex: number) =>
    configPromise((s, f) =>MKMTInterfaceConfig.configRegion(uiIndex,s,f,),
    ),
  lorawanMessageType: (message: MessageType) => configPromise((s, f) =>
      MKMTInterfaceConfig.configMessageType(message,s,f,),),
  filterByMacPreciseMatch: (isOn: boolean) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configFilterByMacPreciseMatch(isOn, s, f),
    ),
  filterByMacReverseFilter: (isOn: boolean) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configFilterByMacReverseFilter(isOn, s, f),
    ),
  filterMACAddressList: (macList: string[]) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configFilterMACAddressList(macList, s, f),
    ),
  filterByAdvNamePreciseMatch: (isOn: boolean) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configFilterByAdvNamePreciseMatch(isOn, s, f),
    ),
  filterByAdvNameReverseFilter: (isOn: boolean) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configFilterByAdvNameReverseFilter(isOn, s, f),
    ),
  filterAdvNameList: (nameList: string[]) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configFilterAdvNameList(nameList, s, f),
    ),
  devEUI: (v: string) =>
    configPromise((s, f) => MKMTInterfaceConfig.configDEVEUI(v, s, f)),
  appEUI: (v: string) =>
    configPromise((s, f) => MKMTInterfaceConfig.configAPPEUI(v, s, f)),
  appKey: (v: string) =>
    configPromise((s, f) => MKMTInterfaceConfig.configAPPKEY(v, s, f)),
  devAddr: (v: string) =>
    configPromise((s, f) => MKMTInterfaceConfig.configDEVADDR(v, s, f)),
  appSkey: (v: string) =>
    configPromise((s, f) => MKMTInterfaceConfig.configAPPSKEY(v, s, f)),
  nwkSkey: (v: string) =>
    configPromise((s, f) => MKMTInterfaceConfig.configNWKSKEY(v, s, f)),
  ch: (chl: number, chh: number) =>
    configPromise((s, f) => MKMTInterfaceConfig.configCHL(chl, chh, s, f)),
  dr: (dr: number) =>
    configPromise((s, f) => MKMTInterfaceConfig.configDR(dr, s, f)),
  uplinkStrategy: (isOn: boolean,transmissions: number,drl: number,drh: number,) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configUplinkStrategy(isOn,transmissions,drl,drh,s,f,),
    ),
  dutyCycle: (isOn: boolean) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configDutyCycleStatus(isOn, s, f),
    ),
  adrAckLimit: (v: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configLorawanADRACKLimit(v, s, f),
    ),
  adrAckDelay: (v: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configLorawanADRACKDelay(v, s, f),
    ),
  restartDevice: () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.restartDevice(s, f),
    ),
  // ==================== WIFI Fix ====================
  wifiPositioningTimeout: (timeout: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configWifiPositioningTimeout(timeout, s, f),
    ),
  wifiNumberOfBSSID: (number: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configWifiNumberOfBSSID(number, s, f),
    ),
  wifiDataType: (dataType: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configWifiDataType(dataType, s, f),
    ),

  // Ble Fix
  blePositioningTimeout: (timeout: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configBlePositioningTimeout(timeout, s, f),
    ),
  blePositioningNumberOfMac: (number: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configBlePositioningNumberOfMac(number, s, f),
    ),
  bluetoothFixMechanism: (priority: BluetoothFixMechanism) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configBluetoothFixMechanism(priority, s, f),
    ),
  rssiFilterValue: (rssi: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configRssiFilterValue(rssi, s, f),
    ),
  scanningPHYType: (phy: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configScanningPHYType(phy, s, f),
    ),
  filterRelationship: (relationship: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configFilterRelationship(relationship, s, f),
    ),
  lcPositioningTimeout: (timeout: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configLCPositioningTimeout(timeout, s, f),
    ),
  lcPDOP: (pdop: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configLCPDOP(pdop, s, f),
    ),
  lcGpsExtrmeModeStatus: (isOn: boolean) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configLCGpsExtrmeModeStatus(isOn, s, f),
    ),
  lrPositioningTimeout: (timeout: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configLRPositioningTimeout(timeout, s, f),
    ),
  lrStatelliteThreshold: (threshold: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configLRStatelliteThreshold(threshold, s, f),
    ),
  lrGPSDataType: (dataType: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configLRGPSDataType(dataType, s, f),
    ),
  lrPositioningSystem: (system: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configLRPositioningSystem(system, s, f),
    ),
  lrAutonomousAiding: (aiding: boolean) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configLRAutonomousAiding(aiding, s, f),
    ),
  lrLatitudeLongitude: (latitude: number, longitude: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configLRLatitudeLongitude(latitude, longitude, s, f),
    ),
  lrNotifyOnEphemerisStartStatus: (isOn: boolean) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configLRNotifyOnEphemerisStartStatus(isOn, s, f),
    ),
  lrNotifyOnEphemerisEndStatus: (isOn: boolean) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configLRNotifyOnEphemerisEndStatus(isOn, s, f),
    ),
  axisSwitchStatus: (isOn: boolean) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configAxisSwitchStatus(isOn, s, f),
    ),
  timingModePositioningStrategy: (strategy: PositioningStrategy) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configTimingModePositioningStrategy(strategy, s, f),
    ),
  timingModeReportingTimePoint: (pointList: TimingTimePoint[]) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configTimingModeReportingTimePoint(pointList, s, f),
    ),
  // ==================== mkmuConfig 中添加 Motion Mode ====================
  motionModeEvents: (
    notifyEventOnStart: boolean,
    fixOnStart: boolean,
    notifyEventInTrip: boolean,
    fixInTrip: boolean,
    notifyEventOnEnd: boolean,
    fixOnEnd: boolean,
  ) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configMotionModeEvents(
        {
          notifyEventOnStart,
          fixOnStart,
          notifyEventInTrip,
          fixInTrip,
          notifyEventOnEnd,
          fixOnEnd,
        },
        s,
        f,
      ),
    ),
  motionModeNumberOfFixOnStart: (number: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configMotionModeNumberOfFixOnStart(number, s, f),
    ),
  motionModePosStrategyOnStart: (strategy: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configMotionModePosStrategyOnStart(strategy, s, f),
    ),
  motionModeReportIntervalInTrip: (interval: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configMotionModeReportIntervalInTrip(interval, s, f),
    ),
  motionModePosStrategyInTrip: (strategy: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configMotionModePosStrategyInTrip(strategy, s, f),
    ),
  motionModeTripEndTimeout: (timeout: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configMotionModeTripEndTimeout(timeout, s, f),
    ),
  motionModeNumberOfFixOnEnd: (number: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configMotionModeNumberOfFixOnEnd(number, s, f),
    ),
  motionModeReportIntervalOnEnd: (interval: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configMotionModeReportIntervalOnEnd(interval, s, f),
    ),
  motionModePosStrategyOnEnd: (strategy: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configMotionModePosStrategyOnEnd(strategy, s, f),
    ),
  // ==================== mkmuConfig 中添加 Active State ====================
  activeStateCountStatus: (isOn: boolean) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configActiveStateCountStatus(isOn, s, f),
    ),
  activeStateTimeout: (interval: number) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configActiveStateTimeout(interval, s, f),
    ),
  shutdownPayloadStatus: (isOn: boolean) =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configShutdownPayloadStatus(isOn, s, f),
    ),
  powerOff: () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.powerOff(s, f),
    ),
};

function strField(res: Record<string, unknown>, key: string): string {
  const v = res[key];
  return v != null ? String(v) : '';
}

function numField(res: Record<string, unknown>, key: string): number {
  return Number(res[key] ?? 0);
}

function boolField(res: Record<string, unknown>, key: string): boolean {
  const v = res[key];
  if (typeof v === 'boolean') {
    return v;
  }
  return Number(v) === 1;
}

async function readStep(
  msg: string,
  read: () => Promise<Record<string, unknown>>,
): Promise<Record<string, unknown>> {
  try {
    return await read();
  } catch (e) {
    const detail = apiErrorMessage(e);
    throw new Error(detail === 'Operation failed' ? msg : `${msg}: ${detail}`);
  }
}

/** 对齐 MKMTLoRaSettingModel readDataWithSucBlock */
export async function readConnectionSettings(): Promise<ConnectionSettingsState> {
  await waitForBleIdle();
  const base: ConnectionSettingsState = {...DEFAULT_CONNECTION_SETTINGS};

  const modemRes = await readStep('Read Modem Error', mkmuRead.lorawanModem);
  base.modem = deviceModemToUiModel(numField(modemRes, 'modem') || 1);

  const regionRes = await readStep('Read Region Error', mkmuRead.lorawanRegion);
  const deviceRegionKey = numField(regionRes, 'region');
  base.region = exchangeRegionFromDevice(deviceRegionKey);

  const messageTypeRes = await readStep('Read Message Type Error', mkmuRead.lorawanMessageType);
  base.messageType = uiMessageTypeToDevice(numField(messageTypeRes, 'messageType'));

  base.devEUI = strField(
    await readStep('Read DevEUI Error', mkmuRead.lorawanDEVEUI),
    'devEUI',
  );
  base.appEUI = strField(
    await readStep('Read AppEUI Error', mkmuRead.lorawanAPPEUI),
    'appEUI',
  );
  base.appKey = strField(
    await readStep('Read AppKey Error', mkmuRead.lorawanAPPKEY),
    'appKey',
  );
  base.devAddr = strField(
    await readStep('Read DevAddr Error', mkmuRead.lorawanDEVADDR),
    'devAddr',
  );
  base.appSKey = strField(
    await readStep('Read AppSKEY Error', mkmuRead.lorawanAPPSKEY),
    'appSkey',
  );
  base.nwkSKey = strField(
    await readStep('Read NWKSKEY Error', mkmuRead.lorawanNWKSKEY),
    'nwkSkey',
  );

  if (!base.needAdvanceSetting) {
    return base;
  }

  if (showCHSection(base.region)) {
    const ch = await readStep('Read CH Error', mkmuRead.lorawanCH);
    base.CHL = numField(ch, 'CHL');
    base.CHH = numField(ch, 'CHH');
  }
  if (showDutySection(base.region)) {
    const duty = await readStep(
      'Read Duty Cycle Error',
      mkmuRead.lorawanDutyCycleStatus,
    );
    base.dutyIsOn = boolField(duty, 'isOn');
  }
  if (showJoinSection(base.region)) {
    const dr = await readStep('Read Dr For Join Error', mkmuRead.lorawanDR);
    base.join = numField(dr, 'DR');
  }
  const uplink = await readStep(
    'Read Uplink  Strategy Error',
    mkmuRead.lorawanUplinkStrategy,
  );
  base.adrIsOn = boolField(uplink, 'isOn');
  base.DRL = numField(uplink, 'DRL');
  base.DRH = numField(uplink, 'DRH');

  const limit = await readStep(
    'Read ADR ACK LIMIT Error',
    mkmuRead.lorawanADRACKLimit,
  );
  base.ackLimit = strField(limit, 'value') || '1';
  const delay = await readStep(
    'Read ADR ACK DELAY Error',
    mkmuRead.lorawanADRACKDelay,
  );
  base.ackDelay = strField(delay, 'value') || '1';

  return base;
}

/** 对齐 MKMTLoRaSettingModel configDataWithSucBlock */
export async function configConnectionSettings(
  state: ConnectionSettingsState,
): Promise<void> {
  if (!validateConnectionSettings(state)) {
    throw new Error(SAVE_VALIDATION_MSG);
  }

  const bleStepDelay = () =>
    new Promise<void>(r => setTimeout(r, 120));

  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await bleStepDelay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg
          ? msg
          : `${msg}: ${detail}`,
      );
    }
  };

  await run('Config Modem Error', () =>
    mkmuConfig.modem(uiModemToDeviceModem(state.modem)),
  );
  await run('Config Region Error', () => mkmuConfig.region(configRegionValue(state.region)));
  await run('Config DevEUI Error', () => mkmuConfig.devEUI(state.devEUI));
  await run('Config AppEUI Error', () => mkmuConfig.appEUI(state.appEUI));

  if (state.modem === 1) {
    await run('Config DevAddr Error', () => mkmuConfig.devAddr(state.devAddr));
    await run('Config AppSKEY Error', () => mkmuConfig.appSkey(state.appSKey));
    await run('Config NWKSKEY Error', () => mkmuConfig.nwkSkey(state.nwkSKey));
  } else {
    await run('Config AppKey Error', () => mkmuConfig.appKey(state.appKey));
  }

  if (!state.needAdvanceSetting) {
    await run('Connect network error', () => mkmuConfig.restartDevice());
    return;
  }

  if (showCHSection(state.region)) {
    await run('Config CH Error', () =>
      mkmuConfig.ch(state.CHL, state.CHH),
    );
  }
  if (showDutySection(state.region)) {
    await run('Config Duty Cycle Error', () =>
      mkmuConfig.dutyCycle(state.dutyIsOn),
    );
  }
  if (showJoinSection(state.region)) {
    await run('Config DR For Join Error', () => mkmuConfig.dr(state.join));
  }
  await run('Config Uplink  Strategy Error', () =>
    mkmuConfig.uplinkStrategy(state.adrIsOn, 1, state.DRL, state.DRH),
  );
  await run('Config ADR ACK LIMIT Error', () =>
    mkmuConfig.adrAckLimit(Number(state.ackLimit)),
  );
  await run('Config ADR ACK DELAY Error', () =>
    mkmuConfig.adrAckDelay(Number(state.ackDelay)),
  );
  await run('Connect network error', () => mkmuConfig.restartDevice());
}

function readAdvNameListPromise(): Promise<string[]> {
  return enqueueBleRead(
    () =>
      new Promise((resolve, reject) => {
        MKMTInterface.read_filter_adv_name_list(
          data => {
            const payload = data as {result?: unknown};
            const r = payload?.result;
            if (Array.isArray(r)) {
              resolve(parseFilterAdvNameList(r as Uint8Array[]));
              return;
            }
            if (
              r &&
              typeof r === 'object' &&
              Array.isArray((r as {nameList?: string[]}).nameList)
            ) {
              resolve((r as {nameList: string[]}).nameList);
              return;
            }
            reject(new Error('Request data error'));
          },
          err => reject(err),
        );
      }),
  );
}

/** 对齐 MKCTFilterByMacModel */
export async function readFilterByMacSettings(): Promise<FilterByListState> {
  await waitForBleIdle();
  const matchRes = await readStep(
    'Read Filter Precise Match Error',
    mkmuRead.filterByMacPreciseMatch,
  );
  const filterRes = await readStep(
    'Read Reverse Filter Error',
    mkmuRead.filterByMacReverseFilter,
  );
  const listRes = await readStep('Read Mac List Error', mkmuRead.filterMACAddressList);
  return {
    match: boolField(matchRes, 'isOn'),
    filter: boolField(filterRes, 'isOn'),
    items: formatHexList(listRes.macList),
  };
}

export async function configFilterByMacSettings(
  state: FilterByListState,
): Promise<void> {
  const macList = state.items.map(s => s.trim()).filter(Boolean);
  if (!validateMacList(macList)) {
    throw new Error(SAVE_VALIDATION_MSG_FILTER);
  }
  const delay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await delay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  };
  await run('Config Filter Precise Match Error', () =>
    mkmuConfig.filterByMacPreciseMatch(state.match),
  );
  await run('Config Reverse Filter Error', () =>
    mkmuConfig.filterByMacReverseFilter(state.filter),
  );
  await run('Config Mac List Error', () =>
    mkmuConfig.filterMACAddressList(macList),
  );
}

/** 对齐 MKCTFilterByAdvNameModel */
export async function readFilterByAdvNameSettings(): Promise<FilterByListState> {
  await waitForBleIdle();
  const matchRes = await readStep(
    'Read Filter Precise Match Error',
    mkmuRead.filterByAdvNamePreciseMatch,
  );
  const filterRes = await readStep(
    'Read Reverse Filter Error',
    mkmuRead.filterByAdvNameReverseFilter,
  );
  let nameList: string[] = [];
  try {
    nameList = await readAdvNameListPromise();
  } catch (e) {
    const detail = apiErrorMessage(e);
    throw new Error(
      detail === 'Operation failed'
        ? 'Read Adv Name List Error'
        : `Read Adv Name List Error: ${detail}`,
    );
  }
  return {
    match: boolField(matchRes, 'isOn'),
    filter: boolField(filterRes, 'isOn'),
    items: nameList,
  };
}

export async function configFilterByAdvNameSettings(
  state: FilterByListState,
): Promise<void> {
  const nameList = state.items.map(s => s.trim()).filter(Boolean);
  if (!validateAdvNameList(nameList)) {
    throw new Error(SAVE_VALIDATION_MSG_FILTER);
  }
  const delay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await delay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  };
  await run('Config Filter Precise Match Error', () =>
    mkmuConfig.filterByAdvNamePreciseMatch(state.match),
  );
  await run('Config Reverse Filter Error', () =>
    mkmuConfig.filterByAdvNameReverseFilter(state.filter),
  );
  await run('Config Adv Name List Error', () =>
    mkmuConfig.filterAdvNameList(nameList),
  );
}

export type {ConnectionSettingsState};
export type {FilterByListState} from './filterByListModel';

export function apiErrorMessage(e: unknown): string {
  if (e instanceof Error) {
    return e.message || 'Operation failed';
  }
  return 'Operation failed';
}

// ==================== WIFI Fix State ====================

export type WifiFixSettingsState = {
  timeout: string;      // 1~4, unit: x 2.5s
  number: string;       // 1~5
  dataType: number;     // 0:DAS, 1:Customer
};

/** 对齐 MKMTWifiFixModel readWithSucBlock */
export async function readWifiFixSettings(): Promise<WifiFixSettingsState> {
  await waitForBleIdle();
  const timeoutRes = await readStep(
    'Read positioning timeout error',
    mkmuRead.wifiPositioningTimeout,
  );
  const numberRes = await readStep(
    'Read number of BSSID error',
    mkmuRead.wifiNumberOfBSSID,
  );
  const dataTypeRes = await readStep(
    'Read Data Type error',
    mkmuRead.wifiDataType,
  );
  return {
    timeout: strField(timeoutRes, 'interval') || '',
    number: strField(numberRes, 'number') || '',
    dataType: numField(dataTypeRes, 'dataType'),
  };
}

/** 对齐 MKMTWifiFixModel configWithSucBlock */
export async function configWifiFixSettings(state: WifiFixSettingsState): Promise<void> {
  // 验证参数
  const timeoutNum = parseInt(state.timeout, 10);
  const numberNum = parseInt(state.number, 10);
  if (Number.isNaN(timeoutNum) || timeoutNum < 1 || timeoutNum > 4) {
    throw new Error('Positioning Timeout must be between 1 and 4');
  }
  if (Number.isNaN(numberNum) || numberNum < 1 || numberNum > 5) {
    throw new Error('Number Of BSSID must be between 1 and 5');
  }
  if (state.dataType !== 0 && state.dataType !== 1) {
    throw new Error('WIFI Data Type must be 0 or 1');
  }

  const bleStepDelay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await bleStepDelay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  };

  await run('Config positioning timeout error', () =>
    mkmuConfig.wifiPositioningTimeout(timeoutNum),
  );
  await run('Config number of BSSID error', () =>
    mkmuConfig.wifiNumberOfBSSID(numberNum),
  );
  await run('Config Data Type error', () =>
    mkmuConfig.wifiDataType(state.dataType),
  );
}

// ==================== Ble Fix ====================

/** 对齐 MKMTBleFixDataModel readDataWithSucBlock */
export async function readBleFixSettings(): Promise<BleFixState> {
  await waitForBleIdle();
  const timeoutRes = await readStep(
    'Read Timeout Error',
    mkmuRead.blePositioningTimeout,
  );
  const numberRes = await readStep(
    'Read Number Error',
    mkmuRead.blePositioningNumberOfMac,
  );
  const priorityRes = await readStep(
    'Read Ble Priority Error',
    mkmuRead.bluetoothFixMechanism,
  );
  const rssiRes = await readStep(
    'Read Filter Rssi Error',
    mkmuRead.rssiFilterValue,
  );
  const phyRes = await readStep(
    'Read PHY Mode Error',
    mkmuRead.scanningPHYType,
  );
  const relRes = await readStep(
    'Read Filter Relationship Error',
    mkmuRead.filterRelationship,
  );
  return {
    timeout: strField(timeoutRes, 'timeout') || '',
    number: strField(numberRes, 'number') || '',
    priority: numField(priorityRes, 'priority'),
    rssi: numField(rssiRes, 'rssi'),
    phy: numField(phyRes, 'phyType'),
    relationship: numField(relRes, 'relationship'),
  };
}

/** 对齐 MKMTBleFixDataModel configDataWithSucBlock */
export async function configBleFixSettings(state: BleFixState): Promise<void> {
  if (!validateBleFix(state)) {
    throw new Error(SAVE_VALIDATION_MSG_BLE_FIX);
  }
  const bleStepDelay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await bleStepDelay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  };
  await run('Config Timeout Error', () =>
    mkmuConfig.blePositioningTimeout(parseInt(state.timeout, 10)),
  );
  await run('Config Number Error', () =>
    mkmuConfig.blePositioningNumberOfMac(parseInt(state.number, 10)),
  );
  await run('Config Ble Priority Error', () =>
    mkmuConfig.bluetoothFixMechanism(state.priority as BluetoothFixMechanism),
  );
  await run('Config Filter Rssi Error', () =>
    mkmuConfig.rssiFilterValue(state.rssi),
  );
  await run('Config PHY Mode Error', () =>
    mkmuConfig.scanningPHYType(state.phy),
  );
  await run('Config Filter Relationship Error', () =>
    mkmuConfig.filterRelationship(state.relationship),
  );
}


// mkmtApi.ts

// ==================== LC GPS Fix (L76C) ====================

/** 对齐 MKMTLCGpsFixModel readDataWithSucBlock */
export async function readLCGpsFixSettings(): Promise<LCGpsFixState> {
  await waitForBleIdle();
  const timeoutRes = await readStep(
    'Read Positioning Timeout Error',
    mkmuRead.lcPositioningTimeout,
  );
  const pdopRes = await readStep(
    'Read PDOP Error',
    mkmuRead.lcPDOP,
  );
  const extrmeRes = await readStep(
    'Read Extrme Mode Error',
    mkmuRead.lcGpsExtrmeModeStatus,
  );
  return {
    timeout: strField(timeoutRes, 'timeout') || '',
    pdop: strField(pdopRes, 'pdop') || '',
    extrmeMode: boolField(extrmeRes, 'isOn'),
  };
}

/** 对齐 MKMTLCGpsFixModel configDataWithSucBlock */
export async function configLCGpsFixSettings(state: LCGpsFixState): Promise<void> {
  if (!validateLCGpsFix(state)) {
    throw new Error(SAVE_VALIDATION_MSG_LC_GPS);
  }
  const bleStepDelay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await bleStepDelay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  };
  await run('Config Positioning Timeout Error', () =>
    mkmuConfig.lcPositioningTimeout(parseInt(state.timeout, 10)),
  );
  await run('Config PDOP Error', () =>
    mkmuConfig.lcPDOP(parseInt(state.pdop, 10)),
  );
  await run('Config Extrme Mode Error', () =>
    mkmuConfig.lcGpsExtrmeModeStatus(state.extrmeMode),
  );
}

// ==================== LR GPS Fix (LR1110) ====================

/** 对齐 MKMTLRGpsFixModel readDataWithSucBlock */
export async function readLRGpsFixSettings(): Promise<LRGpsFixState> {
  await waitForBleIdle();
  const timeoutRes = await readStep(
    'Read Positioning Timeout Error',
    mkmuRead.lrPositioningTimeout,
  );
  const thresholdRes = await readStep(
    'Read Statellite Threshold Error',
    mkmuRead.lrStatelliteThreshold,
  );
  const dataTypeRes = await readStep(
    'Read GPS Data Type Error',
    mkmuRead.lrGPSDataType,
  );
  const sysRes = await readStep(
    'Read Positioning System Error',
    mkmuRead.lrPositioningSystem,
  );
  const aidingRes = await readStep(
    'Read Autonomous Aiding Error',
    mkmuRead.lrAutonomousAiding,
  );
  const latLngRes = await readStep(
    'Read Latitude Longitude Error',
    mkmuRead.lrLatitudeLongitude,
  );
  const startRes = await readStep(
    'Read Notify On Ephemeris Start Error',
    mkmuRead.lrNotifyOnEphemerisStartStatus,
  );
  const endRes = await readStep(
    'Read Notify On Ephemeris End Error',
    mkmuRead.lrNotifyOnEphemerisEndStatus,
  );
  return {
    timeout: strField(timeoutRes, 'timeout') || '',
    threshold: strField(thresholdRes, 'number') || '',
    dataType: numField(dataTypeRes, 'dataType'),
    positionSystem: numField(sysRes, 'type'),
    aiding: boolField(aidingRes, 'isOn'),
    latitude: strField(latLngRes, 'latitude') || '',
    longitude: strField(latLngRes, 'longitude') || '',
    start: boolField(startRes, 'isOn'),
    end: boolField(endRes, 'isOn'),
  };
}

/** 对齐 MKMTLRGpsFixModel configDataWithSucBlock */
export async function configLRGpsFixSettings(state: LRGpsFixState): Promise<void> {
  if (!validateLRGpsFix(state)) {
    throw new Error(SAVE_VALIDATION_MSG_LR_GPS);
  }
  const bleStepDelay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await bleStepDelay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  };
  await run('Config Positioning Timeout Error', () =>
    mkmuConfig.lrPositioningTimeout(parseInt(state.timeout, 10)),
  );
  await run('Config Statellite Threshold Error', () =>
    mkmuConfig.lrStatelliteThreshold(parseInt(state.threshold, 10)),
  );
  await run('Config GPS Data Type Error', () =>
    mkmuConfig.lrGPSDataType(state.dataType),
  );
  await run('Config Positioning System Error', () =>
    mkmuConfig.lrPositioningSystem(state.positionSystem),
  );
  await run('Config Autonomous Aiding Error', () =>
    mkmuConfig.lrAutonomousAiding(state.aiding),
  );
  if (state.aiding) {
    await run('Config Latitude Longitude Error', () =>
      mkmuConfig.lrLatitudeLongitude(
        parseInt(state.latitude, 10),
        parseInt(state.longitude, 10),
      ),
    );
    await run('Config Notify On Ephemeris Start Error', () =>
      mkmuConfig.lrNotifyOnEphemerisStartStatus(state.start),
    );
    await run('Config Notify On Ephemeris End Error', () =>
      mkmuConfig.lrNotifyOnEphemerisEndStatus(state.end),
    );
  }
}

// ==================== Timing Mode ====================

import {TimingModeState, DEFAULT_TIMING_MODE} from './deviceModeModel';

/** 对齐 MKMTTimingModeModel readDataWithSucBlock */
export async function readTimingMode(): Promise<TimingModeState> {
  await waitForBleIdle();
  const strategyRes = await readStep(
    'Read Positioning Strategy Error',
    mkmuRead.timingModePositioningStrategy,
  );
  const pointRes = await readStep(
    'Read Reporting Time Point Error',
    mkmuRead.timingModeReportingTimePoint,
  );
  const pointList = pointRes.pointList;
  const points = Array.isArray(pointList)
    ? (pointList as Array<{hour: number; minuteGear: number}>).map(p => ({
        hour: numField(p as Record<string, unknown>, 'hour'),
        minuteGear: numField(p as Record<string, unknown>, 'minuteGear'),
      }))
    : [];
  return {
    strategy: numField(strategyRes, 'strategy'),
    pointList: points,
  };
}

/** 对齐 MKMTTimingModeModel configData:sucBlock:failedBlock: */
export async function configTimingMode(
  strategy: PositioningStrategy,
  pointList: TimingTimePoint[],
): Promise<void> {
  const list: TimingTimePoint[] = pointList.map(p => ({
    hour: p.hour,
    minuteGear: p.minuteGear,
  }));
  const bleStepDelay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await bleStepDelay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  };
  await run('Config Positioning Strategy Error', () =>
      mkmuConfig.timingModePositioningStrategy(strategy),
  );
  await run('Config Reporting Time Point Error', () =>
      mkmuConfig.timingModeReportingTimePoint(list),
  );
}

// ==================== Motion Mode ====================

import type {MotionModeState} from './deviceModeModel';
import {DEFAULT_MOTION_MODE} from './deviceModeModel';

/** 对齐 MKMTMotionModeModel readDataWithSucBlock */
export async function readMotionMode(): Promise<MotionModeState> {
  await waitForBleIdle();
  const s: MotionModeState = {...DEFAULT_MOTION_MODE};

  // 1. 读取 Motion Mode Events
  const eventsRes = await readStep(
    'Read Motion Mode Events Error',
    mkmuRead.motionModeEvents,
  );
  s.notifyEventOnStart = boolField(eventsRes, 'notifyEventOnStart');
  s.fixOnStart = boolField(eventsRes, 'fixOnStart');
  s.notifyEventInTrip = boolField(eventsRes, 'notifyEventInTrip');
  s.fixInTrip = boolField(eventsRes, 'fixInTrip');
  s.notifyEventOnEnd = boolField(eventsRes, 'notifyEventOnEnd');
  s.fixOnEnd = boolField(eventsRes, 'fixOnEnd');

  // 2. 读取 Number Of Fix On Start
  const nStartRes = await readStep(
    'Read Number Of Fix On Start Error',
    mkmuRead.motionModeNumberOfFixOnStart,
  );
  s.numberOfFixOnStart = strField(nStartRes, 'number') || '';

  // 3. 读取 Pos-Strategy On Start
  const psStartRes = await readStep(
    'Read Pos-Strategy On Start Error',
    mkmuRead.motionModePosStrategyOnStart,
  );
  s.posStrategyOnStart = numField(psStartRes, 'strategy');

  // 4. 读取 Report Interval In Trip
  const intervalRes = await readStep(
    'Read Report Interval In Trip Error',
    mkmuRead.motionModeReportIntervalInTrip,
  );
  s.reportIntervalInTrip = strField(intervalRes, 'interval') || '';

  // 5. 读取 Pos-Strategy In Trip
  const psTripRes = await readStep(
    'Read Pos-Strategy In Trip Error',
    mkmuRead.motionModePosStrategyInTrip,
  );
  s.posStrategyInTrip = numField(psTripRes, 'strategy');

  // 6. 读取 Trip End Timeout
  const timeoutRes = await readStep(
    'Read Trip End Timeout Error',
    mkmuRead.motionModeTripEndTimeout,
  );
  s.tripEndTimeout = strField(timeoutRes, 'time') || '';

  // 7. 读取 Number Of Fix On End
  const nEndRes = await readStep(
    'Read Number Of Fix On End Error',
    mkmuRead.motionModeNumberOfFixOnEnd,
  );
  s.numberOfFixOnEnd = strField(nEndRes, 'number') || '';

  // 8. 读取 Report Interval On End
  const intervalEndRes = await readStep(
    'Read Report Interval On End Error',
    mkmuRead.motionModeReportIntervalOnEnd,
  );
  s.reportIntervalOnEnd = strField(intervalEndRes, 'interval') || '';

  // 9. 读取 Pos-Strategy On End
  const psEndRes = await readStep(
    'Read Pos-Strategy On End Error',
    mkmuRead.motionModePosStrategyOnEnd,
  );
  s.posStrategyOnEnd = numField(psEndRes, 'strategy');

  return s;
}

/** 对齐 MKMTMotionModeModel configDataWithSucBlock */
export async function configMotionMode(state: MotionModeState): Promise<void> {
  const bleStepDelay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await bleStepDelay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  };

  // 1. 配置 Motion Mode Events
  await run('Config Motion Mode Events Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configMotionModeEvents(
        {
          notifyEventOnStart: state.notifyEventOnStart,
          fixOnStart: state.fixOnStart,
          notifyEventInTrip: state.notifyEventInTrip,
          fixInTrip: state.fixInTrip,
          notifyEventOnEnd: state.notifyEventOnEnd,
          fixOnEnd: state.fixOnEnd,
        },
        s,
        f,
      ),
    ),
  );

  // 2. 配置 Number Of Fix On Start
  await run('Config Number Of Fix On Start Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configMotionModeNumberOfFixOnStart(
        parseInt(state.numberOfFixOnStart, 10),
        s,
        f,
      ),
    ),
  );

  // 3. 配置 Pos-Strategy On Start
  await run('Config Pos-Strategy On Start Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configMotionModePosStrategyOnStart(
        state.posStrategyOnStart,
        s,
        f,
      ),
    ),
  );

  // 4. 配置 Report Interval In Trip
  await run('Config Report Interval In Trip Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configMotionModeReportIntervalInTrip(
        parseInt(state.reportIntervalInTrip, 10),
        s,
        f,
      ),
    ),
  );

  // 5. 配置 Pos-Strategy In Trip
  await run('Config Pos-Strategy In Trip Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configMotionModePosStrategyInTrip(
        state.posStrategyInTrip,
        s,
        f,
      ),
    ),
  );

  // 6. 配置 Trip End Timeout
  await run('Config Trip End Timeout Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configMotionModeTripEndTimeout(
        parseInt(state.tripEndTimeout, 10),
        s,
        f,
      ),
    ),
  );

  // 7. 配置 Number Of Fix On End
  await run('Config Number Of Fix On End Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configMotionModeNumberOfFixOnEnd(
        parseInt(state.numberOfFixOnEnd, 10),
        s,
        f,
      ),
    ),
  );

  // 8. 配置 Report Interval On End
  await run('Config Report Interval On End Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configMotionModeReportIntervalOnEnd(
        parseInt(state.reportIntervalOnEnd, 10),
        s,
        f,
      ),
    ),
  );

  // 9. 配置 Pos-Strategy On End
  await run('Config Pos-Strategy On End Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configMotionModePosStrategyOnEnd(
        state.posStrategyOnEnd,
        s,
        f,
      ),
    ),
  );
}

// ==================== Active State ====================

export type ActiveStateState = {
  isOn: boolean;
  interval: string;
};

export const DEFAULT_ACTIVE_STATE: ActiveStateState = {
  isOn: false,
  interval: '',
};

export const SAVE_VALIDATION_MSG_ACTIVE_STATE =
  'Opps！Save failed. Please check the input characters and try again.';

export function validateActiveState(s: ActiveStateState): boolean {
  const n = parseInt(s.interval, 10);
  if (!s.interval || n < 1 || n > 86400) {
    return false;
  }
  return true;
}

/** 对齐 MKMTActiveStateDataModel readWithSucBlock */
export async function readActiveStateSettings(): Promise<ActiveStateState> {
  await waitForBleIdle();
  const statusRes = await readStep(
    'Read Active State Count Error',
    mkmuRead.activeStateCountStatus,
  );
  const timeoutRes = await readStep(
    'Read Active State Timeout Error',
    mkmuRead.activeStateTimeout,
  );
  return {
    isOn: boolField(statusRes, 'isOn'),
    interval: strField(timeoutRes, 'interval') || '',
  };
}

/** 对齐 MKMTActiveStateDataModel configWithSucBlock */
export async function configActiveStateSettings(
  state: ActiveStateState,
): Promise<void> {
  const bleStepDelay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await bleStepDelay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  };

  await run('Config Active State Count Error', () =>
    mkmuConfig.activeStateCountStatus(state.isOn),
  );
  await run('Config Active State Timeout Error', () =>
    mkmuConfig.activeStateTimeout(parseInt(state.interval, 10)),
  );
}