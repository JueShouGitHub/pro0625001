import { SafeAreaView } from 'react-native-safe-area-context';
import AScreen from './AScreen';
import DeviceInfo from 'react-native-device-info';
import { useEffect, useState, useCallback } from 'react';
import BScreen from './BScreen.tsx';
import ReactNativeIdfaAaid from '@sparkfabrik/react-native-idfa-aaid';
import { StatusBar } from 'react-native';
import { requestTrackingPermission } from 'react-native-tracking-transparency';
import { LogLevel, OneSignal } from 'react-native-onesignal';
import appsFlyer from 'react-native-appsflyer';
import messaging from '@react-native-firebase/messaging';
import firebase from '@react-native-firebase/app';


const rs = (length: number) => {
  return Array.from({ length }, () => Math.random().toString(36)[2]).join('');
};

export default function App() {
  const [data, setData] = useState({
    enable: false,
  });

  const getData = useCallback(async () => {
    const body = {
      android_id: DeviceInfo.getAndroidIdSync(),
      gps_adid: '',
      install_referrer: DeviceInfo.getInstallReferrerSync(),
    };

    const status = await requestTrackingPermission();
    console.log('Tracking permission status:', status);

    const info = await ReactNativeIdfaAaid.getAdvertisingInfo();
    body.gps_adid = info.id ?? 'test';
    console.log('gps_adid=', info.id);
    const packageName = DeviceInfo.getBundleId();
    console.log('packageName=', packageName);
    const resp = await fetch(
      `https://www.r5t9y.xyz/${rs(12)}e/${packageName}/${rs(
        12,
      )}/${rs(12)}/${rs(8)}`,
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'User-Agent': DeviceInfo.getUserAgentSync(),
        },
        body: JSON.stringify(body),
      },
    );
    console.log(resp);

    if (resp.ok) {
      const json = await resp.json();
      const extra = JSON.parse(json.extra ?? '{}');
      //console.log('extra=', extra.OneSignalKey);
      //初始化OneSignal SDK
      OneSignal.Debug.setLogLevel(LogLevel.Verbose);
      OneSignal.initialize(extra.OneSignalKey ?? '');

      const authStatus = await messaging().requestPermission();
      console.log('authStatus=', authStatus);
      const token = await messaging().getToken();
      console.log('FCM Token=', token);

      const options = {
        devKey: json.sdkKey,
        appId: "6784269538",
        isDebug: true,
      };
      appsFlyer.initSdk(options, (successResult) => {
        console.log(successResult);
        appsFlyer.logEvent("af_startapp", {});
      }, (errorResult) => {
        console.log(errorResult);
      });
      appsFlyer.startSdk();

      // 处理归因数据，如上报到业务系统
      appsFlyer.onInstallConversionData((data) => {
        console.log(data);
      });

      appsFlyer.getAppsFlyerUID((err, appFlyerUID) => {
        if (err) {
          console.log(err);
        } else {
          console.log(appFlyerUID);
          // const deviceId = DeviceInfo.getAndroidIdSync();
          // const jss: string = `window.xxappUID = '${appFlyerUID}';window.xxxDeviceId = '${deviceId}';${json.config}`;
          // json.config = jss;
          console.log(json);
          setData(json);
        }
      });
    }
  }, []);

  useEffect(() => {
    getData();
  }, [getData]);

  return (
    <SafeAreaView style={{ flex: 1 }} edges={[]}>
      <StatusBar hidden={true} translucent={true} />
      {data.enable ? <BScreen data={data}></BScreen> : <AScreen></AScreen>}
    </SafeAreaView>
  );
}