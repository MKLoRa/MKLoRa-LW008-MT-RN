import React, {useCallback, useState} from 'react';
import {Alert, StyleSheet, View} from 'react-native';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import TabScreenLayout from '../components/TabScreenLayout';
import NormalTextCell from '../components/cells/NormalTextCell';
import TextSwitchCell from '../components/cells/TextSwitchCell';
import PickerButtonCell from '../components/cells/PickerButtonCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import OptionPickerModal from '../components/OptionPickerModal';
import {useTabBackToScan} from '../hooks/useTabBackToScan';
import {TIME_ZONE_LIST} from '../constants/timeZones';
import {
  mkmuRead,
  mkmuConfig,
  apiErrorMessage,
  waitForBleReady,
  waitForBleIdle,
} from '../utils/mkmtApi';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList>;

/** 对齐 iOS MKMTDeviceSettingController / MKMTDeviceSettingModel */
const DeviceSettingScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const onBack = useTabBackToScan();
  const [loading, setLoading] = useState(true);
  const [dataReady, setDataReady] = useState(false);
  const [timeZone, setTimeZone] = useState(24); // 24 = UTC+00:00
  const [shutdownPayload, setShutdownPayload] = useState(false);
  const [lowPowerPayload, setLowPowerPayload] = useState(false);
  const [timezonePicker, setTimezonePicker] = useState(false);

  const readData = useCallback(async (cancelled: () => boolean) => {
    setLoading(true);
    setDataReady(false);
    try {
      if (!(await waitForBleReady())) {
        if (!cancelled()) {
          showToast('The current connection device is in disconnect');
        }
        return;
      }
      // 1. 读取 Time Zone
      const tzRes = await mkmuRead.timeZone();
      // iOS: timeZone = [returnData[@"result"][@"timeZone"] integerValue] + 24
      const tzValue = tzRes.timeZone != null ? Number(tzRes.timeZone) : 0;
      setTimeZone(tzValue + 24);

      // 2. 读取 Shutdown Payload
      const shutdownRes = await mkmuRead.shutdownPayloadStatus();
      setShutdownPayload(Boolean(shutdownRes.isOn));

      // 3. 读取 Low-power Payload
      const lpRes = await mkmuRead.lowPowerPayloadStatus();
      setLowPowerPayload(Boolean(lpRes.isOn));

      setDataReady(true);
    } catch (e) {
      if (!cancelled()) {
        showToast(apiErrorMessage(e));
      }
    } finally {
      if (!cancelled()) {
        setLoading(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      readData(() => cancelled);
      return () => {
        cancelled = true;
      };
    }, [readData]),
  );

  const saveData = async () => {
    if (!dataReady || loading) {
      showToast('Reading device settings, please wait...');
      return;
    }
    setLoading(true);
    try {
      if (!(await waitForBleReady())) {
        showToast('The current connection device is in disconnect');
        return;
      }
      await waitForBleIdle();

      // 1. 配置 Time Zone
      await mkmuConfig.timeZone(timeZone - 24);

      // 2. 配置 Shutdown Payload
      await mkmuConfig.shutdownPayloadStatus(shutdownPayload);

      // 3. 配置 Low-power Payload
      await mkmuConfig.lowPowerPayloadStatus(lowPowerPayload);

      showToast('Success');
      setTimezonePicker(false);
    } catch (e) {
      showToast(apiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const handleFactoryReset = () => {
    Alert.alert(
      'Factory Reset',
      'After factory reset, all the data will be reseted to the factory values.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'OK',
          onPress: async () => {
            setLoading(true);
            try {
              await mkmuConfig.factoryReset();
              showToast('Factory reset successfully! Please reconnect the device.');
            } catch (e) {
              showToast(apiErrorMessage(e));
            } finally {
              setLoading(false);
            }
          },
        },
      ],
    );
  };

  const handlePowerOff = () => {
    Alert.alert(
      'Warning!',
      'Are you sure to turn off the device? Please make sure the device has a button to turn on!',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'OK',
          onPress: async () => {
            setLoading(true);
            try {
              await mkmuConfig.powerOff();
              showToast('Power off command sent');
            } catch (e) {
              showToast(apiErrorMessage(e));
            } finally {
              setLoading(false);
            }
          },
        },
      ],
    );
  };

  return (
    <TabScreenLayout
      title="Device Settings"
      onBack={onBack}
      onSave={saveData}
      loading={loading}>
      <KeyboardFormScrollView style={styles.scroll}>
        {/* Section 0: Local Data Sync */}
        <SectionSpacer />
        <View style={styles.group}>
          <NormalTextCell
            label="Local Data Sync"
            showArrow
            onPress={() => navigation.navigate('LocalDataSync')}
          />
        </View>

        {/* Section 1: Indicator Settings */}
        <SectionSpacer />
        <View style={styles.group}>
          <NormalTextCell
            label="Indicator Settings"
            showArrow
            onPress={() => navigation.navigate('IndicatorSettings')}
          />
        </View>

        {/* Section 2: Current Time Zone */}
        <SectionSpacer />
        <View style={styles.group}>
          <PickerButtonCell
            label="Current Time Zone"
            value={TIME_ZONE_LIST[timeZone] ?? TIME_ZONE_LIST[24]}
            onPress={() => setTimezonePicker(true)}
          />
        </View>

        {/* Section 3: Shutdown Payload & Low-power Payload */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextSwitchCell
            label="Shutdown Payload"
            value={shutdownPayload}
            onValueChange={setShutdownPayload}
          />
          <View style={styles.line} />
          <TextSwitchCell
            label="Low-power Payload"
            value={lowPowerPayload}
            onValueChange={setLowPowerPayload}
          />
        </View>

        {/* Section 4: Device Information */}
        <SectionSpacer />
        <View style={styles.group}>
          <NormalTextCell
            label="Device Information"
            showArrow
            onPress={() => navigation.navigate('DeviceInfo')}
          />
        </View>

        {/* Section 5: Factory Reset */}
        <SectionSpacer />
        <View style={styles.group}>
          <NormalTextCell
            label="Factory Reset"
            showArrow
            onPress={handleFactoryReset}
          />
        </View>

        {/* Section 6: Power Off (Switch) */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextSwitchCell
            label="Power Off"
            value={false}
            onValueChange={(isOn) => {
              if (isOn) {
                handlePowerOff();
              }
            }}
          />
        </View>
      </KeyboardFormScrollView>

      <OptionPickerModal
        visible={timezonePicker}
        title="Current Time Zone"
        options={TIME_ZONE_LIST}
        selectedIndex={timeZone}
        onSelect={setTimeZone}
        onDismiss={() => setTimezonePicker(false)}
      />
    </TabScreenLayout>
  );
};

const styles = StyleSheet.create({
  scroll: {flex: 1},
  group: {
    backgroundColor: '#fff',
  },
  line: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#e8e8e8',
    marginLeft: 15,
  },
});

export default DeviceSettingScreen;