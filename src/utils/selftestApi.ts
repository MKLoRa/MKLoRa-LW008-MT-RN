import MKMTInterface from '../sdk/MKMTInterface';
import MKMTInterfaceConfig from '../sdk/MKMTInterfaceConfig';
import {binaryByHex} from './BleHexUtils';
import {
  apiErrorMessage,
  readPromise,
  waitForBleIdle,
  waitForBleReady,
} from './mkmtApi';
import type {SelftestConfigState} from './selftestModel';

type ReadFn = (
  suc?: (data: {result: Record<string, unknown>}) => void,
  failed?: (e: Error) => void,
) => void;

/**
 * 自检状态 (旧版)
 * 对齐 iOS MKMTSelftestModel
 */
export type SelftestState = {
  gps: string;
  acceData: string;
  flash: string;
  pcbaStatus: string;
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

function strField(res: Record<string, unknown>, key: string): string {
  const v = res[key];
  return v != null ? String(v) : '';
}

function numField(res: Record<string, unknown>, key: string): number {
  const v = res[key];
  if (typeof v === 'number') {
    return v;
  }
  if (typeof v === 'string') {
    const parsed = parseInt(v, 10);
    return isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

async function ensureBle(): Promise<void> {
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }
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

// ==================== 旧版 Selftest (读取状态) ====================

/**
 * 对齐 iOS MKMTSelftestModel readDataWithSucBlock
 * 读取顺序: PCBA Status -> Self Test Status
 */
export async function readSelftest(): Promise<SelftestState> {
  await ensureBle();

  // 1. 读取 PCBA 状态
  const pcbaRes = await readStep('Read PCBA Status Error', () =>
    readPromise(MKMTInterface.read_pcba_status as ReadFn),
  );

  // 2. 读取自检状态
  const selfRes = await readStep('Read Self Test Status Error', () =>
    readPromise(MKMTInterface.read_selftest_status as ReadFn),
  );

  // 解析自检状态 (二进制)
  // 对齐 iOS MKMTSelftestModel.m:
  // NSString *binary = [self binaryByhex:returnData[@"result"][@"status"]];
  // self.gps = [binary substringWithRange:NSMakeRange(7, 1)];
  // self.acceData = [binary substringWithRange:NSMakeRange(6, 1)];
  // self.flash = [binary substringWithRange:NSMakeRange(5, 1)];
  const statusHex = strField(selfRes, 'status');
  const binary = binaryByHex(statusHex);
  // bit7: gps, bit6: acceData, bit5: flash
  const gps = binary.length > 7 ? binary.charAt(7) : '0';
  const acceData = binary.length > 6 ? binary.charAt(6) : '0';
  const flash = binary.length > 5 ? binary.charAt(5) : '0';

  return {
    pcbaStatus: strField(pcbaRes, 'status'),
    gps,
    acceData,
    flash,
  };
}

// ==================== 新版 Selftest Config (V1.0.9+) ====================

/**
 * 读取 Selftest 配置参数 (V1.0.9+)
 * 对齐 iOS MKMTSelftestNewModel readDataWithSucBlock
 */
export async function readSelftestConfig(): Promise<SelftestConfigState> {
  await ensureBle();

  // 1. LoRa 电压阈值
  const loraThresholdRes = await readStep(
    'Read LoRa Voltage Threshold Error',
    () => readPromise(MKMTInterface.read_low_power_lo_ra_voltage_threshold as ReadFn),
  );
  // iOS: voltageThreshold1 = threshold - 44 (44 = 2.2v)
  const threshold1 = numField(loraThresholdRes, 'threshold') - 44;

  // 2. LoRa 采样间隔
  const loraIntervalRes = await readStep(
    'Read LoRa Sample Interval Error',
    () => readPromise(MKMTInterface.read_low_power_lo_ra_min_sample_interval as ReadFn),
  );
  const sampleInterval1 = strField(loraIntervalRes, 'interval') || '';

  // 3. LoRa 采样次数
  const loraTimesRes = await readStep(
    'Read LoRa Sample Times Error',
    () => readPromise(MKMTInterface.read_low_power_lo_ra_sample_times as ReadFn),
  );
  const sampleTimes1 = strField(loraTimesRes, 'times') || '';

  // 4. GPS 电压阈值
  const gpsThresholdRes = await readStep(
    'Read GPS Voltage Threshold Error',
    () => readPromise(MKMTInterface.read_low_power_gps_voltage_threshold as ReadFn),
  );
  const threshold2 = numField(gpsThresholdRes, 'threshold') - 44;

  // 5. GPS 采样间隔
  const gpsIntervalRes = await readStep(
    'Read GPS Sample Interval Error',
    () => readPromise(MKMTInterface.read_low_power_gps_min_sample_interval as ReadFn),
  );
  const sampleInterval2 = strField(gpsIntervalRes, 'interval') || '';

  // 6. GPS 采样次数
  const gpsTimesRes = await readStep(
    'Read GPS Sample Times Error',
    () => readPromise(MKMTInterface.read_low_power_gps_sample_times as ReadFn),
  );
  const sampleTimes2 = strField(gpsTimesRes, 'times') || '';

  return {
    voltageThreshold1: Math.max(0, threshold1),
    sampleInterval1,
    sampleTimes1,
    voltageThreshold2: Math.max(0, threshold2),
    sampleInterval2,
    sampleTimes2,
  };
}

// ==================== 新版 Selftest Config (V1.0.9+) ====================

/**
 * 配置 Selftest 参数 (V1.0.9+)
 * 对齐 iOS MKMTSelftestNewModel configDataWithSucBlock
 */
export async function configSelftestConfig(state: SelftestConfigState): Promise<void> {
  // 验证参数由调用方通过 validateSelftestParams 完成

  // 1. 配置 LoRa 电压阈值
  await configRun('Config LoRa Voltage Threshold Error', () =>
    new Promise<void>((resolve, reject) => {
      MKMTInterfaceConfig.configLowPowerLoRaVoltageThreshold(
        state.voltageThreshold1 + 44,
        () => resolve(),
        (e: any) => reject(e),
      );
    }),
  );

  // 2. 配置 LoRa 采样间隔
  await configRun('Config LoRa Sample Interval Error', () =>
    new Promise<void>((resolve, reject) => {
      MKMTInterfaceConfig.configLowPowerLoRaMinSampleInterval(
        parseInt(state.sampleInterval1, 10),
        () => resolve(),
        (e: any) => reject(e),
      );
    }),
  );

  // 3. 配置 LoRa 采样次数
  await configRun('Config LoRa Sample Times Error', () =>
    new Promise<void>((resolve, reject) => {
      MKMTInterfaceConfig.configLowPowerLoRaSampleTimes(
        parseInt(state.sampleTimes1, 10),
        () => resolve(),
        (e: any) => reject(e),
      );
    }),
  );

  // 4. 配置 GPS 电压阈值
  await configRun('Config GPS Voltage Threshold Error', () =>
    new Promise<void>((resolve, reject) => {
      MKMTInterfaceConfig.configLowPowerGPSVoltageThreshold(
        state.voltageThreshold2 + 44,
        () => resolve(),
        (e: any) => reject(e),
      );
    }),
  );

  // 5. 配置 GPS 采样间隔
  await configRun('Config GPS Sample Interval Error', () =>
    new Promise<void>((resolve, reject) => {
      MKMTInterfaceConfig.configLowPowerGPSMinSampleInterval(
        parseInt(state.sampleInterval2, 10),
        () => resolve(),
        (e: any) => reject(e),
      );
    }),
  );

  // 6. 配置 GPS 采样次数
  await configRun('Config GPS Sample Times Error', () =>
    new Promise<void>((resolve, reject) => {
      MKMTInterfaceConfig.configLowPowerGPSSampleTimes(
        parseInt(state.sampleTimes2, 10),
        () => resolve(),
        (e: any) => reject(e),
      );
    }),
  );
}

// ==================== 显示映射函数 ====================

/**
 * 获取自检状态显示映射
 * 对齐 iOS MKMTSelftestController loadSection0Datas
 * 
 * 显示故障编号:
 * 0 = 无故障 (全部正常)
 * 1 = Flash 故障
 * 2 = 加速度数据故障
 * 3 = GPS 故障
 */
export function selftestStatusDisplay(
  gps: string,
  acceData: string,
  flash: string,
): Record<number, string> {
  const gpsN = parseInt(gps, 10);
  const acceN = parseInt(acceData, 10);
  const flashN = parseInt(flash, 10);
  const out: Record<number, string> = {};
  
  if (gpsN === 0 && acceN === 0 && flashN === 0) {
    out[0] = '0';
  }
  if (flashN === 1) {
    out[1] = '1';
  }
  if (acceN === 1) {
    out[2] = '2';
  }
  if (gpsN === 1) {
    out[3] = '3';
  }
  return out;
}

/**
 * 获取 PCBA 状态显示映射
 * 对齐 iOS MKMTPCBAStatusCell
 */
export function pcbaStatusDisplay(status: string): Record<number, string> {
  const n = parseInt(status, 10);
  const out: Record<number, string> = {};
  if (n === 0) {
    out[0] = '0';
  } else if (n === 1) {
    out[1] = '1';
  } else if (n === 2) {
    out[2] = '2';
  }
  return out;
}