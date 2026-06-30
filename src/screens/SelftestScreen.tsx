import React, {useCallback, useState} from 'react';
import {Alert, StyleSheet, View} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import StackScreenLayout from '../components/StackScreenLayout';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import StatusDigitRowCell from '../components/cells/StatusDigitRowCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import ButtonNoteCell from '../components/cells/ButtonNoteCell';
import BatteryCycleInfoPanel from '../components/BatteryCycleInfoPanel';
import {
  readSelftest,
  selftestStatusDisplay,
  pcbaStatusDisplay,
  type SelftestState,
} from '../utils/selftestApi';
import {
  readBatteryConsumption,
  resetBatteryConsumption,
  type BatteryConsumptionState,
  type BatteryCycleInfo,
} from '../utils/batteryConsumptionApi';
import {apiErrorMessage, waitForBleReady, waitForBleIdle} from '../utils/mkmtApi';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Selftest'>;

// 对齐 iOS MKMTSelftestModel 默认值
const DEFAULT_STATE: SelftestState = {
  gps: '0',
  acceData: '0',
  flash: '0',
  pcbaStatus: '0',
};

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

const EMPTY_BATTERY_STATE: BatteryConsumptionState = {
  currentInfo: EMPTY_BATTERY,
  lastInfo: EMPTY_BATTERY,
  allInfo: EMPTY_BATTERY,
};

const SelftestScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);
  const [state, setState] = useState<SelftestState>(DEFAULT_STATE);
  const [batteryState, setBatteryState] = useState<BatteryConsumptionState>(EMPTY_BATTERY_STATE);

  const loadData = useCallback(async (cancelled: () => boolean) => {
    setLoading(true);
    try {
      if (!(await waitForBleReady())) {
        if (!cancelled()) {
          showToast('The current connection device is in disconnect');
        }
        return;
      }
      // 1. 读取 Selftest 状态
      const data = await readSelftest();
      if (!cancelled()) {
        setState(data);
      }
      // 2. 读取 Battery 数据
      const batteryData = await readBatteryConsumption();
      if (!cancelled()) {
        setBatteryState(batteryData);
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
      loadData(() => cancelled);
      return () => {
        cancelled = true;
      };
    }, [loadData]),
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
              // 重新读取电池数据
              const batteryData = await readBatteryConsumption();
              setBatteryState(batteryData);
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
      title="Selftest Interface"
      onBack={() => navigation.goBack()}
      loading={busy}
      loadingText="Reading...">
      <KeyboardFormScrollView style={styles.scroll}>
        {/* Section 0: Selftest Status */}
        <SectionSpacer />
        <View style={styles.group}>
          <StatusDigitRowCell
            label="Selftest Status:"
            activeDigits={selftestStatusDisplay(
              state.gps,
              state.acceData,
              state.flash,
            )}
          />
        </View>

        {/* Section 1: PCBA Status */}
        <SectionSpacer />
        <View style={styles.group}>
          <StatusDigitRowCell
            label="PCBA Status:"
            activeDigits={pcbaStatusDisplay(state.pcbaStatus)}
            digitRange={[0, 1, 2]}
          />
        </View>

        {/* Section 2: Battery Information */}
        <SectionSpacer />
        <BatteryCycleInfoPanel
          title="Battery Information:"
          info={batteryState.currentInfo}
        />

        {/* Section 3: Battery Reset */}
        <SectionSpacer />
        <View style={styles.group}>
          <ButtonNoteCell
            label="Battery Reset"
            buttonTitle="Reset"
            note='*After replace with the new battery, need to click "Reset", otherwise the low power prompt will be unnormal.'
            onPress={onBatteryReset}
            disabled={busy}
          />
        </View>
        <View style={styles.bottom} />
      </KeyboardFormScrollView>
    </StackScreenLayout>
  );
};

const styles = StyleSheet.create({
  scroll: {flex: 1},
  group: {backgroundColor: '#fff'},
  bottom: {height: 24},
});

export default SelftestScreen;