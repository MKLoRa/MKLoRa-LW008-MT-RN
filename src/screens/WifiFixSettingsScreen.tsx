import React, {useCallback, useRef, useState} from 'react';
import {useFocusEffect} from '@react-navigation/native';
import {StyleSheet, View} from 'react-native';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import {useNavigation} from '@react-navigation/native';
import StackScreenLayout from '../components/StackScreenLayout';
import TextFieldCell from '../components/cells/TextFieldCell';
import PickerButtonCell from '../components/cells/PickerButtonCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import OptionPickerModal from '../components/OptionPickerModal';
import {
  readWifiFixSettings,
  configWifiFixSettings,
  apiErrorMessage,
  waitForBleReady,
  waitForBleIdle,
  type WifiFixSettingsState,
} from '../utils/mkmtApi';
import {showToast} from '../utils/toast';
import {filterDigits} from '../utils/connectionSettingsModel';

type PickerState = {
  title: string;
  options: string[];
  selectedIndex: number;
  onSelect: (index: number) => void;
};

const DATA_TYPE_OPTIONS = ['DAS', 'Customer'];

const DEFAULT_SETTINGS: WifiFixSettingsState = {
  timeout: '',
  number: '',
  dataType: 0,
};

const WifiFixSettingsScreen: React.FC = () => {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(true);
  const [dataReady, setDataReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [state, setState] = useState<WifiFixSettingsState>(DEFAULT_SETTINGS);
  const [picker, setPicker] = useState<PickerState | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const setPartial = useCallback(
    (patch: Partial<WifiFixSettingsState>) => {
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
      const data = await readWifiFixSettings();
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

  const saveData = async () => {
    if (loading || !dataReady) {
      showToast('Reading device settings, please wait...');
      return;
    }
    setSaving(true);
    try {
      if (!(await waitForBleReady())) {
        showToast('The current connection device is in disconnect');
        return;
      }
      await waitForBleIdle();
      await configWifiFixSettings(stateRef.current);
      showToast('Success');
      setPicker(null);
    } catch (e) {
      showToast(apiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const openPicker = (
    title: string,
    options: string[],
    selectedIndex: number,
    onSelect: (index: number) => void,
  ) => {
    setPicker({title, options, selectedIndex, onSelect});
  };

  const busy = loading || saving;

  return (
    <StackScreenLayout
      title="WIFI Fix"
      onBack={() => navigation.goBack()}
      onSave={saveData}
      saveDisabled={!dataReady || busy}
      loading={busy}
      loadingText={saving ? 'Config...' : 'Reading...'}>
      <KeyboardFormScrollView style={styles.scroll}>
        {/* Section 0: Positioning Timeout & Number Of BSSID */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextFieldCell
            label="Positioning Timeout"
            value={state.timeout}
            placeholder="1~4"
            maxLength={1}
            inputFilter="decimal"
            unit="x 2.5s"
            onChangeText={t => setPartial({timeout: filterDigits(t, 1)})}
          />
          <View style={styles.line} />
          <TextFieldCell
            label="Number Of BSSID"
            value={state.number}
            placeholder="1~5"
            maxLength={1}
            inputFilter="decimal"
            unit="  "
            onChangeText={t => setPartial({number: filterDigits(t, 1)})}
          />
        </View>

        {/* Section 1: WIFI Data Type */}
        <SectionSpacer />
        <View style={styles.group}>
          <PickerButtonCell
            label="WIFI Data Type"
            value={DATA_TYPE_OPTIONS[state.dataType] ?? DATA_TYPE_OPTIONS[0]}
            onPress={() =>
              openPicker(
                'WIFI Data Type',
                [...DATA_TYPE_OPTIONS],
                state.dataType,
                idx => setPartial({dataType: idx}),
              )
            }
          />
        </View>
      </KeyboardFormScrollView>

      {picker ? (
        <OptionPickerModal
          visible
          title={picker.title}
          options={picker.options}
          selectedIndex={picker.selectedIndex}
          onSelect={picker.onSelect}
          onDismiss={() => setPicker(null)}
        />
      ) : null}
    </StackScreenLayout>
  );
};

const styles = StyleSheet.create({
  scroll: {flex: 1},
  group: {backgroundColor: '#fff'},
  line: {height: StyleSheet.hairlineWidth, backgroundColor: '#e8e8e8', marginLeft: 15},
});

export default WifiFixSettingsScreen;