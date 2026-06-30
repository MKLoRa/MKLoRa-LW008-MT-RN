import React from 'react';
import {StyleSheet, Text, View} from 'react-native';

interface Props {
  label: string;
  /** 
   * 数字位显示映射
   * 对于 Selftest Status: 显示 0,1,2,3（最多4个数字）
   * 对于 PCBA Status: 显示 0,1,2（最多3个数字）
   * key: 数字值, value: 显示字符（通常是数字字符串）
   */
  activeDigits: Record<number, string>;
  /** 
   * 显示的数字范围
   * Selftest: [0,1,2,3,4,5,6,7] (8位)
   * PCBA: [0,1,2] (3位)
   */
  digitRange?: number[];
}

/** 
 * 对齐 iOS MKMTSelftestCell / MKMTPCBAStatusCell 数字高亮行
 * 
 * iOS MKMTSelftestCell 布局:
 * 第一行: "Selftest Status:" + value0 (紧挨着)
 * 第二行: value1, value2, value3, value4, value5, value6, value7 (水平排列)
 * 
 * iOS MKMTPCBAStatusCell 布局:
 * 一行: "PCBA Status:" + value0, value1, value2 (水平排列)
 */
const StatusDigitRowCell: React.FC<Props> = ({
  label,
  activeDigits,
  digitRange = [0, 1, 2, 3, 4, 5, 6, 7],
}) => {
  // 判断是否是 PCBA Status（只有3个数字）
  const isPcba = digitRange.length === 3;
  
  // 获取第一个显示的值（用于第一行紧挨着 label 显示）
  const firstDigit = digitRange.length > 0 ? digitRange[0] : 0;
  const firstValue = activeDigits[firstDigit] ?? '';
  
  // 剩余的数字（从第二个开始）
  const restDigits = digitRange.slice(1);

  return (
    <View style={[styles.row, isPcba && styles.rowPcba]}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.content}>
        {/* 第一行: label 右侧显示第一个值 */}
        <View style={styles.firstRow}>
          <Text style={styles.firstDigit}>{firstValue}</Text>
        </View>
        {/* 第二行: 显示剩余的数字位 */}
        {restDigits.length > 0 && (
          <View style={styles.digitsRow}>
            {restDigits.map(i => (
              <Text key={i} style={styles.digit}>
                {activeDigits[i] ?? ''}
              </Text>
            ))}
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    minHeight: 60,
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  rowPcba: {
    minHeight: 44,
    alignItems: 'center',
  },
  label: {
    fontSize: 15,
    color: '#333',
    width: 120,
    paddingTop: 2,
  },
  content: {
    flex: 1,
    flexDirection: 'column',
  },
  firstRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 20,
  },
  firstDigit: {
    fontSize: 13,
    color: '#333',
    width: 24,
    textAlign: 'center',
  },
  digitsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
    gap: 15,
  },
  digit: {
    fontSize: 13,
    color: '#333',
    width: 24,
    textAlign: 'center',
  },
});

export default StatusDigitRowCell;