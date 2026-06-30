import React, {useCallback, useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import TabScreenLayout from '../components/TabScreenLayout';
import NormalTextCell from '../components/cells/NormalTextCell';
import TextSwitchCell from '../components/cells/TextSwitchCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import {useTabBackToScan} from '../hooks/useTabBackToScan';
import {mkmuRead, mkmuConfig, apiErrorMessage, waitForBleReady} from '../utils/mkmtApi';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';
import MKMTConnectModel from '../sdk/MKMTConnectModel';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const OFFLINE_FIX_NOTE =
  '* Whether to enable positioning when the device fails to connect to the Lorawan network';

const PositionScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const onBack = useTabBackToScan();
  const [loading, setLoading] = useState(true);
  const [offlineFix, setOfflineFix] = useState(false);
  const [saving, setSaving] = useState(false);

  const readData = useCallback(async () => {
    setLoading(true);
    try {
      if (!(await waitForBleReady())) {
        showToast('The current connection device is in disconnect');
        return;
      }
      const offlineRes = await mkmuRead.offlineFixStatus();
      setOfflineFix(Boolean(offlineRes.isOn));
    } catch (e) {
      showToast(apiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      readData();
    }, [readData]),
  );

  const saveOfflineFix = async (isOn: boolean) => {
    setSaving(true);
    try {
      await mkmuConfig.offlineFix(isOn);
      setOfflineFix(isOn);
      showToast('Success');
    } catch (e) {
      showToast(apiErrorMessage(e));
      readData();
    } finally {
      setSaving(false);
    }
  };

  const handleGpsFixPress = () => {
    const connectModel = MKMTConnectModel.shared();
    // 对齐 iOS: deviceType == "10" 表示 L76C
    if (connectModel.deviceType === '10') {
      navigation.navigate('LCGpsFix');
    } else {
      navigation.navigate('LRGpsFix');
    }
  };

  return (
    <TabScreenLayout title="Positioning Strategy" onBack={onBack} loading={loading}>
      <ScrollView style={styles.scroll}>
        <SectionSpacer />
        <View style={styles.group}>
          <NormalTextCell
            label="WIFI Fix"
            showArrow
            onPress={() => navigation.navigate('WifiFixSettings')}
          />
          <NormalTextCell
            label="Bluetooth Fix"
            showArrow
            onPress={() => navigation.navigate('BleFix')}
          />
          <NormalTextCell
            label="GPS Fix"
            showArrow
            onPress={handleGpsFixPress}
          />
          <View style={styles.line} />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <TextSwitchCell
            label="Offline Fix"
            note={OFFLINE_FIX_NOTE}
            value={offlineFix}
            disabled={saving}
            onValueChange={saveOfflineFix}
          />
        </View>
      </ScrollView>
    </TabScreenLayout>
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

export default PositionScreen;