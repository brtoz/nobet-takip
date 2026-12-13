import { Platform } from 'react-native';
import { registerWidgetTaskHandler } from 'react-native-android-widget';
import { widgetTaskHandler } from './src/widget';
import 'expo-router/entry';

// Ana ekran widget'ı uygulama kapalıyken de arka planda çizilebilsin diye giriş noktasında kaydedilir
if (Platform.OS === 'android') registerWidgetTaskHandler(widgetTaskHandler);
