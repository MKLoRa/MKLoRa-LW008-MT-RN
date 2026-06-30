import React, {useCallback, useState} from 'react';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {StyleSheet, Text, View} from 'react-native';
import StackScreenLayout from '../components/StackScreenLayout';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import TextSwitchCell from '../components/cells/TextSwitchCell';
import TextFieldCell from '../components/cells/TextFieldCell';
import PickerButtonCell from '../components/cells/PickerButtonCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import OptionPickerModal from '../components/OptionPickerModal';
import {
  readMotionMode,
  configMotionMode,
  apiErrorMessage,
  waitForBleReady,
  waitForBleIdle,
} from '../utils/mkmtApi';
import {
  type MotionModeState,
  DEFAULT_MOTION_MODE,
  POSITIONING_STRATEGY_IN_TRIP_OPTIONS,
  positioningStrategyInTripLabel,
  validateMotionMode,
  SAVE_VALIDATION_MSG,
} from '../utils/deviceModeModel';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';
import {filterDigits} from '../utils/connectionSettingsModel';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type PickerState = {
  title: string;
  options: readonly string[];
  selectedIndex: number;
  onSelect: (i: number) => void;
};

const MotionModeScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dataReady, setDataReady] = useState(false);
  const [state, setState] = useState<MotionModeState>(DEFAULT_MOTION_MODE);
  const [picker, setPicker] = useState<PickerState | null>(null);

  const setPartial = useCallback(
    (patch: Partial<MotionModeState>) => {
      setState(prev => ({...prev, ...patch}));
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
      const data = await readMotionMode();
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

  const onSave = async () => {
    if (!dataReady || loading) {
      showToast('Reading device settings, please wait...');
      return;
    }
    if (!validateMotionMode(state)) {
      showToast(SAVE_VALIDATION_MSG);
      return;
    }
    setSaving(true);
    try {
      if (!(await waitForBleReady())) {
        showToast('The current connection device is in disconnect');
        return;
      }
      await waitForBleIdle();
      await configMotionMode(state);
      showToast('Success');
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
    onSelect: (i: number) => void,
  ) => {
    setPicker({title, options, selectedIndex, onSelect});
  };

  const SectionTitle: React.FC<{title: string}> = ({title}) => (
    <Text style={styles.section}>{title}</Text>
  );

  return (
    <StackScreenLayout
      title="Motion Mode"
      onBack={() => navigation.goBack()}
      onSave={onSave}
      saveDisabled={!dataReady || busy}
      loading={busy}
      loadingText={saving ? 'Config...' : 'Reading...'}>
      <KeyboardFormScrollView style={styles.scroll}>
        {/* Section 0: Fix On Start */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextSwitchCell
            label="Fix On Start"
            value={state.fixOnStart}
            onValueChange={v => setPartial({fixOnStart: v})}
          />
        </View>

        {/* Section 1: Number Of Fix On Start */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextFieldCell
            label="Number Of Fix On Start"
            value={state.numberOfFixOnStart}
            placeholder="1~255"
            maxLength={3}
            keyboardType="number-pad"
            inputFilter="decimal"
            onChangeText={t => setPartial({numberOfFixOnStart: filterDigits(t, 3)})}
          />
        </View>

        {/* Section 2: Pos-Strategy On Start */}
        <SectionSpacer />
        <View style={styles.group}>
          <PickerButtonCell
            label="Pos-Strategy On Start"
            value={positioningStrategyInTripLabel(state.posStrategyOnStart)}
            onPress={() =>
              openPicker(
                'Pos-Strategy On Start',
                POSITIONING_STRATEGY_IN_TRIP_OPTIONS,
                state.posStrategyOnStart,
                i => setPartial({posStrategyOnStart: i}),
              )
            }
          />
        </View>

        {/* Section 3: Fix In Trip */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextSwitchCell
            label="Fix In Trip"
            value={state.fixInTrip}
            onValueChange={v => setPartial({fixInTrip: v})}
          />
        </View>

        {/* Section 4: Report Interval In Trip */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextFieldCell
            label="Report Interval In Trip"
            value={state.reportIntervalInTrip}
            placeholder="10~86400"
            unit="s"
            maxLength={5}
            keyboardType="number-pad"
            inputFilter="decimal"
            onChangeText={t => setPartial({reportIntervalInTrip: filterDigits(t, 5)})}
          />
        </View>

        {/* Section 5: Pos-Strategy In Trip */}
        <SectionSpacer />
        <View style={styles.group}>
          <PickerButtonCell
            label="Pos-Strategy In Trip"
            value={positioningStrategyInTripLabel(state.posStrategyInTrip)}
            onPress={() =>
              openPicker(
                'Pos-Strategy In Trip',
                POSITIONING_STRATEGY_IN_TRIP_OPTIONS,
                state.posStrategyInTrip,
                i => setPartial({posStrategyInTrip: i}),
              )
            }
          />
        </View>

        {/* Section 6: Fix On End */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextSwitchCell
            label="Fix On End"
            value={state.fixOnEnd}
            onValueChange={v => setPartial({fixOnEnd: v})}
          />
        </View>

        {/* Section 7: Trip End Timeout, Number Of Fix On End, Report Interval On End */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextFieldCell
            label="Trip End Timeout"
            value={state.tripEndTimeout}
            placeholder="3~180"
            unit="x10s"
            maxLength={3}
            keyboardType="number-pad"
            inputFilter="decimal"
            onChangeText={t => setPartial({tripEndTimeout: filterDigits(t, 3)})}
          />
          <View style={styles.line} />
          <TextFieldCell
            label="Number Of Fix On End"
            value={state.numberOfFixOnEnd}
            placeholder="1~255"
            maxLength={3}
            keyboardType="number-pad"
            inputFilter="decimal"
            onChangeText={t => setPartial({numberOfFixOnEnd: filterDigits(t, 3)})}
          />
          <View style={styles.line} />
          <TextFieldCell
            label="Report Interval On End"
            value={state.reportIntervalOnEnd}
            placeholder="10~300"
            unit="s"
            maxLength={3}
            keyboardType="number-pad"
            inputFilter="decimal"
            onChangeText={t => setPartial({reportIntervalOnEnd: filterDigits(t, 3)})}
          />
        </View>

        {/* Section 8: Pos-Strategy On End */}
        <SectionSpacer />
        <View style={styles.group}>
          <PickerButtonCell
            label="Pos-Strategy On End"
            value={positioningStrategyInTripLabel(state.posStrategyOnEnd)}
            onPress={() =>
              openPicker(
                'Pos-Strategy On End',
                POSITIONING_STRATEGY_IN_TRIP_OPTIONS,
                state.posStrategyOnEnd,
                i => setPartial({posStrategyOnEnd: i}),
              )
            }
          />
        </View>

        {/* Section 9: Notify Events */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextSwitchCell
            label="Notify Event On Start"
            value={state.notifyEventOnStart}
            onValueChange={v => setPartial({notifyEventOnStart: v})}
          />
          <View style={styles.line} />
          <TextSwitchCell
            label="Notify Event In Trip"
            value={state.notifyEventInTrip}
            onValueChange={v => setPartial({notifyEventInTrip: v})}
          />
          <View style={styles.line} />
          <TextSwitchCell
            label="Notify Event On End"
            value={state.notifyEventOnEnd}
            onValueChange={v => setPartial({notifyEventOnEnd: v})}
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
          onSelect={i => {
            picker.onSelect(i);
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
  section: {
    fontSize: 13,
    color: '#999',
    paddingHorizontal: 15,
    paddingTop: 12,
    paddingBottom: 4,
    backgroundColor: '#f5f5f5',
  },
  line: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#e8e8e8',
    marginLeft: 15,
  },
  bottom: {height: 24},
});

export default MotionModeScreen;