import React, {useCallback, useState} from 'react';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {StyleSheet, View} from 'react-native';
import StackScreenLayout from '../components/StackScreenLayout';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import TextFieldCell from '../components/cells/TextFieldCell';
import TextSwitchCell from '../components/cells/TextSwitchCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import {
  readLCGpsFixSettings,
  configLCGpsFixSettings,
  apiErrorMessage,
  waitForBleReady,
  waitForBleIdle,
} from '../utils/mkmtApi';
import {
  DEFAULT_LC_GPS_FIX,
  validateLCGpsFix,
  SAVE_VALIDATION_MSG_LC_GPS,
  type LCGpsFixState,
} from '../utils/gpsFixModel';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';
import {filterDigits} from '../utils/connectionSettingsModel';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const LCGpsFixScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dataReady, setDataReady] = useState(false);
  const [state, setState] = useState<LCGpsFixState>(DEFAULT_LC_GPS_FIX);

  const setPartial = useCallback(
    (patch: Partial<LCGpsFixState>) => {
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
      const data = await readLCGpsFixSettings();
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
    if (!validateLCGpsFix(state)) {
      showToast(SAVE_VALIDATION_MSG_LC_GPS);
      return;
    }
    setSaving(true);
    try {
      if (!(await waitForBleReady())) {
        showToast('The current connection device is in disconnect');
        return;
      }
      await waitForBleIdle();
      await configLCGpsFixSettings(state);
      showToast('Success');
    } catch (e) {
      showToast(apiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const busy = loading || saving;

  return (
    <StackScreenLayout
      title="GPS Fix"
      onBack={() => navigation.goBack()}
      onSave={onSave}
      saveDisabled={!dataReady || busy}
      loading={busy}
      loadingText={saving ? 'Config...' : 'Reading...'}>
      <KeyboardFormScrollView style={styles.scroll}>
        {/* Section 0: Positioning Timeout & PDOP */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextFieldCell
            label="Positioning Timeout"
            value={state.timeout}
            placeholder="60 ~ 600"
            unit="s"
            maxLength={3}
            keyboardType="number-pad"
            inputFilter="decimal"
            onChangeText={t => setPartial({timeout: filterDigits(t, 3)})}
          />
          <View style={styles.line} />
          <TextFieldCell
            label="PDOP"
            value={state.pdop}
            placeholder="25 ~ 100"
            unit="x0.1"
            maxLength={3}
            keyboardType="number-pad"
            inputFilter="decimal"
            onChangeText={t => setPartial({pdop: filterDigits(t, 3)})}
          />
        </View>

        {/* Section 1: Extrme Mode Switch */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextSwitchCell
            label="Extrme Mode"
            value={state.extrmeMode}
            onValueChange={v => setPartial({extrmeMode: v})}
          />
        </View>
      </KeyboardFormScrollView>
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

export default LCGpsFixScreen;