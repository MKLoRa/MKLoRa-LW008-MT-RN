/**
 * MKMTConnectModel — 连接 + 时间同步（对齐 iOS ConnectModule）
 */

import MKMTCentralManager from './MKMTCentralManager';
import MKMTInterface from './MKMTInterface';
import MKMTInterfaceConfig from './MKMTInterfaceConfig';
import {ScannedDeviceModel} from './MKMTSDKDefines';
import {clearDebuggerLogs} from '../utils/debuggerLogStorage';
import {
  clearConnectedMacAddress,
  getConnectedMacAddress,
  setConnectedMacAddress,
} from '../utils/mtSession';
import {
  clearSyncDataList,
  clearSyncSessionPrefs,
} from '../utils/syncDataStorage';

export interface ConnectOptions {
  deviceId: string;
  password?: string;
  deviceType?: string;
}

class MKMTConnectModel {
  private static instance: MKMTConnectModel | null = null;
  hasPassword = false;
  deviceType = '00';
  macAddress = '';
  /** 对齐 iOS TabBar isDebugger：调试模式下断开不自动回扫描页 */
  private debuggerMode = false;
  /** 对齐 mk_mt_startDfuProcessNotification：从 DFU 返回设备信息页不重复读取 */
  private dfuInProgress = false;
  /** 是否支持 V1.0.9 及以上版本（电池管理参数） */
  isV109 = false;

  static shared(): MKMTConnectModel {
    if (!MKMTConnectModel.instance) {
      MKMTConnectModel.instance = new MKMTConnectModel();
    }
    return MKMTConnectModel.instance;
  }

  async connectDevice(
    device: ScannedDeviceModel,
    password?: string,
  ): Promise<void> {
    const needPwd = device.needPassword;
    const pwd = needPwd ? password : undefined;
    if (needPwd && (!pwd || pwd.length !== 8)) {
      throw new Error('The password should be 8 characters.');
    }

    const central = MKMTCentralManager.shared();
    await central.connectPeripheral(device.id, pwd);
    this.hasPassword = !!needPwd && !!pwd;
    this.deviceType = device.deviceType ?? '00';
    this.macAddress = device.macAddress ?? '';

    setConnectedMacAddress(device.macAddress ?? '');

    // 1. 读取固件版本，判断是否 V1.0.9+
    const firmware = await this.readFirmware();
    this.isV109 = this.parseIsV109(firmware);

    // 2. 同步时间
    const synced = await this.configDate();
    if (!synced) {
      clearConnectedMacAddress();
      await central.disconnect();
      throw new Error('Config Date Error');
    }

    // 对齐 MKMTScanController configParams：新连接成功后清空 sync 缓存
    await clearSyncSessionPrefs();
    await clearSyncDataList();
  }

  /** 断开连接时清除该设备本地 Debugger 日志（含意外断开） */
  async clearLocalDebuggerLogs(): Promise<void> {
    const mac = getConnectedMacAddress();
    if (!mac) {
      return;
    }
    await clearDebuggerLogs(mac);
  }

  setDebuggerMode(enabled: boolean): void {
    this.debuggerMode = enabled;
  }

  isDebuggerMode(): boolean {
    return this.debuggerMode;
  }

  setDfuInProgress(inProgress: boolean): void {
    this.dfuInProgress = inProgress;
  }

  isDfuInProgress(): boolean {
    return this.dfuInProgress;
  }

  /** 对齐 iOS TabBar viewDidDisappear / 返回扫描前断开连接 */
  async disconnectFromDevice(): Promise<void> {
    await this.clearLocalDebuggerLogs();
    MKMTCentralManager.shared().suppressNextConnectStateAlert();
    await MKMTCentralManager.shared().disconnect();
    this.hasPassword = false;
    this.deviceType = '00';
    this.macAddress = '';
    this.isV109 = false;
    clearConnectedMacAddress();
  }

  // ==================== Private Methods ====================

  /** 对齐 iOS configDate */
  private configDate(): Promise<boolean> {
    const timestamp = Math.floor(Date.now() / 1000);
    return new Promise(resolve => {
      MKMTInterfaceConfig.configDeviceTime(
        timestamp,
        () => resolve(true),
        () => resolve(false),
      );
    });
  }

  /** 对齐 iOS readFirmware */
  private readFirmware(): Promise<string> {
    return new Promise((resolve) => {
      MKMTInterface.read_firmware(
        (data) => {
          const result = data.result as {firmware?: string} | undefined;
          resolve(result?.firmware ?? '');
        },
        () => resolve(''),
      );
    });
  }

  /** 对齐 iOS 解析固件版本，判断是否 >= V1.0.9 */
  private parseIsV109(firmware: string): boolean {
    if (!firmware) {
      return false;
    }
    // 移除 V 和 v，移除 .
    let cleaned = firmware.replace(/[Vv.]/g, '');
    // 提取数字部分
    const match = cleaned.match(/^(\d+)/);
    if (!match) {
      return false;
    }
    const versionNum = parseInt(match[1], 10);
    return !isNaN(versionNum) && versionNum >= 109;
  }
}

export default MKMTConnectModel;