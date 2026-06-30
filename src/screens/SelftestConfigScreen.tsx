import React, {useCallback, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import StackScreenLayout from '../components/StackScreenLayout';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import TextFieldCell from '../components/cells/TextFieldCell';
import PickerButtonCell from '../components/cells/PickerButtonCell';
import StatusDigitRowCell from '../components/cells/StatusDigitRowCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import OptionPickerModal from '../components/OptionPickerModal';
import {
  readSelftest,
  readSelftestConfig,
  configSelftestConfig,
  selftestStatusDisplay,
  pcbaStatusDisplay,
  type SelftestState,
} from '../utils/selftestApi';
import {
  type SelftestConfigState,
  DEFAULT_SELFTEST_CONFIG,
  VOLTAGE_THRESHOLD_OPTIONS,
  voltageThresholdLabel,
  validateSelftestParams,
  SAVE_VALIDATION_MSG_SELFTEST,
} from '../utils/selftestModel';
import {apiErrorMessage, waitForBleReady, waitForBleIdle} from '../utils/mkmtApi';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';
import {filterDigits} from '../utils/connectionSettingsModel';

type Nav = NativeStackNavigationProp<RootStackParamList, 'SelftestConfig'>;
type PickerState = {
  title: string;
  options: readonly string[];
  selectedIndex: number;
  onSelect: (index: number) => void;
};

const DEFAULT_STATE: SelftestState = {
  gps: '0',
  acceData: '0',
  flash: '0',
  pcbaStatus: '0',
};

const SelftestConfigScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dataReady, setDataReady] = useState(false);
  const [statusState, setStatusState] = useState<SelftestState>(DEFAULT_STATE);
  const [configState, setConfigState] = useState<SelftestConfigState>(DEFAULT_SELFTEST_CONFIG);
  const [picker, setPicker] = useState<PickerState | null>(null);

  const setPartial = useCallback(
    (patch: Partial<SelftestConfigState>) => {
      setConfigState(prev => ({...prev, ...patch}));
    },
    [],
  );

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
      // 1. 读取 Selftest 状态
      const statusData = await readSelftest();
      if (!cancelled()) {
        setStatusState(statusData);
      }
      // 2. 读取 Config 参数
      const configData = await readSelftestConfig();
      if (!cancelled()) {
        setConfigState(configData);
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

  const onSave = async () => {
    if (!dataReady || loading) {
      showToast('Reading device settings, please wait...');
      return;
    }
    if (!validateSelftestParams(configState)) {
      showToast(SAVE_VALIDATION_MSG_SELFTEST);
      return;
    }
    setSaving(true);
    try {
      if (!(await waitForBleReady())) {
        showToast('The current connection device is in disconnect');
        return;
      }
      await waitForBleIdle();
      await configSelftestConfig(configState);
      showToast('Success');
      setPicker(null);
    } catch (e) {
      showToast(apiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const busy = loading || saving;

  const openPicker = (
    title: string,
    options: readonly string[],
    selectedIndex: number,
    onSelect: (index: number) => void,
  ) => {
    setPicker({title, options, selectedIndex, onSelect});
  };

  return (
    <StackScreenLayout
      title="Selftest Interface"
      onBack={() => navigation.goBack()}
      onSave={onSave}
      saveDisabled={!dataReady || busy}
      loading={busy}
      loadingText={saving ? 'Config...' : 'Reading...'}>
      <KeyboardFormScrollView style={styles.scroll}>
        {/* Section 0: Selftest Status */}
        <SectionSpacer />
        <View style={styles.group}>
          <StatusDigitRowCell
            label="Selftest Status:"
            activeDigits={selftestStatusDisplay(
              statusState.gps,
              statusState.acceData,
              statusState.flash,
            )}
          />
        </View>

        {/* Section 1: PCBA Status */}
        <SectionSpacer />
        <View style={styles.group}>
          <StatusDigitRowCell
            label="PCBA Status:"
            activeDigits={pcbaStatusDisplay(statusState.pcbaStatus)}
            digitRange={[0, 1, 2]}
          />
        </View>

        {/* Section 2: Condition 1 Voltage Threshold (LoRa) */}
        <SectionSpacer />
        <View style={styles.group}>
          <PickerButtonCell
            label="Condition 1 Voltage Threshold"
            value={voltageThresholdLabel(configState.voltageThreshold1)}
            onPress={() =>
              openPicker(
                'Condition 1 Voltage Threshold',
                VOLTAGE_THRESHOLD_OPTIONS,
                configState.voltageThreshold1,
                idx => setPartial({voltageThreshold1: idx}),
              )
            }
          />
        </View>

        {/* Section 3: Min. Sample Interval & Sample Times (LoRa) */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextFieldCell
            label="Min. Sample Interval"
            value={configState.sampleInterval1}
            placeholder="1~1440"
            unit="Mins"
            maxLength={4}
            keyboardType="number-pad"
            inputFilter="decimal"
            onChangeText={t => setPartial({sampleInterval1: filterDigits(t, 4)})}
          />
          <View style={styles.line} />
          <TextFieldCell
            label="Sample Times"
            value={configState.sampleTimes1}
            placeholder="1~100"
            unit="Times"
            maxLength={3}
            keyboardType="number-pad"
            inputFilter="decimal"
            onChangeText={t => setPartial({sampleTimes1: filterDigits(t, 3)})}
          />
        </View>

        {/* Section 4: Condition 2 Voltage Threshold (GPS) */}
        <SectionSpacer />
        <View style={styles.group}>
          <PickerButtonCell
            label="Condition 2 Voltage Threshold"
            value={voltageThresholdLabel(configState.voltageThreshold2)}
            onPress={() =>
              openPicker(
                'Condition 2 Voltage Threshold',
                VOLTAGE_THRESHOLD_OPTIONS,
                configState.voltageThreshold2,
                idx => setPartial({voltageThreshold2: idx}),
              )
            }
          />
        </View>

        {/* Section 5: Min. Sample Interval & Sample Times (GPS) */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextFieldCell
            label="Min. Sample Interval"
            value={configState.sampleInterval2}
            placeholder="1~1440"
            unit="Mins"
            maxLength={4}
            keyboardType="number-pad"
            inputFilter="decimal"
            onChangeText={t => setPartial({sampleInterval2: filterDigits(t, 4)})}
          />
          <View style={styles.line} />
          <TextFieldCell
            label="Sample Times"
            value={configState.sampleTimes2}
            placeholder="1~100"
            unit="Times"
            maxLength={3}
            keyboardType="number-pad"
            inputFilter="decimal"
            onChangeText={t => setPartial({sampleTimes2: filterDigits(t, 3)})}
          />
        </View>
        <View style={styles.bottom} />
      </KeyboardFormScrollView>

      {picker ? (
        <OptionPickerModal
          visible
          title={picker.title}
          options={[...picker.options]}
          selectedIndex={picker.selectedIndex}
          onSelect={index => {
            picker.onSelect(index);
            setPicker(null);
          }}
          onDismiss={() => setPicker(null)}
        />
      ) : null}
    </StackScreenLayout>
  );
};

const styles = StyleSheet.create({
  scroll: {flex: 1},
  group: {backgroundColor: '#fff'},
  line: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#e8e8e8',
    marginLeft: 15,
  },
  bottom: {height: 24},
});

export default SelftestConfigScreen;