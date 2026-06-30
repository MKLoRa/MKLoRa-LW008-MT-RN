import {ScannedDeviceModel} from '../sdk/MKMTSDKDefines';

export interface ScanListItem extends ScannedDeviceModel {
  scanTime: string;
  lastScanDate: number;
}
