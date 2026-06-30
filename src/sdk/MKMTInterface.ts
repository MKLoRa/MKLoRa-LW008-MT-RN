/** Auto-generated from MKMTInterface.m */
import MKMTCentralManager from "./MKMTCentralManager";
import {TaskOperationID} from "./TaskOperationID";
import {buildPacketReadCommand, buildReadCommand} from "./protocol/CommandBuilder";
import {
  parseFilterAdvNameList,
  parseFilterMacList,
  parseFilterUrlContent,
  parseOtherFilterConditionList,
  parseOtherRelationship,
  parseTimingModeReportingTimePoint,
} from "./MKMTSDKDataAdopter";

type SucBlock = (data: {msg: string; code: string; result: unknown}) => void;
type FailedBlock = (error: Error) => void;

const central = () => MKMTCentralManager.shared();

function readData(
  taskID: TaskOperationID,
  cmdFlag: string,
  suc?: SucBlock,
  failed?: FailedBlock,
) {
  central().addTaskWithTaskID(taskID, buildReadCommand(cmdFlag), suc, failed);
}

function readGatt(
  taskID: TaskOperationID,
  uuid: string,
  suc?: SucBlock,
  failed?: FailedBlock,
) {
  central().addReadTaskWithTaskID(taskID, uuid, suc, failed);
}

function readPacket(
  taskID: TaskOperationID,
  cmdFlag: string,
  suc?: SucBlock,
  failed?: FailedBlock,
) {
  central().addTaskWithTaskID(
    taskID,
    buildPacketReadCommand(cmdFlag),
    suc,
    failed,
  );
}

export const MKMTInterface = {
  // ==================== Device Service Information ====================
  read_device_model(suc?: SucBlock, failed?: FailedBlock) {
    readGatt(TaskOperationID.mk_mt_taskReadDeviceModelOperation, "2A24", suc, failed);
  },
  read_firmware(suc?: SucBlock, failed?: FailedBlock) {
    readGatt(TaskOperationID.mk_mt_taskReadFirmwareOperation, "2A26", suc, failed);
  },
  read_hardware(suc?: SucBlock, failed?: FailedBlock) {
    readGatt(TaskOperationID.mk_mt_taskReadHardwareOperation, "2A27", suc, failed);
  },
  read_software(suc?: SucBlock, failed?: FailedBlock) {
    readGatt(TaskOperationID.mk_mt_taskReadSoftwareOperation, "2A28", suc, failed);
  },
  read_manufacturer(suc?: SucBlock, failed?: FailedBlock) {
    readGatt(TaskOperationID.mk_mt_taskReadManufacturerOperation, "2A29", suc, failed);
  },

  // ==================== Battery ====================
  read_low_power_lo_ra_voltage_threshold(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLowPowerLoRaVoltageThresholdOperation, "01", suc, failed);
  },
  read_low_power_lo_ra_min_sample_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLowPowerLoRaMinSampleIntervalOperation, "02", suc, failed);
  },
  read_low_power_lo_ra_sample_times(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLowPowerLoRaSampleTimesOperation, "03", suc, failed);
  },
  read_low_power_gps_voltage_threshold(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLowPowerGPSVoltageThresholdOperation, "04", suc, failed);
  },
  read_low_power_gps_min_sample_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLowPowerGPSMinSampleIntervalOperation, "05", suc, failed);
  },
  read_low_power_gps_sample_times(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLowPowerGPSSampleTimesOperation, "06", suc, failed);
  },
  read_new_battery_information(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadNewBatteryInformationOperation, "08", suc, failed);
  },
  read_new_last_cycle_battery_information(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadNewLastCycleBatteryInformationOperation, "09", suc, failed);
  },
  read_new_all_cycle_battery_information(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadNewAllCycleBatteryInformationOperation, "0a", suc, failed);
  },

  // ==================== System ====================
  read_time_zone(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadTimeZoneOperation, "14", suc, failed);
  },
  read_work_mode(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadWorkModeOperation, "15", suc, failed);
  },
  read_indicator_settings(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadIndicatorSettingsOperation, "16", suc, failed);
  },
  read_heartbeat_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadHeartbeatIntervalOperation, "17", suc, failed);
  },
  read_shutdown_payload_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadShutdownPayloadStatusOperation, "19", suc, failed);
  },
  read_offline_fix_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadOfflineFixStatusOperation, "1a", suc, failed);
  },
  read_low_power_payload_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLowPowerPayloadStatusOperation, "1b", suc, failed);
  },
  read_low_power_prompt(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLowPowerPromptOperation, "1c", suc, failed);
  },
  read_battery_voltage(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadBatteryVoltageOperation, "20", suc, failed);
  },
  read_mac_address(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadMacAddressOperation, "21", suc, failed);
  },
  read_pcba_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadPCBAStatusOperation, "22", suc, failed);
  },
  read_selftest_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadSelftestStatusOperation, "23", suc, failed);
  },
  read_battery_information(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadBatteryInformationOperation, "25", suc, failed);
  },
  read_axis_switch_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadAxisSwitchStatusOperation, "29", suc, failed);
  },

  // ==================== Bluetooth ====================
  read_connectation_need_password(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadConnectationNeedPasswordOperation, "30", suc, failed);
  },
  read_password(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadPasswordOperation, "31", suc, failed);
  },
  read_broadcast_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadBroadcastTimeoutOperation, "32", suc, failed);
  },
  read_tx_power(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadTxPowerOperation, "33", suc, failed);
  },
  read_device_name(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadDeviceNameOperation, "34", suc, failed);
  },

  // ==================== Mode ====================
  read_periodic_mode_positioning_strategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadPeriodicModePositioningStrategyOperation, "40", suc, failed);
  },
  read_periodic_mode_report_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadPeriodicModeReportIntervalOperation, "41", suc, failed);
  },
  read_timing_mode_positioning_strategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadTimingModePositioningStrategyOperation, "42", suc, failed);
  },
  read_timing_mode_reporting_time_point(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadTimingModeReportingTimePointOperation, "43", suc, failed);
  },
  read_motion_mode_events(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadMotionModeEventsOperation, "44", suc, failed);
  },
  read_motion_mode_number_of_fix_on_start(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadMotionModeNumberOfFixOnStartOperation, "45", suc, failed);
  },
  read_motion_mode_pos_strategy_on_start(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadMotionModePosStrategyOnStartOperation, "46", suc, failed);
  },
  read_motion_mode_report_interval_in_trip(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadMotionModeReportIntervalInTripOperation, "47", suc, failed);
  },
  read_motion_mode_pos_strategy_in_trip(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadMotionModePosStrategyInTripOperation, "48", suc, failed);
  },
  read_motion_mode_trip_end_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadMotionModeTripEndTimeoutOperation, "49", suc, failed);
  },
  read_motion_mode_number_of_fix_on_end(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadMotionModeNumberOfFixOnEndOperation, "4a", suc, failed);
  },
  read_motion_mode_report_interval_on_end(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadMotionModeReportIntervalOnEndOperation, "4b", suc, failed);
  },
  read_motion_mode_pos_strategy_on_end(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadMotionModePosStrategyOnEndOperation, "4c", suc, failed);
  },

  // ==================== Positioning ====================
  read_wifi_data_type(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadWifiDataTypeOperation, "50", suc, failed);
  },
  read_wifi_positioning_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadWifiPositioningTimeoutOperation, "51", suc, failed);
  },
  read_wifi_number_of_bssid(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadWifiNumberOfBSSIDOperation, "52", suc, failed);
  },
  read_ble_positioning_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadBlePositioningTimeoutOperation, "53", suc, failed);
  },
  read_ble_positioning_number_of_mac(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadBlePositioningNumberOfMacOperation, "54", suc, failed);
  },
  read_rssi_filter_value(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadRssiFilterValueOperation, "55", suc, failed);
  },
  read_scanning_phy_type(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadScanningPHYTypeOperation, "56", suc, failed);
  },
  read_filter_relationship(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadFilterRelationshipOperation, "57", suc, failed);
  },
  read_filter_by_mac_precise_match(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadFilterByMacPreciseMatchOperation, "58", suc, failed);
  },
  read_filter_by_mac_reverse_filter(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadFilterByMacReverseFilterOperation, "59", suc, failed);
  },
  read_filter_mac_address_list(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadFilterMACAddressListOperation, "5a", suc, failed);
  },
  read_filter_by_adv_name_precise_match(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadFilterByAdvNamePreciseMatchOperation, "5b", suc, failed);
  },
  read_filter_by_adv_name_reverse_filter(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadFilterByAdvNameReverseFilterOperation, "5c", suc, failed);
  },
  read_filter_adv_name_list(suc?: SucBlock, failed?: FailedBlock) {
    readPacket(TaskOperationID.mk_mt_taskReadFilterAdvNameListOperation, "5d00", (data) => {
      const advList = parseFilterAdvNameList(data.result as Uint8Array[]);
      suc?.({
        msg: 'success',
        code: '1',
        result: { nameList: advList },
      });
    }, failed);
  },
  read_filter_type_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadFilterTypeStatusOperation, "5e", suc, failed);
  },
  read_filter_by_beacon_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadFilterByBeaconStatusOperation, "5f", suc, failed);
  },
  read_filter_by_beacon_major_range(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadFilterByBeaconMajorRangeOperation, "60", suc, failed);
  },
  read_filter_by_beacon_minor_range(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadFilterByBeaconMinorRangeOperation, "61", suc, failed);
  },
  read_filter_by_beacon_uuid(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadFilterByBeaconUUIDOperation, "62", suc, failed);
  },
  read_filter_by_bxp_beacon_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadFilterByBXPBeaconStatusOperation, "63", suc, failed);
  },
  read_filter_by_bxp_beacon_major_range(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadFilterByBXPBeaconMajorRangeOperation, "64", suc, failed);
  },
  read_filter_by_bxp_beacon_minor_range(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadFilterByBXPBeaconMinorRangeOperation, "65", suc, failed);
  },
  read_filter_by_bxp_beacon_uuid(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadFilterByBXPBeaconUUIDOperation, "66", suc, failed);
  },
  read_filter_by_bxp_tag_id_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadFilterByBXPTagIDStatusOperation, "67", suc, failed);
  },
  read_precise_match_tag_id_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadPreciseMatchTagIDStatusOperation, "68", suc, failed);
  },
  read_reverse_filter_tag_id_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadReverseFilterTagIDStatusOperation, "69", suc, failed);
  },
  read_filter_bxp_tag_id_list(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadFilterBXPTagIDListOperation, "6a", suc, failed);
  },
  read_filter_by_uid_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadFilterByUIDStatusOperation, "6b", suc, failed);
  },
  read_filter_by_uid_namespace_id(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadFilterByUIDNamespaceIDOperation, "6c", suc, failed);
  },
  read_filter_by_uid_instance_id(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadFilterByUIDInstanceIDOperation, "6d", suc, failed);
  },
  read_filter_by_url_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadFilterByURLStatusOperation, "6e", suc, failed);
  },
  read_filter_by_url_content(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadFilterByURLContentOperation, "6f", suc, failed);
  },
  read_filter_by_tlm_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadFilterByTLMStatusOperation, "70", suc, failed);
  },
  read_filter_by_tlm_version(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadFilterByTLMVersionOperation, "71", suc, failed);
  },
  read_bxp_acc_filter_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadBXPAccFilterStatusOperation, "72", suc, failed);
  },
  read_bxpth_filter_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadBXPTHFilterStatusOperation, "73", suc, failed);
  },
  read_filter_by_other_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadFilterByOtherStatusOperation, "74", suc, failed);
  },
  read_filter_by_other_relationship(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadFilterByOtherRelationshipOperation, "75", suc, failed);
  },
  read_filter_by_other_conditions(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadFilterByOtherConditionsOperation, "76", suc, failed);
  },

  // ==================== GPS (L76C) ====================
  read_lc_positioning_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLCPositioningTimeoutOperation, "77", suc, failed);
  },
  read_lcpdop(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLCPDOPOperation, "78", suc, failed);
  },
  read_lc_gps_extrme_mode_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLCGpsExtrmeModeStatusOperation, "79", suc, failed);
  },

  // ==================== GPS (LR1110) ====================
  read_lr_positioning_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLRPositioningTimeoutOperation, "7a", suc, failed);
  },
  read_lr_statellite_threshold(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLRStatelliteThresholdOperation, "7b", suc, failed);
  },
  read_lrgps_data_type(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLRGPSDataTypeOperation, "7c", suc, failed);
  },
  read_lr_positioning_system(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLRPositioningSystemOperation, "7d", suc, failed);
  },
  read_lr_autonomous_aiding(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLRAutonomousAidingOperation, "7e", suc, failed);
  },
  read_lr_latitude_longitude(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLRLatitudeLongitudeOperation, "7f", suc, failed);
  },
  read_lr_notify_on_ephemeris_start_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLRNotifyOnEphemerisStartStatusOperation, "80", suc, failed);
  },
  read_lr_notify_on_ephemeris_end_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLRNotifyOnEphemerisEndStatusOperation, "81", suc, failed);
  },

  // ==================== BXP Filter ====================
  read_bxp_device_info_filter_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadBXPDeviceInfoFilterStatusOperation, "82", suc, failed);
  },
  read_bxp_button_filter_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadBXPButtonFilterStatusOperation, "83", suc, failed);
  },
  read_bxp_button_alarm_filter_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadBXPButtonAlarmFilterStatusOperation, "84", suc, failed);
  },
  read_bluetooth_fix_mechanism(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadBluetoothFixMechanismOperation, "85", suc, failed);
  },

  // ==================== LoRaWAN ====================
  read_lorawan_network_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLorawanNetworkStatusOperation, "90", suc, failed);
  },
  read_lorawan_region(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLorawanRegionOperation, "91", suc, failed);
  },
  read_lorawan_modem(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLorawanModemOperation, "92", suc, failed);
  },
  read_lorawan_deveui(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLorawanDEVEUIOperation, "93", suc, failed);
  },
  read_lorawan_appeui(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLorawanAPPEUIOperation, "94", suc, failed);
  },
  read_lorawan_appkey(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLorawanAPPKEYOperation, "95", suc, failed);
  },
  read_lorawan_devaddr(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLorawanDEVADDROperation, "96", suc, failed);
  },
  read_lorawan_appskey(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLorawanAPPSKEYOperation, "97", suc, failed);
  },
  read_lorawan_nwkskey(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLorawanNWKSKEYOperation, "98", suc, failed);
  },
  read_lorawan_message_type(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLorawanMessageTypeOperation, "99", suc, failed);
  },
  read_lorawan_ch(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLorawanCHOperation, "9a", suc, failed);
  },
  read_lorawan_dr(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLorawanDROperation, "9b", suc, failed);
  },
  read_lorawan_uplink_strategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLorawanUplinkStrategyOperation, "9c", suc, failed);
  },
  read_lorawan_duty_cycle_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLorawanDutyCycleStatusOperation, "9d", suc, failed);
  },
  read_lorawan_time_sync_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLorawanDevTimeSyncIntervalOperation, "9e", suc, failed);
  },
  read_lorawan_network_check_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLorawanNetworkCheckIntervalOperation, "9f", suc, failed);
  },
  read_lorawan_adrack_limit(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLorawanADRACKLimitOperation, "a0", suc, failed);
  },
  read_lorawan_adrack_delay(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLorawanADRACKDelayOperation, "a1", suc, failed);
  },
  read_lorawan_max_retransmission_times(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadLorawanMaxRetransmissionTimesOperation, "a2", suc, failed);
  },

  // ==================== 辅助功能 ====================
  read_downlink_positioning_strategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadDownlinkPositioningStrategyOperation, "b0", suc, failed);
  },
  read_three_axis_wakeup_conditions(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadThreeAxisWakeupConditionsOperation, "b1", suc, failed);
  },
  read_three_axis_motion_parameters(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadThreeAxisMotionParametersOperation, "b2", suc, failed);
  },
  read_shock_detection_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadShockDetectionStatusOperation, "b3", suc, failed);
  },
  read_shock_thresholds(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadShockThresholdsOperation, "b4", suc, failed);
  },
  read_shock_detection_report_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadShockDetectionReportIntervalOperation, "b5", suc, failed);
  },
  read_shock_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadShockTimeoutOperation, "b6", suc, failed);
  },
  read_man_down_detection(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadManDownDetectionOperation, "b7", suc, failed);
  },
  read_idle_detection_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadIdleDetectionTimeoutOperation, "b8", suc, failed);
  },
  read_active_state_count_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadActiveStateCountStatusOperation, "ba", suc, failed);
  },
  read_active_state_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_mt_taskReadActiveStateTimeoutOperation, "bb", suc, failed);
  },
};

export default MKMTInterface;