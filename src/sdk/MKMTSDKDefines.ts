/**
 * MKMTSDKDefines — enums and types from iOS MKMTSDKNormalDefines.h
 */

// ==================== 中央管理器状态 ====================
export enum CentralConnectStatus {
  Unknow = 0,
  Connecting = 1,
  Connected = 2,
  ConnectedFailed = 3,
  Disconnect = 4,
}

export enum CentralManagerStatus {
  Unable = 0,
  Enable = 1,
}

// ==================== 设备模式 ====================
export enum DeviceMode {
  Standby = 0,
  Timing = 1,
  Periodic = 2,
  Motion = 3,
}

// ==================== 低电提示 ====================
export enum LowPowerPrompt {
  FivePercent = 0,
  TenPercent = 1,
}

// ==================== 定位策略 ====================
export enum PositioningStrategy {
  WiFi = 0,
  BLE = 1,
  GPS = 2,
  WiFiAndGps = 3,
  BleAndGps = 4,
  WiFiAndBle = 5,
  WiFiAndBleAndGps = 6,
}

// ==================== 过滤关系 ====================
export enum FilterRelationship {
  Null = 0,
  Mac = 1,
  AdvName = 2,
  RawData = 3,
  AdvNameAndRawData = 4,
  MacAndAdvNameAndRawData = 5,
  AdvNameOrRawData = 6,
}

// ==================== 过滤 TLM 版本 ====================
export enum FilterByTLMVersion {
  Null = 0,   // Do not filter data.
  V0 = 1,     // Unencrypted TLM data.
  V1 = 2,     // Encrypted TLM data.
}

// ==================== 过滤 Other 关系 ====================
export enum FilterByOther {
  A = 0,       // Filter by A condition.
  AB = 1,      // Filter by A & B condition.
  AOrB = 2,    // Filter by A | B condition.
  ABC = 3,     // Filter by A & B & C condition.
  ABOrC = 4,   // Filter by (A & B) | C condition.
  AOrBOrC = 5, // Filter by A | B | C condition.
}

// ==================== 数据格式 ====================
export enum DataFormat {
  DAS = 0,
  Customer = 1,
}

// ==================== 定位系统 ====================
export enum PositioningSystem {
  GPS = 0,
  Beidou = 1,
  GPSAndBeidou = 2,
}

// ==================== PHY 模式 ====================
export enum PHYMode {
  BLE4 = 0,        // 1M PHY (BLE 4.x)
  BLE5 = 1,        // 1M PHY (BLE 5)
  BLE4AndBLE5 = 2, // 1M PHY (BLE 4.x + BLE 5)
  CodedBLE5 = 3,   // Coded PHY (BLE 5)
}

// ==================== LoRaWAN 频段 ====================
export enum LoRaWanRegion {
  AS923 = 0,
  AU915 = 1,
  CN470 = 2,
  CN779 = 3,
  EU433 = 4,
  EU868 = 5,
  KR920 = 6,
  IN865 = 7,
  US915 = 8,
  RU864 = 9,
}

// ==================== LoRaWAN 入网模式 ====================
export enum LoRaWanModem {
  ABP = 0,
  OTAA = 1,
}

// ==================== LoRaWAN 消息类型 ====================
export enum MessageType {
  Unconfirm = 0,   // Non-acknowledgement frame.
  Confirm = 1,     // Confirm the frame.
}

// ==================== Tx Power ====================
export enum TxPower {
  Neg40dBm = 0,   // RadioTxPower:-40dBm
  Neg20dBm = 1,   // -20dBm
  Neg16dBm = 2,   // -16dBm
  Neg12dBm = 3,   // -12dBm
  Neg8dBm = 4,    // -8dBm
  Neg4dBm = 5,    // -4dBm
  dBm0 = 6,       // 0dBm
  dBm2 = 7,       // 2dBm
  dBm3 = 8,       // 3dBm
  dBm4 = 9,       // 4dBm
  dBm5 = 10,      // 5dBm
  dBm6 = 11,      // 6dBm
  dBm7 = 12,      // 7dBm
  dBm8 = 13,      // 8dBm
}

// ==================== 蓝牙修复机制 ====================
export enum BluetoothFixMechanism {
  TimePriority = 0,
  RssiPriority = 1,
}

// ==================== BLE 协议常量 ====================
export const PROTOCOL = {
  HEAD_SINGLE: 0xed,
  HEAD_PACKET: 0xee,
  FLAG_READ: 0x00,
  FLAG_WRITE: 0x01,
  FLAG_NOTIFY: 0x02,
  MAX_DATA_LEN_IOS: 177,
  MAX_DATA_LEN: 239,
  SERVICE_CUSTOM: 'AA00',
  CHAR_PASSWORD: 'AA00',      // 密码特征
  CHAR_DISCONNECT: 'AA01',    // 断开类型特征
  CHAR_CUSTOM: 'AA02',        // 自定义特征（主要数据传输）
  CHAR_STORAGE: 'AA03',       // 存储数据特征
  CHAR_LOG: 'AA05',           // 日志特征
  // 设备信息服务 (0x180A)
  SERVICE_DEVICE_INFO: '180A',
  CHAR_MANUFACTURER: '2A29',  // 制造商
  CHAR_MODEL: '2A24',         // 设备型号
  CHAR_HARDWARE: '2A27',      // 硬件版本
  CHAR_SOFTWARE: '2A28',      // 软件版本
  CHAR_FIRMWARE: '2A26',      // 固件版本
  /** 广播 Service Data UUID（2 字节 0xAA09） */
  ADV_UUID: 'AA09',
  SCAN_SERVICE_UUIDS: ['AA09'] as const,
  DEFAULT_PASSWORD: 'Moko4321',
  SUPER_PASSWORD: 'MOKOMOKO',
} as const;

// ==================== 协议接口 ====================

/** 对齐 iOS mk_mt_indicatorSettingsProtocol */
export interface IndicatorSettingsProtocol {
  LowPower: boolean;
  NetworkCheck: boolean;
  InFix: boolean;
  FixSuccessful: boolean;
  FailToFix: boolean;
}

export interface TimingTimePoint {
  hour: number;       // 0~23
  minuteGear: number; // 0:00  1:15  2:30  3:45
}

/** 对齐 iOS mk_mt_motionModeEventsProtocol */
export interface MotionModeEventsProtocol {
  notifyEventOnStart: boolean;
  fixOnStart: boolean;
  notifyEventInTrip: boolean;
  fixInTrip: boolean;
  notifyEventOnEnd: boolean;
  fixOnEnd: boolean;
}

/** 对齐 iOS mk_mt_BLEFilterRawData */
export interface BLEFilterRawData {
  dataType: string;   // 1 byte of hexadecimal data
  minIndex: number;   // Data location to start filtering.
  maxIndex: number;   // Data location to end filtering.
  rawData: string;    // The currently filtered content.
}

// ==================== 扫描设备模型 ====================
export interface ScannedDeviceModel {
  id: string;
  rssi: number;
  deviceName: string;
  deviceType: string;     // @"00":LR1110  @"10":L76
  txPower: string;        // dBm
  deviceState: string;    // 0 (Standby), 1 (Timing), 2 (Periodic), 3 (Motion)
  lowPower: boolean;      // Whether the device is in a low battery state.
  needPassword: boolean;
  idle: boolean;          // Whether the device is idle.
  move: boolean;          // Whether there is any movement from the last lora payload to the current broadcast moment.
  macAddress: string;
  connectable: boolean;
}