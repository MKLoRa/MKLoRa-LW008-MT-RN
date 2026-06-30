import MKMTInterface from '../sdk/MKMTInterface';
import MKMTInterfaceConfig from '../sdk/MKMTInterfaceConfig';
import {
  apiErrorMessage,
  configPromise,
  readPromise,
  waitForBleIdle,
  waitForBleReady,
} from './mkmtApi';
import MKMTConnectModel from '../sdk/MKMTConnectModel';

type ReadFn = (
  suc?: (data: {result: Record<string, unknown>}) => void,
  failed?: (e: Error) => void,
) => void;

// 对齐 iOS MKMTOnOffSettingsModel 的属性
export type OnOffSettingsState = {
  onOffMethod: number;      // 0: Continuous approach, 1: Multiple approaches
  shutDownPayload: boolean;
  offByButton: boolean;     // 对应 iOS offByButton，UI 显示 "OFF by Magnetic"
  autoPowerOn: boolean;     // 仅 LW011-MT (deviceType 30) 支持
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

function boolField(res: Record<string, unknown>, key = 'isOn'): boolean {
  const v = res[key];
  if (typeof v === 'boolean') {
    return v;
  }
  if (typeof v === 'number') {
    return v === 1;
  }
  if (typeof v === 'string') {
    const lower = v.toLowerCase();
    return lower === 'true' || lower === '1' || lower === '01' || lower === 'yes';
  }
  return false;
}

function numField(res: Record<string, unknown>, key: string): number {
  const v = res[key];
  if (typeof v === 'number') {
    return v;
  }
  if (typeof v === 'string') {
    return parseInt(v, 10) || 0;
  }
  return 0;
}

async function ensureBle(): Promise<void> {
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }
}

/**
 * 对齐 iOS MKMTOnOffSettingsModel readDataWithSucBlock
 * 读取顺序: onOffMethod -> shutDownPayload -> offByButton -> autoPowerOn (仅 deviceType 30)
 */
export async function readOnOffSettings(): Promise<OnOffSettingsState> {
  await ensureBle();
  
  // 1. 读取 ON/Off Method
  const methodRes = await readStep('Read ON/Off Method Error', () =>
    readPromise(MKMTInterface.read_magnet_turn_on_method as ReadFn),
  );
  
  // 2. 读取 Shut-Down Payload
  const shutRes = await readStep('Read Shut-Down Payload Error', () =>
    readPromise(MKMTInterface.read_shutdown_payload_status as ReadFn),
  );
  
  // 3. 读取 OFF by Magnetic (Hall Power Off)
  const hallRes = await readStep('Read Off By Button Error', () =>
    readPromise(MKMTInterface.read_hall_power_off_status as ReadFn),
  );
  
  // 4. 读取 Auto Power On (仅 LW011-MT deviceType 30 支持)
  let autoPowerOn = false;
  const deviceType = MKMTConnectModel.shared().deviceType;
  if (deviceType === '30') {
    try {
      const autoRes = await readStep('Read Auto Power On Error', () =>
        readPromise(MKMTInterface.read_auto_power_on_after_charging as ReadFn),
      );
      autoPowerOn = boolField(autoRes);
    } catch {
      // 不支持的设备类型，使用默认值 false
    }
  }
  
  return {
    onOffMethod: numField(methodRes, 'method'),
    shutDownPayload: boolField(shutRes),
    offByButton: boolField(hallRes),
    autoPowerOn: autoPowerOn,
  };
}

/**
 * 配置 ON/Off Method
 * 对齐 iOS configOnOffMethod:
 */
export async function configOnOffMethod(method: number): Promise<void> {
  await ensureBle();
  await readStep('Config ON/Off Method Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configMagnetTurnOnMethod(method, s, f),
    ).then(() => ({})),
  );
}

/**
 * 配置 Shut-Down Payload
 * 对齐 iOS configShutDownPayload:
 */
export async function configShutDownPayload(isOn: boolean): Promise<void> {
  await ensureBle();
  await readStep('Config Shut-Down Payload Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configShutdownPayloadStatus(isOn, s, f),
    ).then(() => ({})),
  );
}

/**
 * 配置 OFF by Magnetic (Hall Power Off)
 * 对齐 iOS configOffByButton:
 */
export async function configOffByMagnetic(isOn: boolean): Promise<void> {
  await ensureBle();
  await readStep('Config Off By Button Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configHallPowerOffStatus(isOn, s, f),
    ).then(() => ({})),
  );
}

/**
 * 配置 Auto Power On
 * 对齐 iOS configAutoPowerOn:
 */
export async function configAutoPowerOn(isOn: boolean): Promise<void> {
  await ensureBle();
  await readStep('Config Auto Power On Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configAutoPowerOnAfterCharging(isOn, s, f),
    ).then(() => ({})),
  );
}

/**
 * 关机
 * 对齐 iOS commandPowerOff:
 */
export async function powerOffDevice(): Promise<void> {
  await ensureBle();
  await readStep('Power Off Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.powerOff(s, f),
    ).then(() => ({})),
  );
}