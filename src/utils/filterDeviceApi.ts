import MKMTInterface from '../sdk/MKMTInterface';
import MKMTInterfaceConfig from '../sdk/MKMTInterfaceConfig';
import {
  DeviceMode,
  FilterByOther,
  PositioningStrategy,
} from '../sdk/MKMTSDKDefines';
import type { BLEFilterRawData } from '../sdk/MKMTSDKDefines';
import {
  apiErrorMessage,
  configPromise,
  readPromise,
  waitForBleIdle,
  waitForBleReady,
} from './mkmtApi';
import type {
  BeaconFilterState,
  BxpButtonFilterState,
  BxpTagFilterState,
  FilterTypeStatus,
  OtherFilterState,
  TlmFilterState,
  UidFilterState,
  UrlFilterState,
} from './filterRawDataModel';
import {
  otherConditionsToBle,
  relationshipFromPicker,
  SAVE_VALIDATION_MSG,
  validateBeaconFilter,
  validateOtherFilter,
  otherConditionFromDevice,
  validateTagIdList,
  validateUidFilter,
  validateUrlFilter,
} from './filterRawDataModel';
import type {MotionModeState, TimingTimePoint, TimeSegmentedPeriod} from './deviceModeModel';
import {
  DEFAULT_MOTION_MODE,
  SAVE_VALIDATION_MSG as DEVICE_SAVE_MSG,
  validateMotionMode,
  validatePeriodicInterval,
} from './deviceModeModel';

import {formatHexForDisplay, formatHexList} from './filterByListModel';

export {apiErrorMessage, waitForBleReady, waitForBleIdle};

type ReadFn = (
  suc?: (data: {result: Record<string, unknown>}) => void,
  failed?: (e: Error) => void,
) => void;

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

function boolField(res: Record<string, unknown>, key: string): boolean {
  const v = res[key];
  if (typeof v === 'boolean') {
    return v;
  }
  return Number(v) === 1;
}

function strField(res: Record<string, unknown>, key: string): string {
  const v = res[key];
  return v != null ? String(v) : '';
}

function numField(res: Record<string, unknown>, key: string): number {
  return Number(res[key] ?? 0);
}

async function configRun(msg: string, fn: () => Promise<void>): Promise<void> {
  try {
    await fn();
    await new Promise<void>(r => setTimeout(r, 120));
  } catch (e) {
    const detail = apiErrorMessage(e);
    throw new Error(
      detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
    );
  }
}

// —— Filter type status hub ——

export async function readFilterTypeStatus(): Promise<FilterTypeStatus> {
  await waitForBleIdle();
  const res = await readStep('Read Filter Type Status Error', () =>
    readPromise(MKMTInterface.read_filter_type_status as ReadFn),
  );
  return {
    other: boolField(res, 'other'),
    iBeacon: boolField(res, 'iBeacon'),
    uid: boolField(res, 'uid'),
    url: boolField(res, 'url'),
    tlm: boolField(res, 'tlm'),
    bxp_acc: boolField(res, 'bxp_acc'),
    bxp_th: boolField(res, 'bxp_th'),
    bxp_ts: boolField(res, 'bxp_ts'),
    bxp_deviceInfo: boolField(res, 'bxp_deviceInfo'),
    bxp_button: boolField(res, 'bxp_button'),
    bxp_pir: boolField(res, 'bxp_pir'),
    bxp_tof: boolField(res, 'bxp_tof'),
    bxp_beacon: boolField(res, 'bxp_beacon'),
  };
}

export async function configBxpDeviceInfoFilter(isOn: boolean): Promise<void> {
  await configRun('Config BXP Device Info Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configFilterByBXPDeviceInfoStatus(isOn, s, f),
    ),
  );
}

export async function configBxpAccFilter(isOn: boolean): Promise<void> {
  await configRun('Config BXP ACC Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configBXPAccFilterStatus(isOn, s, f),
    ),
  );
}

export async function configBxpThFilter(isOn: boolean): Promise<void> {
  await configRun('Config BXP T&H Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configBXPTHFilterStatus(isOn, s, f),
    ),
  );
}

// —— Beacon (iBeacon / BXP-iBeacon) ——

async function readBeaconVariant(
  variant: 'beacon' | 'bxp',
): Promise<BeaconFilterState> {
  await waitForBleIdle();
  const statusFn =
    variant === 'beacon'
      ? MKMTInterface.read_filter_by_beacon_status
      : MKMTInterface.read_filter_by_bxp_beacon_status;
  const majorFn =
    variant === 'beacon'
      ? MKMTInterface.read_filter_by_beacon_major_range
      : MKMTInterface.read_filter_by_bxp_beacon_major_range;
  const minorFn =
    variant === 'beacon'
      ? MKMTInterface.read_filter_by_beacon_minor_range
      : MKMTInterface.read_filter_by_bxp_beacon_minor_range;
  const uuidFn =
    variant === 'beacon'
      ? MKMTInterface.read_filter_by_beacon_uuid
      : MKMTInterface.read_filter_by_bxp_beacon_uuid;

  const statusRes = await readStep('Read Filter Status Error', () =>
    readPromise(statusFn as ReadFn),
  );
  const majorRes = await readStep('Read Beacon Major Error', () =>
    readPromise(majorFn as ReadFn),
  );
  const minorRes = await readStep('Read Beacon Minor Error', () =>
    readPromise(minorFn as ReadFn),
  );
  const uuidRes = await readStep('Read Beacon UUID Error', () =>
    readPromise(uuidFn as ReadFn),
  );
  
  // 对齐 iOS: 从 majorRes 中读取 isOn, minValue, maxValue
  const isMajorOn = boolField(majorRes, 'isOn');
  const minMajor = isMajorOn ? strField(majorRes, 'minValue') : '';
  const maxMajor = isMajorOn ? strField(majorRes, 'maxValue') : '';
  const isMinorOn = boolField(minorRes, 'isOn');
  const minMinor = isMinorOn ? strField(minorRes, 'minValue') : '';
  const maxMinor = isMinorOn ? strField(minorRes, 'maxValue') : '';

  return {
    isOn: boolField(statusRes, 'isOn'),
    minMajor,
    maxMajor,
    minMinor,
    maxMinor,
    uuid: formatHexForDisplay(strField(uuidRes, 'uuid')),
  };
}

export function readIBeaconFilter(): Promise<BeaconFilterState> {
  return readBeaconVariant('beacon');
}

export function readBxpIBeaconFilter(): Promise<BeaconFilterState> {
  return readBeaconVariant('bxp');
}

async function configBeaconVariant(
  variant: 'beacon' | 'bxp',
  state: BeaconFilterState,
): Promise<void> {
  if (!validateBeaconFilter(state)) {
    throw new Error(SAVE_VALIDATION_MSG);
  }

  const minMaj = state.minMajor ? parseInt(state.minMajor, 10) : 0;
  const maxMaj = state.maxMajor ? parseInt(state.maxMajor, 10) : 0;
  const minMin = state.minMinor ? parseInt(state.minMinor, 10) : 0;
  const maxMin = state.maxMinor ? parseInt(state.maxMinor, 10) : 0;

  const isMajorValid = !!(state.minMajor && state.maxMajor);
  const isMinorValid = !!(state.minMinor && state.maxMinor);

  // 对齐 iOS 配置顺序: Status -> Major -> Minor -> UUID
  await configRun('Config Filter Status Error', () =>
    configPromise((s, f) => {
      if (variant === 'beacon') {
        MKMTInterfaceConfig.configFilterByBeaconStatus(state.isOn, s, f);
      } else {
        MKMTInterfaceConfig.configFilterByBXPBeaconStatus(state.isOn, s, f);
      }
    }),
  );

  await configRun('Config Beacon Major Error', () =>
    configPromise((s, f) => {
      if (variant === 'beacon') {
        MKMTInterfaceConfig.configFilterByBeaconMajor(
          isMajorValid,
          minMaj,
          maxMaj,
          s,
          f,
        );
      } else {
        MKMTInterfaceConfig.configFilterByBXPBeaconMajor(
          isMajorValid,
          minMaj,
          maxMaj,
          s,
          f,
        );
      }
    }),
  );

  await configRun('Config Beacon Minor Error', () =>
    configPromise((s, f) => {
      if (variant === 'beacon') {
        MKMTInterfaceConfig.configFilterByBeaconMinor(
          isMinorValid,
          minMin,
          maxMin,
          s,
          f,
        );
      } else {
        MKMTInterfaceConfig.configFilterByBXPBeaconMinor(
          isMinorValid,
          minMin,
          maxMin,
          s,
          f,
        );
      }
    }),
  );

  await configRun('Config Beacon UUID Error', () =>
    configPromise((s, f) => {
      if (variant === 'beacon') {
        MKMTInterfaceConfig.configFilterByBeaconUUID(state.uuid, s, f);
      } else {
        MKMTInterfaceConfig.configFilterByBXPBeaconUUID(state.uuid, s, f);
      }
    }),
  );
}

export function configIBeaconFilter(state: BeaconFilterState): Promise<void> {
  return configBeaconVariant('beacon', state);
}

export function configBxpIBeaconFilter(state: BeaconFilterState): Promise<void> {
  return configBeaconVariant('bxp', state);
}

// —— UID / URL / TLM ——

export async function readUidFilter(): Promise<UidFilterState> {
  await waitForBleIdle();
  const statusRes = await readStep('Read Filter Status Error', () =>
    readPromise(MKMTInterface.read_filter_by_uid_status as ReadFn),
  );
  const nsRes = await readStep('Read Namespace ID Error', () =>
    readPromise(MKMTInterface.read_filter_by_uid_namespace_id as ReadFn),
  );
  const instRes = await readStep('Read Instance ID Error', () =>
    readPromise(MKMTInterface.read_filter_by_uid_instance_id as ReadFn),
  );
  return {
    isOn: boolField(statusRes, 'isOn'),
    namespaceID: formatHexForDisplay(strField(nsRes, 'namespaceID')),
    instanceID: formatHexForDisplay(strField(instRes, 'instanceID')),
  };
}

export async function configUidFilter(state: UidFilterState): Promise<void> {
  if (!validateUidFilter(state)) {
    throw new Error(SAVE_VALIDATION_MSG);
  }
  await configRun('Config Filter Status Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configFilterByUIDStatus(state.isOn, s, f),
    ),
  );
  await configRun('Config Namespace ID Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configFilterByUIDNamespaceID(state.namespaceID, s, f),
    ),
  );
  await configRun('Config Instance ID Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configFilterByUIDInstanceID(state.instanceID, s, f),
    ),
  );
}

export async function readUrlFilter(): Promise<UrlFilterState> {
  await waitForBleIdle();
  const statusRes = await readStep('Read Filter Status Error', () =>
    readPromise(MKMTInterface.read_filter_by_url_status as ReadFn),
  );
  const contentRes = await readStep('Read URL Content Error', () =>
    readPromise(MKMTInterface.read_filter_by_url_content as ReadFn),
  );
  return {
    isOn: boolField(statusRes, 'isOn'),
    content: strField(contentRes, 'url') || strField(contentRes, 'content'),
  };
}

export async function configUrlFilter(state: UrlFilterState): Promise<void> {
  if (!validateUrlFilter(state)) {
    throw new Error(SAVE_VALIDATION_MSG);
  }
  await configRun('Config Filter Status Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configFilterByURLStatus(state.isOn, s, f),
    ),
  );
  await configRun('Config URL Content Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configFilterByURLContent(state.content, s, f),
    ),
  );
}

export async function readTlmFilter(): Promise<TlmFilterState> {
  await waitForBleIdle();
  const statusRes = await readStep('Read Filter Status Error', () =>
    readPromise(MKMTInterface.read_filter_by_tlm_status as ReadFn),
  );
  const verRes = await readStep('Read TLM Version Error', () =>
    readPromise(MKMTInterface.read_filter_by_tlm_version as ReadFn),
  );
  return {
    isOn: boolField(statusRes, 'isOn'),
    version: numField(verRes, 'version'),
  };
}

export async function configTlmFilter(state: TlmFilterState): Promise<void> {
  await configRun('Config Filter Status Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configFilterByTLMStatus(state.isOn, s, f),
    ),
  );
  await configRun('Config TLM Version Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configFilterByTLMVersion(state.version, s, f),
    ),
  );
}

// —— BXP Button ——

export async function readBxpButtonFilter(): Promise<BxpButtonFilterState> {
  await waitForBleIdle();
  const statusRes = await readStep('Read Filter Status Error', () =>
    readPromise(MKMTInterface.read_bxp_button_filter_status as ReadFn),
  );
  const alarmRes = await readStep('Read BXP-Button Content Error', () =>
    readPromise(MKMTInterface.read_bxp_button_alarm_filter_status as ReadFn),
  );
  return {
    isOn: boolField(statusRes, 'isOn'),
    singlePress: boolField(alarmRes, 'singlePresse'),
    doublePress: boolField(alarmRes, 'doublePresse'),
    longPress: boolField(alarmRes, 'longPresse'),
    abnormal: boolField(alarmRes, 'abnormal'),
  };
}

export async function configBxpButtonFilter(
  state: BxpButtonFilterState,
): Promise<void> {
  await configRun('Config Filter Status Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configFilterByBXPButtonStatus(state.isOn, s, f),
    ),
  );
  await configRun('Config BXP-Button Content Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configFilterByBXPButtonAlarmStatus(
        state.singlePress,
        state.doublePress,
        state.longPress,
        state.abnormal,
        s,
        f,
      ),
    ),
  );
}

// —— BXP Tag / TOF list ——

export async function readBxpTagFilter(): Promise<BxpTagFilterState> {
  await waitForBleIdle();
  const statusRes = await readStep('Read Filter Status Error', () =>
    readPromise(MKMTInterface.read_filter_by_bxp_tag_id_status as ReadFn),
  );
  const matchRes = await readStep('Read Filter Precise Match Error', () =>
    readPromise(MKMTInterface.read_precise_match_tag_id_status as ReadFn),
  );
  const revRes = await readStep('Read Reverse Filter Error', () =>
    readPromise(MKMTInterface.read_reverse_filter_tag_id_status as ReadFn),
  );
  const listRes = await readStep('Read TagID List Error', () =>
    readPromise(MKMTInterface.read_filter_bxp_tag_id_list as ReadFn),
  );
  return {
    isOn: boolField(statusRes, 'isOn'),
    match: boolField(matchRes, 'isOn'),
    filter: boolField(revRes, 'isOn'),
    items: formatHexList(listRes.tagIDList),
  };
}

export async function configBxpTagFilter(state: BxpTagFilterState): Promise<void> {
  if (!validateTagIdList(state.items)) {
    throw new Error(SAVE_VALIDATION_MSG);
  }
  await configRun('Config Filter Status Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configFilterByBXPTagIDStatus(state.isOn, s, f),
    ),
  );
  await configRun('Config Filter Precise Match Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configPreciseMatchTagIDStatus(state.match, s, f),
    ),
  );
  await configRun('Config Reverse Filter Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configReverseFilterTagIDStatus(state.filter, s, f),
    ),
  );
  await configRun('Config TagID List Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configFilterBXPTagIDList(state.items, s, f),
    ),
  );
}

// —— Other ——

export async function readOtherFilter(): Promise<OtherFilterState> {
  await waitForBleIdle();
  const statusRes = await readStep('Read Filter Status Error', () =>
    readPromise(MKMTInterface.read_filter_by_other_status as ReadFn),
  );
  const relRes = await readStep('Read Relationship Error', () =>
    readPromise(MKMTInterface.read_filter_by_other_relationship as ReadFn),
  );
  const condRes = await readStep('Read Conditions Error', () =>
    readPromise(MKMTInterface.read_filter_by_other_conditions as ReadFn),
  );
  const rawList = condRes.conditionList;
  const conditions = Array.isArray(rawList)
    ? (rawList as Array<Record<string, unknown>>).map(otherConditionFromDevice)
    : [];
  return {
    isOn: boolField(statusRes, 'isOn'),
    relationship: numField(relRes, 'relationship'),
    conditions,
  };
}

export async function configOtherFilter(
  state: OtherFilterState,
  relationshipIndex: number,
): Promise<void> {
  if (!validateOtherFilter(state)) {
    throw new Error(SAVE_VALIDATION_MSG);
  }
  const count = state.conditions.length;
  const rel = relationshipFromPicker(count, relationshipIndex);
  const list: BLEFilterRawData[] = otherConditionsToBle(state.conditions);
  await configRun('Config Conditions Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configFilterByOtherConditions(list, s, f),
    ),
  );
  await configRun('Config Filter Status Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configFilterByOtherStatus(state.isOn, s, f),
    ),
  );
  await configRun('Config Relationship Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configFilterByOtherRelationship(rel, s, f),
    ),
  );
}

// —— Device mode 基础功能 ——

export async function readWorkMode(): Promise<number> {
  await waitForBleIdle();
  const res = await readStep('Read Work Mode Error', () =>
    readPromise(MKMTInterface.read_work_mode as ReadFn),
  );
  return numField(res, 'mode');
}

export async function configWorkMode(mode: DeviceMode): Promise<void> {
  await configRun('Config Work Mode Error', () =>
    configPromise((s, f) => MKMTInterfaceConfig.configWorkMode(mode, s, f)),
  );
}

export async function readPeriodicMode(): Promise<{
  strategy: number;
  interval: string;
}> {
  await waitForBleIdle();
  const stratRes = await readStep('Read Positioning Strategy Error', () =>
    readPromise(MKMTInterface.read_periodic_mode_positioning_strategy as ReadFn),
  );
  const intRes = await readStep('Read Report Interval Error', () =>
    readPromise(MKMTInterface.read_periodic_mode_report_interval as ReadFn),
  );
  return {
    strategy: numField(stratRes, 'strategy'),
    interval: strField(intRes, 'interval') || '60',
  };
}

export async function configPeriodicMode(
  strategy: PositioningStrategy,
  interval: string,
): Promise<void> {
  if (!validatePeriodicInterval(interval)) {
    throw new Error(DEVICE_SAVE_MSG);
  }
  await configRun('Config Positioning Strategy Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configPeriodicModePositioningStrategy(strategy, s, f),
    ),
  );
  await configRun('Config Report Interval Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configPeriodicModeReportInterval(
        parseInt(interval, 10),
        s,
        f,
      ),
    ),
  );
}