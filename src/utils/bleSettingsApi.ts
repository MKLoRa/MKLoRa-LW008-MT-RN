import MKMTInterface from '../sdk/MKMTInterface';
import MKMTInterfaceConfig from '../sdk/MKMTInterfaceConfig';
import {
  apiErrorMessage,
  configPromise,
  readPromise,
  waitForBleIdle,
  waitForBleReady,
} from './mkmtApi';
import {
  type BleSettingsState,
  SAVE_VALIDATION_MSG_BLE_SETTINGS,
  txPowerFromLabel,
  validateBleSettings,
} from './bleSettingsModel';
import {TxPower} from '../sdk/MKMTSDKDefines';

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

function boolField(res: Record<string, unknown>, key: string): boolean {
  const v = res[key];
  if (typeof v === 'boolean') {
    return v;
  }
  return v === true || v === 'true' || v === '01' || v === 1;
}

/** 对齐 MKMTBleSettingsModel readDataWithSucBlock 顺序 */
export async function readBleSettings(): Promise<BleSettingsState> {
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }

  // 1. 读取 ADV Name
  const nameRes = await readStep('Read Device Name Error', () =>
    readPromise(MKMTInterface.read_device_name as ReadFn),
  );
  
  // 2. 读取 Broadcast Timeout
  const timeoutRes = await readStep('Read Broadcast Timeout Error', () =>
    readPromise(MKMTInterface.read_broadcast_timeout as ReadFn),
  );
  
  // 3. 读取 Need Password
  const needRes = await readStep('Read Need Password Error', () =>
    readPromise(MKMTInterface.read_connectation_need_password as ReadFn),
  );
  
  // 4. 读取 Tx Power
  const txRes = await readStep('Read Tx Power Error', () =>
    readPromise(MKMTInterface.read_tx_power as ReadFn),
  );

  return {
    advName: strField(nameRes, 'deviceName') || '',
    timeout: strField(timeoutRes, 'timeout') || '',
    needPassword: boolField(needRes, 'need'),
    txPower: txPowerFromLabel(strField(txRes, 'txPower')),
  };
}

/** 对齐 MKMTBleSettingsModel configDataWithSucBlock 顺序 */
export async function configBleSettings(state: BleSettingsState): Promise<void> {
  if (!validateBleSettings(state)) {
    throw new Error(SAVE_VALIDATION_MSG_BLE_SETTINGS);
  }
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }

  const timeoutNum = parseInt(state.timeout, 10);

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

  // 1. 配置 ADV Name
  await run('Config Device Name Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configDeviceName(state.advName, s, f),
    ),
  );

  // 2. 配置 Broadcast Timeout
  await run('Config Broadcast Timeout Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configBroadcastTimeout(timeoutNum, s, f),
    ),
  );

  // 3. 配置 Need Password
  await run('Config Need Password Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configNeedPassword(state.needPassword, s, f),
    ),
  );

  // 4. 配置 Tx Power
  await run('Config Tx Power Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configTxPower(state.txPower, s, f),
    ),
  );
}

export async function configBlePassword(password: string): Promise<void> {
  if (password.length !== 8) {
    throw new Error(
      'The password should be 8 characters.Please try again.',
    );
  }
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }
  await readStep('Config Password Error', () =>
    configPromise((s, f) =>
      MKMTInterfaceConfig.configPassword(password, s, f),
    ).then(() => ({})),
  );
}