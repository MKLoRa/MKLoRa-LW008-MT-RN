import MKMTInterface from '../sdk/MKMTInterface';
import MKMTInterfaceConfig from '../sdk/MKMTInterfaceConfig';
import {
  apiErrorMessage,
  configPromise,
  readPromise,
  waitForBleIdle,
  waitForBleReady,
} from './mkmtApi';

/**
 * 电池周期信息
 * 对齐 iOS MKMTNewBatteryInfoCellModel
 */
export type BatteryCycleInfo = {
  workTimes: string;
  advCount: string;
  axisWakeupTimes: string;
  bleScanTime: string;
  wifiScanTime: string;
  gpsL76PositionTime: string;
  gpsLR1110PositionTime: string;
  stationaryTotalTime: string;
  motionPositionTime: string;
  loraSendCount: string;
  loraPowerConsumption: string;
  batteryPower: string;
};

type ReadFn = (
  suc?: (data: {result: Record<string, unknown>}) => void,
  failed?: (e: Error) => void,
) => void;

function strField(res: Record<string, unknown>, key: string): string {
  const v = res[key];
  return v != null ? String(v) : '';
}

/**
 * 对齐 iOS MKMTNewBatteryInfoCellModel
 * 解析电池信息
 */
export function mapBatteryInfo(res: Record<string, unknown>): BatteryCycleInfo {
  return {
    workTimes: strField(res, 'workTimes'),
    advCount: strField(res, 'advCount'),
    axisWakeupTimes: strField(res, 'axisWakeupTimes'),
    bleScanTime: strField(res, 'bleScanTime') || '0',
    wifiScanTime: strField(res, 'wifiScanTime') || '0',
    gpsL76PositionTime: strField(res, 'gpsL76PositionTime') || '0',
    gpsLR1110PositionTime: strField(res, 'gpsLR1110PositionTime') || '0',
    stationaryTotalTime: strField(res, 'stationaryTotalTime') || '0',
    motionPositionTime: strField(res, 'motionPositionTime') || '0',
    loraSendCount: strField(res, 'loraSendCount'),
    loraPowerConsumption: strField(res, 'loraPowerConsumption'),
    batteryPower: strField(res, 'batteryPower'),
  };
}

/**
 * 格式化电池电量 (mAH)
 * 对齐 iOS: batteryPowerLabel.text = [NSString stringWithFormat:@"%.3f %@",([_dataModel.batteryPower integerValue] * 0.001),@"mAH"]
 */
export function formatBatteryPowerMah(batteryPower: string): string {
  const n = parseInt(batteryPower, 10);
  if (isNaN(n)) {
    return '0.000 mAH';
  }
  return `${(n * 0.001).toFixed(3)} mAH`;
}

/**
 * 格式化工作耗时 (s)
 * 对齐 iOS: workTimeLabel.text = [SafeStr(_dataModel.workTimes) stringByAppendingString:@" s"]
 */
export function formatWorkTimes(workTimes: string): string {
  return workTimes ? `${workTimes} s` : '0 s';
}

/**
 * 格式化计数 (times)
 * 对齐 iOS: advCountLabel.text = [SafeStr(_dataModel.advCount) stringByAppendingString:@" times"]
 */
export function formatCount(value: string, label: string = 'times'): string {
  return value ? `${value} ${label}` : `0 ${label}`;
}

/**
 * 格式化功耗 (mAS)
 * 对齐 iOS: loraPowerLabel.text = [SafeStr(_dataModel.loraPowerConsumption) stringByAppendingString:@" mAS"]
 */
export function formatPowerConsumption(value: string): string {
  return value ? `${value} mAS` : '0 mAS';
}

/**
 * 格式化时间 (秒)
 * 对齐 iOS: [SafeStr(_dataModel.bleScanTime) stringByAppendingString:@"s"]
 */
export function formatTime(value: string): string {
  return value ? `${value} s` : '0 s';
}

export type BatteryConsumptionState = {
  currentInfo: BatteryCycleInfo;
  lastInfo: BatteryCycleInfo;
  allInfo: BatteryCycleInfo;
};

async function readStep(
  msg: string,
  fn: () => Promise<Record<string, unknown>>,
): Promise<Record<string, unknown>> {
  try {
    return await fn();
  } catch (e) {
    const detail = apiErrorMessage(e);
    throw new Error(detail === 'Operation failed' ? msg : `${msg}: ${detail}`);
  }
}

async function ensureBle(): Promise<void> {
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }
}

/**
 * 对齐 iOS MKMTBatteryConsumptionModel readDataWithSucBlock
 * 读取顺序: current -> last -> all
 */
export async function readBatteryConsumption(): Promise<BatteryConsumptionState> {
  await ensureBle();

  // 1. 读取当前周期电池信息 (New Battery Information - cmd 08)
  const currentRes = await readStep(
    'Read Current Cycle Battery Information Error',
    () => readPromise(MKMTInterface.read_new_battery_information as ReadFn),
  );
  
  // 2. 读取上一周期电池信息 (New Last Cycle Battery Information - cmd 09)
  const lastRes = await readStep(
    'Read Last Cycle Battery Information Error',
    () => readPromise(MKMTInterface.read_new_last_cycle_battery_information as ReadFn),
  );
  
  // 3. 读取所有周期电池信息 (New All Cycle Battery Information - cmd 0a)
  const allRes = await readStep(
    'Read All Cycle Battery Information Error',
    () => readPromise(MKMTInterface.read_new_all_cycle_battery_information as ReadFn),
  );

  return {
    currentInfo: mapBatteryInfo(currentRes),
    lastInfo: mapBatteryInfo(lastRes),
    allInfo: mapBatteryInfo(allRes),
  };
}

/**
 * 重置电池消耗数据
 * 对齐 iOS sendBatteryResetCommandToDevice
 */
export async function resetBatteryConsumption(): Promise<void> {
  await ensureBle();
  await readStep('Battery Reset Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.batteryNewReset(s, f),
    ).then(() => ({})),
  );
}