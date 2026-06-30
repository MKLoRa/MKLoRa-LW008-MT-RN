import React, {useCallback, useState} from 'react';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {StyleSheet, View} from 'react-native';
import StackScreenLayout from '../components/StackScreenLayout';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import TextSwitchCell from '../components/cells/TextSwitchCell';
import TextFieldCell from '../components/cells/TextFieldCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import {
  readActiveStateSettings,
  configActiveStateSettings,
  apiErrorMessage,
  waitForBleReady,
  waitForBleIdle,
  type ActiveStateState,
  DEFAULT_ACTIVE_STATE,
  validateActiveState,
  SAVE_VALIDATION_MSG_ACTIVE_STATE,
} from '../utils/mkmtApi';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';
import {filterDigits} from '../utils/connectionSettingsModel';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const ActiveStateScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dataReady, setDataReady] = useState(false);
  const [state, setState] = useState<ActiveStateState>(DEFAULT_ACTIVE_STATE);

  const setPartial = useCallback(
    (patch: Partial<ActiveStateState>) => {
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
      const data = await readActiveStateSettings();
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
    if (!validateActiveState(state)) {
      showToast(SAVE_VALIDATION_MSG_ACTIVE_STATE);
      return;
    }
    setSaving(true);
    try {
      if (!(await waitForBleReady())) {
        showToast('The current connection device is in disconnect');
        return;
      }
      await waitForBleIdle();
      await configActiveStateSettings(state);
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
      title="Active State Count"
      onBack={() => navigation.goBack()}
      onSave={onSave}
      saveDisabled={!dataReady || busy}
      loading={busy}
      loadingText={saving ? 'Config...' : 'Reading...'}>
      <KeyboardFormScrollView style={styles.scroll}>
        {/* Section 0: Active State Count Switch */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextSwitchCell
            label="Active State Count"
            value={state.isOn}
            onValueChange={v => setPartial({isOn: v})}
          />
        </View>

        {/* Section 1: Active State Timeout */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextFieldCell
            label="Active State Timeout"
            value={state.interval}
            placeholder="1~86400"
            unit="s"
            maxLength={5}
            keyboardType="number-pad"
            inputFilter="decimal"
            onChangeText={t => setPartial({interval: filterDigits(t, 5)})}
          />
        </View>
      </KeyboardFormScrollView>
    </StackScreenLayout>
  );
};

const styles = StyleSheet.create({
  scroll: {flex: 1},
  group: {backgroundColor: '#fff'},
});

export default ActiveStateScreen;