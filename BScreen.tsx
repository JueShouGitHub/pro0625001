/* eslint-disable react-native/no-inline-styles */
import WebView from 'react-native-webview';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Image, Linking, StyleSheet, View } from 'react-native';
import { OneSignal } from 'react-native-onesignal';
import appsFlyer from 'react-native-appsflyer';
import Clipboard from '@react-native-clipboard/clipboard';
import DeviceInfo from 'react-native-device-info';
import { SafeAreaView } from 'react-native-safe-area-context';
import { globalConversionData } from './App';


export default function BScreen({ data }: { data: any }) {
  const wvRef = useRef<WebView>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [finalUrl, setFinalUrl] = useState(data.toUrl); // 初始值设为原始 URL

  BackHandler.addEventListener('hardwareBackPress', () => {
    if (wvRef.current) {
      wvRef.current.goBack();
      return true;
    }
    return false;
  });

  //请求OneSignal权限
  OneSignal.Notifications.requestPermission(true);

  // ✅ 改成这样（仅在需要时加载）必须这样写，否则ios有崩的可能
  const getOrientationModule = () => {
    return require('react-native-orientation-locker').default;
  };

  const injectCallback = (callbackName: string, data: any) => {
    const script = `
      (function() {
        if (window.NativeBridge && typeof window.NativeBridge.${callbackName} === 'function') {
          window.NativeBridge.${callbackName}('${data}');
          console.log('赋值成功=', '${data}');
        }
      })();
      true;
    `;
    console.log('赋值injectCallback=', script);
    wvRef.current?.injectJavaScript(script);
  };


  const testHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>WebView Bridge Test</title>
  <style>
    body { font-family: -apple-system, sans-serif; padding: 20px; background: #f5f5f7; }
    button { margin: 10px 0; padding: 12px; width: 100%; font-size: 16px; }
    pre { background: white; padding: 12px; border-radius: 8px; overflow-x: auto; }
    h2 { margin-top: 30px; }
  </style>
</head>
<body>

<h1>WebView JS Bridge 测试页</h1>

<button onclick="testOpenURL()">1. 打开 URL (openURL)</button>
<button onclick="testCopyText()">2. 复制文本 (copyText)</button>
<button onclick="testGetClipboard()">3. 获取剪贴板 (getClipboard)</button>
<button onclick="testSetOrientation(1)">4. 锁定竖屏 (setOrientation=1)</button>
<button onclick="testSetOrientation(0)">5. 锁定横屏 (setOrientation=0)</button>
<button onclick="testGetApnsToken()">6. 获取 APNs Token (getApnsToken)</button>
<button onclick="testGetBundleIdentifier()">7. 获取 Bundle ID (getBundleIdentifier)</button>
<button onclick="testTrackAFEvent()">8. 上报 AF 事件 (trackAFEvent)</button>
<button onclick="testGetAFConversionData()">9. 获取 AF 转化数据 (getAFConversionData)</button>
<button onclick="testGetAppsFlyerUID()">10. 获取 AppsFlyer UID (getAppsFlyerUID)</button>

<h2>回调结果显示区</h2>
<pre id="log">点击上方按钮开始测试...</pre>

<script>
  function log(msg) {
    const el = document.getElementById('log');
    el.textContent += '\\n' + new Date().toISOString().slice(11, 19) + ' ' + msg;
    el.scrollTop = el.scrollHeight;
  }

  function callHandler(name, data) {
  log(window.webkit);
  log(window.webkit.messageHandlers);
  log(Object.keys(window.webkit.messageHandlers));
  log(window.location.href);
  log(Object.keys(window.webkit.messageHandlers));
    if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers[name]) {
      window.webkit.messageHandlers[name].postMessage(data);
      log(\`→ 调用 \${name}(\${JSON.stringify(data)})\`);
    } else {
      log(\`⚠️ \${name} 不可用（非 RN 环境？）\`);
    }
  }

  function testOpenURL() { callHandler('openURL', 'https://www.google.com'); }
  function testCopyText() { callHandler('copyText', 'Hello from WebView!'); }
  function testGetClipboard() { callHandler('getClipboard', {}); }
  function testSetOrientation(orientation) { callHandler('setOrientation', orientation); }
  function testGetApnsToken() { callHandler('getApnsToken', {}); }
  function testGetBundleIdentifier() { callHandler('getBundleIdentifier', {}); }
  function testTrackAFEvent() {
    callHandler('trackAFEvent', {
      eventName: 'test_event',
      eventValues: { user_id: '123', value: 42 }
    });
  }
  function testGetAFConversionData() { callHandler('getAFConversionData', {}); }
  function testGetAppsFlyerUID() { callHandler('getAppsFlyerUID', {}); }

  window.NativeBridge = {
    __onClipboard: function(res) { log(\`← 剪贴板内容: "\${res}"\`); },
    __onApnsToken: function(res) { log(\`← APNs Token: \${res || 'null'}\`); },
    __onBundleIdentifier: function(res) { log(\`← Bundle ID: \${res}\`); },
    __onTrackAFEvent: function(res) {
      log(\`← AF 事件上报: \${res.success ? '成功' : '失败'}\${res.error ? ' (' + res.error + ')' : ''}\`);
    },
    __onAFConversionData: function(data) {
      log(\`← AF 转化数据: \${data}\`);
    },
    __onGetAppsFlyerUID: function(res) {
      log(\`← AppsFlyer UID: \${res || 'null'}\`);
    }
  };

  window.addEventListener('load', () => {
    log('✅ 测试页面加载完成');
  });
</script>

</body>
</html>
`;

  useEffect(() => {
    //检测剪切板内容是否为json格式，如果是检查是否包含 ‘channel_id’ key，包含则拼到data.toUrl上面
    const checkClipboardAndAppendChannelId = async () => {
      try {
        const clipboardContent = await Clipboard.getString();
        let parsedJson;
        try {
          parsedJson = JSON.parse(clipboardContent);
        } catch (e) {
          console.log('剪切板内容不是有效的 JSON');
          return; // 不修改 URL
        }

        if (parsedJson.hasOwnProperty('channel_id')) {
          const separator = data.toUrl.includes('?') ? '&' : '?';
          const newUrl = `${data.toUrl}${separator}channel_id=${encodeURIComponent(parsedJson.channel_id)}`;
          console.log('newUrl=', newUrl);
          setFinalUrl(newUrl);
        }
      } catch (error) {
        console.error('读取剪切板失败:', error);
        // 可选：保持原 URL，不更新
      }
    };

    checkClipboardAndAppendChannelId();
  }, []);

  return (
    <SafeAreaView style={{ flex: 1 }} edges={[]}>
      <WebView
        style={{ flex: 1 }}
        ref={wvRef}
        originWhitelist={['*']}
        source={{ uri: finalUrl }}
        injectedJavaScript={data.config}
        injectedJavaScriptBeforeContentLoaded={data.config}
        allowsBackForwardNavigationGestures={true}
        onLoadEnd={() => {
          wvRef.current?.injectJavaScript(data.config);
          setLoading(false);
        }}
        javaScriptCanOpenWindowsAutomatically={true}
        setSupportMultipleWindows={true}
        onOpenWindow={async event => {
          await Linking.openURL(event.nativeEvent.targetUrl);
        }}
        onShouldStartLoadWithRequest={request => {
          if (request.url.includes('.apk')) {
            Linking.openURL(request.url);
            return false;
          }
          return true;
        }}
        onMessage={async event => {
          const msg = JSON.parse(event.nativeEvent.data);
          console.log(msg)
          if (msg.type !== 'webkitBridge') return;

          const { handler, payload } = msg;
          switch (handler) {
            case 'openURL':
              const url = typeof payload === 'string' ? payload : payload?.url;
              await Linking.openURL(url);
              break;
            case 'copyText':
              const text = typeof payload === 'string' ? payload : payload?.text;
              await Clipboard.setString(text);
              break;
            case 'getClipboard':
              const escapeForInjection = (str: string) => {
                if (typeof str !== 'string') return '';
                return str
                  .replace(/\\/g, '\\\\')   // 转义反斜杠
                  .replace(/'/g, "\\'")     // 转义单引号
                  .replace(/[\n\r]/g, '');  // 移除换行符
              };
              Clipboard.getString()
                .then(content => {
                  injectCallback('__onClipboard', escapeForInjection(content));
                })
                .catch(_err => injectCallback('__onClipboard', ''));
              break;
            case 'setOrientation':
              const Orientation = getOrientationModule();
              const orientation = Number(
                typeof payload === 'string'
                  ? payload
                  : payload?.orientation ?? payload
              );
              if (orientation === 0) Orientation.lockToPortrait();
              else if (orientation === 1) Orientation.lockToLandscape();
              break;
            case 'getApnsToken':
              const token = await OneSignal.User.pushSubscription.getTokenAsync();
              injectCallback('__onApnsToken', token ?? '');
              break;
            case 'getBundleIdentifier':
              const bundleIdentifier = DeviceInfo.getBundleId();
              injectCallback('__onBundleIdentifier', bundleIdentifier ?? '');
              break;
            case 'trackAFEvent':
              const { eventName, eventValues } = payload || {};
              appsFlyer.logEvent(eventName, eventValues)
                .then(() => injectCallback('__onTrackAFEvent', JSON.stringify({ success: true, error: null })))
                .catch(_err => injectCallback('__onTrackAFEvent', JSON.stringify({ success: false, error: _err.message })));
              break;
            case 'getAFConversionData':
              console.log('AFConversionData=', JSON.stringify(globalConversionData));
              injectCallback('__onAFConversionData', JSON.stringify(globalConversionData));
              break;
            case 'getAppsFlyerUID':
              console.log(data.appFlyerUID);
              injectCallback('__onGetAppsFlyerUID', data.appFlyerUID ?? '');
              break;
            default:
              break;
          }

          // if (msg['event'] == 'openWindow') {
          //     await Linking.openURL(msg['params']['url']);
          // } else {
          //     appsFlyer.logEvent(msg['event'], msg['params']);
          // }
        }}
      />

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

//这里是样式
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