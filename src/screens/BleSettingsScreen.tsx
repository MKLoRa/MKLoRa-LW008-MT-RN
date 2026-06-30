import React, {useCallback, useState} from 'react';
import {Alert, StyleSheet, View} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import StackScreenLayout from '../components/StackScreenLayout';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import TextFieldCell from '../components/cells/TextFieldCell';
import TextSwitchCell from '../components/cells/TextSwitchCell';
import NormalTextCell from '../components/cells/NormalTextCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import BroadcastTxPowerCell from '../components/BroadcastTxPowerCell';
import ChangePasswordModal from '../components/ChangePasswordModal';
import MKMTConnectModel from '../sdk/MKMTConnectModel';
import {TxPower} from '../sdk/MKMTSDKDefines';
import {
  configBlePassword,
  configBleSettings,
  readBleSettings,
} from '../utils/bleSettingsApi';
import {apiErrorMessage, waitForBleReady, waitForBleIdle} from '../utils/mkmtApi';
import {
  type BleSettingsState,
  SAVE_VALIDATION_MSG_BLE_SETTINGS,
  validateBleSettings,
} from '../utils/bleSettingsModel';
import {showToast} from '../utils/toast';
import {savePassword} from '../utils/scanPasswordStorage';
import {RootStackParamList} from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const DEFAULT_STATE: BleSettingsState = {
  advName: '',
  timeout: '',
  needPassword: false,
  txPower: TxPower.Neg4dBm,
};

const BleSettingsScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dataReady, setDataReady] = useState(false);
  const [state, setState] = useState<BleSettingsState>(DEFAULT_STATE);
  const [passwordModal, setPasswordModal] = useState(false);
  const [settingPassword, setSettingPassword] = useState(false);

  const canChangePassword =
    MKMTConnectModel.shared().hasPassword && state.needPassword;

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
      const data = await readBleSettings();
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
    if (!validateBleSettings(state)) {
      showToast(SAVE_VALIDATION_MSG_BLE_SETTINGS);
      return;
    }
    setSaving(true);
    try {
      if (!(await waitForBleReady())) {
        showToast('The current connection device is in disconnect');
        return;
      }
      await waitForBleIdle();
      await configBleSettings(state);
      showToast('Success');
    } catch (e) {
      const msg = apiErrorMessage(e);
      if (msg === SAVE_VALIDATION_MSG_BLE_SETTINGS) {
        Alert.alert('Error', msg);
      } else {
        showToast(msg);
      }
    } finally {
      setSaving(false);
    }
  };

  const onPasswordConfirm = async (password: string) => {
    setPasswordModal(false);
    setSettingPassword(true);
    try {
      await configBlePassword(password);
      await savePassword(password);
      showToast('Success');
    } catch (e) {
      showToast(apiErrorMessage(e));
    } finally {
      setSettingPassword(false);
    }
  };

  const busy = loading || saving || settingPassword;

  return (
    <StackScreenLayout
      title="Bluetooth Settings"
      onBack={() => navigation.goBack()}
      onSave={onSave}
      saveDisabled={!dataReady || busy}
      loading={busy}
      loadingText={settingPassword ? 'Setting...' : 'Reading...'}>
      <KeyboardFormScrollView style={styles.scroll}>
        {/* Section 0: ADV Name */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextFieldCell
            label="ADV Name"
            value={state.advName}
            placeholder="0 ~ 16Characters"
            maxLength={16}
            keyboardType="ascii-capable"
            inputLayout="text"
            onChangeText={t => setState(s => ({...s, advName: t}))}
          />
        </View>

        {/* Section 1: Tx Power */}
        <SectionSpacer />
        <BroadcastTxPowerCell
          value={state.txPower}
          onChange={txPower => setState(s => ({...s, txPower}))}
        />

        {/* Section 2: Broadcast Timeout */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextFieldCell
            label="Broadcast Timeout"
            value={state.timeout}
            placeholder="1 ~ 60"
            unit="Mins"
            maxLength={2}
            keyboardType="number-pad"
            inputFilter="decimal"
            onChangeText={t => setState(s => ({...s, timeout: t}))}
          />
        </View>

        {/* Section 3: Login Password Switch */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextSwitchCell
            label="Login Password"
            value={state.needPassword}
            onValueChange={v => setState(s => ({...s, needPassword: v}))}
          />
        </View>

        {/* Section 4: Change Password (only when needPassword is true) */}
        {state.needPassword ? (
          <>
            <SectionSpacer />
            <View style={styles.group}>
              <NormalTextCell
                label="Change Password"
                showArrow={canChangePassword}
                onPress={
                  canChangePassword
                    ? () => setPasswordModal(true)
                    : undefined
                }
              />
            </View>
          </>
        ) : null}
        <View style={styles.bottom} />
      </KeyboardFormScrollView>

      <ChangePasswordModal
        visible={passwordModal}
        onCancel={() => setPasswordModal(false)}
        onConfirm={onPasswordConfirm}
      />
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

export default BleSettingsScreen;