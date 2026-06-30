import {getDecimalWithHex} from './BleHexUtils';
import type {SyncDataRow} from './syncDataStorage';

function formatSyncDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

/** 对齐 MKMTSynDataController parseSynData: */
export function parseSynDataPacket(content: string): SyncDataRow[] {
  // 对齐 iOS: content = [content substringFromIndex:10];
  // 去掉前 10 个字符 (5 个字节)，从 index 10 开始
  const payload = content.substring(10);
  const date = formatSyncDate(new Date());
  const rows: SyncDataRow[] = [];
  let index = 0;

  for (let i = 0; i < payload.length; i++) {
    if (index >= payload.length) {
      break;
    }
    // 读取子数据长度 (2 个十六进制字符 = 1 个字节)
    const subLen = getDecimalWithHex(payload, index, 2);
    index += 2;
    if (payload.length < index + subLen * 2) {
      break;
    }
    // 读取子数据
    const rawData = payload.substring(index, index + subLen * 2);
    index += subLen * 2;
    rows.push({date, rawData});
  }
  return rows;
}