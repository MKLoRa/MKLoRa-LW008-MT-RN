import React, {useCallback, useState} from 'react';
import {Alert, StyleSheet, View} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import StackScreenLayout from '../components/StackScreenLayout';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import TextSwitchCell from '../components/cells/TextSwitchCell';
import PickerButtonCell from '../components/cells/PickerButtonCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import OptionPickerModal from '../components/OptionPickerModal';
import {
  configOffByMagnetic,
  configOnOffMethod,
  configShutDownPayload,
  configAutoPowerOn,
  powerOffDevice,
  readOnOffSettings,
  type OnOffSettingsState,
} from '../utils/onOffSettingsApi';
import {apiErrorMessage, waitForBleReady} from '../utils/mkmtApi';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';
import MKMTConnectModel from '../sdk/MKMTConnectModel';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const ON_OFF_METHOD_OPTIONS = ['Continuous approach', 'Multiple approaches'];

// 对齐 iOS MKMTOnOffSettingsModel 默认值
const DEFAULT: OnOffSettingsState = {
  onOffMethod: 0,
  shutDownPayload: false,
  offByButton: false,
  autoPowerOn: false,
};

type PickerState = {
  title: string;
  options: string[];
  selectedIndex: number;
  onSelect: (index: number) => void;
};

const OnOffSettingsScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(true);
  const [configuring, setConfiguring] = useState(false);
  const [state, setState] = useState<OnOffSettingsState>(DEFAULT);
  const [picker, setPicker] = useState<PickerState | null>(null);
  
  // 判断是否支持 Auto Power On (LW011-MT deviceType 30)
  const supportsAutoPowerOn = MKMTConnectModel.shared().deviceType === '30';

  const readData = useCallback(async (cancelled: () => boolean) => {
    setLoading(true);
    try {
      if (!(await waitForBleReady())) {
        if (!cancelled()) {
          showToast('The current connection device is in disconnect');
        }
        return;
      }
      const data = await readOnOffSettings();
      if (!cancelled()) {
        setState(data);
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

  const runConfig = async (
    fn: () => Promise<void>,
    apply: (v: any) => Partial<OnOffSettingsState>,
    value: any,
    revert?: () => void,
  ) => {
    setConfiguring(true);
    try {
      await fn();
      setState(s => ({...s, ...apply(value)}));
    } catch (e) {
      showToast(apiErrorMessage(e));
      revert?.();
    } finally {
      setConfiguring(false);
    }
  };

  const onOnOffMethodChange = (index: number) => {
    runConfig(
      () => configOnOffMethod(index),
      val => ({onOffMethod: val}),
      index,
      () => setState(s => ({...s, onOffMethod: s.onOffMethod})),
    );
    setPicker(null);
  };

  const onShutDownPayload = (v: boolean) =>
    runConfig(
      () => configShutDownPayload(v),
      val => ({shutDownPayload: val}),
      v,
      () => setState(s => ({...s, shutDownPayload: !v})),
    );

  const onOffByMagnetic = (v: boolean) =>
    runConfig(
      () => configOffByMagnetic(v),
      val => ({offByButton: val}),
      v,
      () => setState(s => ({...s, offByButton: !v})),
    );

  const onAutoPowerOn = (v: boolean) =>
    runConfig(
      () => configAutoPowerOn(v),
      val => ({autoPowerOn: val}),
      v,
      () => setState(s => ({...s, autoPowerOn: !v})),
    );

  const onPowerOff = () => {
    Alert.alert(
      'Warning!',
      'Are you sure to turn off the device? Please make sure the device has a button to turn on!',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'OK',
          onPress: () => {
            setConfiguring(true);
            powerOffDevice()
              .catch(e => showToast(apiErrorMessage(e)))
              .finally(() => setConfiguring(false));
          },
        },
      ],
    );
  };

  const busy = loading || configuring;

  return (
    <StackScreenLayout
      title="ON/OFF Settings"
      onBack={() => navigation.goBack()}
      loading={busy}
      loadingText={configuring ? 'Config...' : 'Reading...'}>
      <KeyboardFormScrollView style={styles.scroll}>
        {/* 对齐 iOS section0: ON/Off Method */}
        <View style={styles.group}>
          <PickerButtonCell
            label="ON/Off Method"
            value={ON_OFF_METHOD_OPTIONS[state.onOffMethod] ?? ON_OFF_METHOD_OPTIONS[0]}
            onPress={() =>
              setPicker({
                title: 'ON/Off Method',
                options: ON_OFF_METHOD_OPTIONS,
                selectedIndex: state.onOffMethod,
                onSelect: onOnOffMethodChange,
              })
            }
          />
        </View>
        <SectionSpacer />

        {/* 对齐 iOS section1: Shut-Down Payload, OFF by Magnetic, Power Off */}
        <View style={styles.group}>
          <TextSwitchCell
            label="Shut-Down Payload"
            value={state.shutDownPayload}
            onValueChange={onShutDownPayload}
            disabled={configuring}
          />
          <View style={styles.line} />
          <TextSwitchCell
            label="OFF by Magnetic"
            value={state.offByButton}
            onValueChange={onOffByMagnetic}
            disabled={configuring}
          />
          <View style={styles.line} />
          <TextSwitchCell
            label="Power Off"
            value={false}
            onValueChange={v => {
              if (v) {
                onPowerOff();
              }
            }}
            disabled={configuring}
          />
        </View>

        {/* 对齐 iOS section2: Auto Power On (仅 LW011-MT deviceType 30) */}
        {supportsAutoPowerOn && (
          <>
            <SectionSpacer />
            <View style={styles.group}>
              <TextSwitchCell
                label="Auto Power On"
                value={state.autoPowerOn}
                onValueChange={onAutoPowerOn}
                disabled={configuring}
                note="*When the battery run out, the device will be turned on when the device is in charged."
              />
            </View>
          </>
        )}

        <View style={styles.bottom} />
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
  line: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#eee',
    marginLeft: 15,
  },
  bottom: {height: 24},
});

export default OnOffSettingsScreen;