import React, {useCallback, useState} from 'react';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {StyleSheet, View} from 'react-native';
import StackScreenLayout from '../components/StackScreenLayout';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import TextFieldCell from '../components/cells/TextFieldCell';
import PickerButtonCell from '../components/cells/PickerButtonCell';
import TextSwitchCell from '../components/cells/TextSwitchCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import OptionPickerModal from '../components/OptionPickerModal';
import {
  readLRGpsFixSettings,
  configLRGpsFixSettings,
  apiErrorMessage,
  waitForBleReady,
  waitForBleIdle,
} from '../utils/mkmtApi';
import {
  DEFAULT_LR_GPS_FIX,
  DATA_TYPE_OPTIONS,
  POSITIONING_SYSTEM_OPTIONS,
  validateLRGpsFix,
  SAVE_VALIDATION_MSG_LR_GPS,
  dataTypeLabel,
  positioningSystemLabel,
  type LRGpsFixState,
} from '../utils/gpsFixModel';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type PickerState = {
  title: string;
  options: readonly string[];
  selectedIndex: number;
  onSelect: (index: number) => void;
};

const LRGpsFixScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dataReady, setDataReady] = useState(false);
  const [state, setState] = useState<LRGpsFixState>(DEFAULT_LR_GPS_FIX);
  const [picker, setPicker] = useState<PickerState | null>(null);

  const setPartial = useCallback(
    (patch: Partial<LRGpsFixState>) => {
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
      const data = await readLRGpsFixSettings();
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
    if (!validateLRGpsFix(state)) {
      showToast(SAVE_VALIDATION_MSG_LR_GPS);
      return;
    }
    setSaving(true);
    try {
      if (!(await waitForBleReady())) {
        showToast('The current connection device is in disconnect');
        return;
      }
      await waitForBleIdle();
      await configLRGpsFixSettings(state);
      showToast('Success');
    } catch (e) {
      showToast(apiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const busy = loading || saving;

  const filterNumberWithNegative = (text: string) => {
    // 只允许数字和负号
    let cleaned = text.replace(/[^0-9-]/g, '');
    // 确保负号只在开头
    if (cleaned.includes('-')) {
      const parts = cleaned.split('-');
      if (parts.length > 2) {
        cleaned = '-' + parts.slice(1).join('');
      }
    }
    return cleaned;
  };

  return (
    <StackScreenLayout
      title="GPS Fix"
      onBack={() => navigation.goBack()}
      onSave={onSave}
      saveDisabled={!dataReady || busy}
      loading={busy}
      loadingText={saving ? 'Config...' : 'Reading...'}>
      <KeyboardFormScrollView style={styles.scroll}>
        {/* Section 0: Positioning Times & Statellite Threshold */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextFieldCell
            label="Positioning Times"
            value={state.timeout}
            placeholder="1 ~ 5"
            unit=" "
            maxLength={1}
            keyboardType="number-pad"
            inputFilter="decimal"
            onChangeText={t => setPartial({timeout: t})}
          />
          <View style={styles.line} />
          <TextFieldCell
            label="Statellite Threshold"
            value={state.threshold}
            placeholder="4 ~ 10"
            unit=" "
            maxLength={2}
            keyboardType="number-pad"
            inputFilter="decimal"
            onChangeText={t => setPartial({threshold: t})}
          />
        </View>

        {/* Section 1: GPS Data Type & Positioning System */}
        <SectionSpacer />
        <View style={styles.group}>
          <PickerButtonCell
            label="GPS Data Type"
            value={dataTypeLabel(state.dataType)}
            onPress={() =>
              setPicker({
                title: 'GPS Data Type',
                options: DATA_TYPE_OPTIONS,
                selectedIndex: state.dataType,
                onSelect: idx => setPartial({dataType: idx}),
              })
            }
          />
          <View style={styles.line} />
          <PickerButtonCell
            label="Positioning System"
            value={positioningSystemLabel(state.positionSystem)}
            onPress={() =>
              setPicker({
                title: 'Positioning System',
                options: POSITIONING_SYSTEM_OPTIONS,
                selectedIndex: state.positionSystem,
                onSelect: idx => setPartial({positionSystem: idx}),
              })
            }
          />
        </View>

        {/* Section 2: Autonomous Aiding Switch */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextSwitchCell
            label="Autonomous Aiding"
            value={state.aiding}
            onValueChange={v => setPartial({aiding: v})}
          />
        </View>

        {/* Section 3: Autonomous Latitude & Longitude (only when aiding is ON) */}
        {state.aiding ? (
          <>
            <SectionSpacer />
            <View style={styles.group}>
              <TextFieldCell
                label="Autonomous Latitude"
                value={state.latitude}
                placeholder="-9000000~9000000"
                unit="x0.00001"
                maxLength={8}
                keyboardType="default"
                inputFilter="none"
                inputLayout="text"
                onChangeText={t => setPartial({latitude: filterNumberWithNegative(t)})}
              />
              <View style={styles.line} />
              <TextFieldCell
                label="Autonomous Longitude"
                value={state.longitude}
                placeholder="-18000000~18000000"
                unit="x0.00001"
                maxLength={9}
                keyboardType="default"
                inputFilter="none"
                inputLayout="text"
                onChangeText={t => setPartial({longitude: filterNumberWithNegative(t)})}
              />
            </View>
          </>
        ) : null}

        {/* Section 4: Notify On Ephemeris Start/End (only when aiding is ON) */}
        {state.aiding ? (
          <>
            <SectionSpacer />
            <View style={styles.group}>
              <TextSwitchCell
                label="Notify On Ephemeris Start"
                value={state.start}
                onValueChange={v => setPartial({start: v})}
              />
              <View style={styles.line} />
              <TextSwitchCell
                label="Notify On Ephemeris End"
                value={state.end}
                onValueChange={v => setPartial({end: v})}
              />
            </View>
          </>
        ) : null}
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
});

export default LRGpsFixScreen;