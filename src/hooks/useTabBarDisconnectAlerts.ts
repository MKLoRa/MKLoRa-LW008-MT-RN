import {useCallback, useEffect, useRef} from 'react';
import {Alert} from 'react-native';
import MKMTCentralManager, {
  type TabBarDisconnectListener,
} from '../sdk/MKMTCentralManager';
import MKMTConnectModel from '../sdk/MKMTConnectModel';
import {resetToScan} from '../navigation/navigationRef';
import {
  disconnectAlertForType,
  DISCONNECT_ALERT_BT_UNAVAILABLE,
  DISCONNECT_ALERT_DEVICE_OFF,
} from '../utils/disconnectMessages';

/**
 * 对齐 iOS MKMTTabBarController：全局监听断开，点确定后一律回扫描页。
 */
export function useTabBarDisconnectAlerts() {
  const alertVisible = useRef(false);

  const showAlert = useCallback((title: string, message: string) => {
    if (alertVisible.current) {
      return;
    }
    alertVisible.current = true;
    Alert.alert(title || ' ', message, [
      {
        text: 'OK',
        onPress: () => {
          alertVisible.current = false;
          void resetToScan();
        },
      },
    ]);
  }, []);

  useEffect(() => {
    const central = MKMTCentralManager.shared();
    const listener: TabBarDisconnectListener = {
      onDisconnectType: type => {
        if (MKMTConnectModel.shared().isDfuInProgress()) {
          return;
        }
        const {title, message} = disconnectAlertForType(type);
        showAlert(title, message);
      },
      onConnectStateChanged: () => {
        if (MKMTConnectModel.shared().isDfuInProgress()) {
          return;
        }
        if (central.wasDisconnectTypeNotified()) {
          return;
        }
        const {title, message} = DISCONNECT_ALERT_DEVICE_OFF;
        showAlert(title, message);
      },
      onCentralStateChanged: () => {
        if (MKMTConnectModel.shared().isDfuInProgress()) {
          return;
        }
        if (central.wasDisconnectTypeNotified()) {
          return;
        }
        const {title, message} = DISCONNECT_ALERT_BT_UNAVAILABLE;
        showAlert(title, message);
      },
    };
    central.setTabBarDisconnectListener(listener);
    return () => central.setTabBarDisconnectListener(null);
  }, [showAlert]);
}
