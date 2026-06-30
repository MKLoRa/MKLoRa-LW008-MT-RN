import MKMTInterface from '../sdk/MKMTInterface';
import MKMTInterfaceConfig from '../sdk/MKMTInterfaceConfig';
import {PositioningStrategy} from '../sdk/MKMTSDKDefines';
import {
  apiErrorMessage,
  configPromise,
  readPromise,
  waitForBleIdle,
  waitForBleReady,
} from './mkmtApi';
import {
  type DownlinkState,
  type ManDownState,
  type VibrationState,
  clampStrategy,
  validateManDown,
  validateVibration,
  SAVE_VALIDATION_MSG_AUXILIARY,
} from './auxiliaryModel';

type ReadFn = (
  suc?: (data: {result: Record<string, unknown>}) => void,
  failed?: (e: Error) => void,
) => void;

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

function intField(res: Record<string, unknown>, key: string): number {
  const v = res[key];
  if (typeof v === 'number') {
    return v;
  }
  const n = parseInt(String(v ?? '0'), 10);
  return Number.isNaN(n) ? 0 : n;
}

function boolField(res: Record<string, unknown>, key: string): boolean {
  const v = res[key];
  if (typeof v === 'boolean') {
    return v;
  }
  return v === true || v === 'true' || v === '01' || v === 1;
}

async function ensureBle(): Promise<void> {
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }
}

export async function readDownlink(): Promise<DownlinkState> {
  await ensureBle();
  const res = await readStep('Read Positioning Strategy Error', () =>
    readPromise(MKMTInterface.read_downlink_positioning_strategy as ReadFn),
  );
  return {strategy: intField(res, 'strategy')};
}

export async function configDownlink(strategy: number): Promise<void> {
  await ensureBle();
  await readStep('Config Positioning Strategy Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configDownlinkPositioningStrategy(
        clampStrategy(strategy),
        s,
        f,
      ),
    ).then(() => ({})),
  );
}

export async function readVibration(): Promise<VibrationState> {
  await ensureBle();
  const statusRes = await readStep('Read Vibration Detection Error', () =>
    readPromise(MKMTInterface.read_shock_detection_status as ReadFn),
  );
  const intervalRes = await readStep('Read Report Interval Error', () =>
    readPromise(MKMTInterface.read_shock_detection_report_interval as ReadFn),
  );
  const timeoutRes = await readStep('Read Vibration Timeout Error', () =>
    readPromise(MKMTInterface.read_shock_timeout as ReadFn),
  );
  return {
    isOn: boolField(statusRes, 'isOn'),
    reportInterval: strField(intervalRes, 'interval'),
    shockTimeout: strField(timeoutRes, 'interval'),
  };
}

export async function configVibration(state: VibrationState): Promise<void> {
  if (!validateVibration(state)) {
    throw new Error(SAVE_VALIDATION_MSG_AUXILIARY);
  }
  await ensureBle();
  await readStep('Config Vibration Detection Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configShockDetectionStatus(state.isOn, s, f),
    ).then(() => ({})),
  );
  await readStep('Config Report Interval Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configShockDetectionReportInterval(
        parseInt(state.reportInterval, 10),
        s,
        f,
      ),
    ).then(() => ({})),
  );
  await readStep('Config Vibration Timeout Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configShockTimeout(
        parseInt(state.shockTimeout, 10),
        s,
        f,
      ),
    ).then(() => ({})),
  );
}

export async function readManDown(): Promise<ManDownState> {
  await ensureBle();
  const detRes = await readStep('Read Man Down Detection Error', () =>
    readPromise(MKMTInterface.read_man_down_detection as ReadFn),
  );
  const timeoutRes = await readStep('Read Idle Detection Timeout Error', () =>
    readPromise(MKMTInterface.read_idle_detection_timeout as ReadFn),
  );
  return {
    isOn: boolField(detRes, 'isOn'),
    timeout: strField(timeoutRes, 'interval'),
  };
}

export async function resetManDownIdleStatus(): Promise<void> {
  await ensureBle();
  await readStep('Reset Idle Status Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configIdleStutasReset(s, f),
    ).then(() => ({})),
  );
}

export async function configManDown(state: ManDownState): Promise<void> {
  if (!validateManDown(state)) {
    throw new Error(SAVE_VALIDATION_MSG_AUXILIARY);
  }
  await ensureBle();
  await readStep('Config Man Down Detection Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configManDownDetectionStatus(state.isOn, s, f),
    ).then(() => ({})),
  );
  await readStep('Config Idle Detection Timeout Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configIdleDetectionTimeout(
        parseInt(state.timeout, 10),
        s,
        f,
      ),
    ).then(() => ({})),
  );
}
