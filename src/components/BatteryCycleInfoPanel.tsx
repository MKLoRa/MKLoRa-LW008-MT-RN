import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import type {BatteryCycleInfo} from '../utils/batteryConsumptionApi';
import {
  formatBatteryPowerMah,
  formatCount,
  formatPowerConsumption,
  formatTime,
  formatWorkTimes,
} from '../utils/batteryConsumptionApi';

interface Props {
  title: string;
  info: BatteryCycleInfo;
}

const BatteryCycleInfoPanel: React.FC<Props> = ({title, info}) => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.content}>
        <Text style={styles.valueText}>
          Work Times: {formatWorkTimes(info.workTimes)}
        </Text>
        <Text style={styles.valueText}>
          Adv Count: {formatCount(info.advCount)}
        </Text>
        <Text style={styles.valueText}>
          Axis Wakeup Times: {formatTime(info.axisWakeupTimes)}
        </Text>
        <Text style={styles.valueText}>
          BLE Scan Time: {formatTime(info.bleScanTime)}
        </Text>
        <Text style={styles.valueText}>
          WIFI Scan Time: {formatTime(info.wifiScanTime)}
        </Text>
        <Text style={styles.valueText}>
          GPS(L76C) Position Time: {formatTime(info.gpsL76PositionTime)}
        </Text>
        <Text style={styles.valueText}>
          GPS(LR1110) Position Time: {formatTime(info.gpsLR1110PositionTime)}
        </Text>
        <Text style={styles.valueText}>
          Stationary Total Time: {formatTime(info.stationaryTotalTime)}
        </Text>
        <Text style={styles.valueText}>
          Motion Position Time: {formatTime(info.motionPositionTime)}
        </Text>
        <Text style={styles.valueText}>
          LoRa Send Count: {formatCount(info.loraSendCount)}
        </Text>
        <Text style={styles.valueText}>
          LoRa Power Consumption: {formatPowerConsumption(info.loraPowerConsumption)}
        </Text>
        <Text style={styles.valueText}>
          Battery Power: {formatBatteryPowerMah(info.batteryPower)}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    paddingVertical: 10,
    paddingHorizontal: 15,
  },
  title: {
    fontSize: 15,
    color: '#333',
    fontWeight: '500',
    marginBottom: 10,
  },
  content: {
    paddingLeft: 0,
  },
  valueText: {
    fontSize: 13,
    color: '#333',
    marginVertical: 2,
  },
});

export default BatteryCycleInfoPanel;