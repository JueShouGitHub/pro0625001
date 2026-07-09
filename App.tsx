import { SafeAreaView } from 'react-native-safe-area-context';
import AScreen from './AScreen';
import DeviceInfo from 'react-native-device-info';
import { useEffect, useState, useCallback } from 'react';
import BScreen from './BScreen.tsx';
import ReactNativeIdfaAaid from '@sparkfabrik/react-native-idfa-aaid';
import { ActivityIndicator, Image, StatusBar, StyleSheet, View } from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import { requestTrackingPermission } from 'react-native-tracking-transparency';
import { LogLevel, OneSignal } from 'react-native-onesignal';
import appsFlyer from 'react-native-appsflyer';

export let globalConversionData: any = {};

const rs = (length: number) => {
  return Array.from({ length }, () => Math.random().toString(36)[2]).join('');
};

export default function App() {
  const [data, setData] = useState({
    enable: false,
  });
  const [loading, setLoading] = useState<boolean>(true);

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

      //检测剪切板内容是否为json格式，如果是检查是否包含 ‘channel_id’ key，包含则拼到data.toUrl上面
      const checkClipboardAndAppendChannelId = async () => {
        try {
          const clipboardContent = await Clipboard.getString();
          let parsedJson;
          try {
            parsedJson = JSON.parse(clipboardContent);
          } catch (e) {
            console.log('剪切板内容不是有效的 JSON');
            console.log(json);
            setData(json);
            return; // 不修改 URL
          }

          if (parsedJson.hasOwnProperty('channel_id')) {
            const separator = json.toUrl.includes('?') ? '&' : '?';
            const newUrl = `${json.toUrl}${separator}channel_id=${encodeURIComponent(parsedJson.channel_id)}`;
            console.log('newUrl=', newUrl);
            json.toUrl = newUrl;
            setData(json);
          }
        } catch (error) {
          console.error('读取剪切板失败:', error);
          // 可选：保持原 URL，不更新
          setData(json);
        }
      };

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
      appsFlyer.onInstallConversionData((res) => {
        console.log(res);
        const conversionData = res?.data || res;
        globalConversionData = conversionData;
      });

      appsFlyer.getAppsFlyerUID((err, appFlyerUID) => {
        if (err) {
          console.log(err);
        } else {
          console.log(appFlyerUID);
          json.appFlyerUID = appFlyerUID;
          checkClipboardAndAppendChannelId();
          setLoading(false);
        }
      });
    } else {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    getData();
  }, [getData]);

  return (
    <SafeAreaView style={{ flex: 1 }} edges={[]}>
      <StatusBar hidden={true} translucent={true} />
      {data.enable ? <BScreen data={data}></BScreen> : <AScreen></AScreen>}

      {loading && (
        <View style={StyleSheet.absoluteFill}>
          <View style={styles.overlay}>
            <View style={styles.loadingContainer}>
              <Image source={require('./assets/logo.png')} style={{ width: 100, height: 100 }} />
              <ActivityIndicator size="large" color="#007AFF" />
            </View>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 1)',
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'white',
    borderRadius: 10,
  },
});