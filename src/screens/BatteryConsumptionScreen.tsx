import React, {useCallback, useState} from 'react';
import {Alert, StyleSheet, View} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import StackScreenLayout from '../components/StackScreenLayout';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import BatteryCycleInfoPanel from '../components/BatteryCycleInfoPanel';
import ButtonNoteCell from '../components/cells/ButtonNoteCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import {
  readBatteryConsumption,
  resetBatteryConsumption,
  type BatteryConsumptionState,
  type BatteryCycleInfo,
} from '../utils/batteryConsumptionApi';
import {apiErrorMessage, waitForBleReady, waitForBleIdle} from '../utils/mkmtApi';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList>;

// 对齐 iOS 空数据
const EMPTY_BATTERY: BatteryCycleInfo = {
  workTimes: '',
  advCount: '',
  axisWakeupTimes: '',
  bleScanTime: '',
  wifiScanTime: '',
  gpsL76PositionTime: '',
  gpsLR1110PositionTime: '',
  stationaryTotalTime: '',
  motionPositionTime: '',
  loraSendCount: '',
  loraPowerConsumption: '',
  batteryPower: '',
};

const EMPTY: BatteryConsumptionState = {
  currentInfo: EMPTY_BATTERY,
  lastInfo: EMPTY_BATTERY,
  allInfo: EMPTY_BATTERY,
};

const BatteryConsumptionScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);
  const [dataReady, setDataReady] = useState(false);
  const [state, setState] = useState<BatteryConsumptionState>(EMPTY);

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
      const data = await readBatteryConsumption();
      if (!cancelled()) {
        setState(data);
        setDataReady(true);
      }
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

  const onBatteryReset = () => {
    Alert.alert(
      'Warning!',
      'Are you sure to reset battery?',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'OK',
          onPress: async () => {
            setResetting(true);
            try {
              if (!(await waitForBleReady())) {
                showToast('The current connection device is in disconnect');
                setResetting(false);
                return;
              }
              await waitForBleIdle();
              await resetBatteryConsumption();
              // 对齐 iOS: 清除数据后重新加载
              setState(EMPTY);
              await readData(() => false);
              showToast('Success');
            } catch (e) {
              showToast(apiErrorMessage(e));
            } finally {
              setResetting(false);
            }
          },
        },
      ],
    );
  };

  const busy = loading || resetting;

  return (
    <StackScreenLayout
      title="Battery Consumption Information"
      onBack={() => navigation.goBack()}
      loading={busy}
      loadingText={resetting ? 'Setting...' : 'Reading...'}>
      <KeyboardFormScrollView style={styles.scroll}>
        <SectionSpacer />
        {/* 对齐 iOS section0: Current Cycle Battery Information */}
        <BatteryCycleInfoPanel
          title="Current Cycle Battery Information:"
          info={state.currentInfo}
        />
        <SectionSpacer />
        {/* 对齐 iOS section1: Battery Reset */}
        <ButtonNoteCell
          label="Battery Reset"
          buttonTitle="Reset"
          note='*After replace with the new battery, need to click "Reset", otherwise the low power prompt will be unnormal.'
          onPress={onBatteryReset}
          disabled={busy}
        />
        <SectionSpacer />
        {/* 对齐 iOS section2: All Cycles Battery Information */}
        <BatteryCycleInfoPanel
          title="All Cycles Battery Information:"
          info={state.allInfo}
        />
        <SectionSpacer />
        {/* 对齐 iOS section3: Last Cycle Battery Information */}
        <BatteryCycleInfoPanel
          title="Last Cycle Battery Information:"
          info={state.lastInfo}
        />
        <View style={styles.bottom} />
      </KeyboardFormScrollView>
    </StackScreenLayout>
  );
};

const styles = StyleSheet.create({
  scroll: {flex: 1},
  bottom: {height: 24},
});

export default BatteryConsumptionScreen;