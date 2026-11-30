/**
 * Punto de entrada de la aplicación.
 * Renderiza la pantalla principal (AgendaScreen).
 * SafeAreaProvider permite que las pantallas respeten la barra de estado y el notch.
 */

import React, { useEffect } from 'react';
import { AppState, Platform, Text, TextInput } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { PreferencesProvider } from './src/contexts/PreferencesContext';
import { AgendaScreen } from './src/screens';
import { syncCalendarIcon } from './src/services/calendarIconService';

let didApplyGlobalFont = false;
let originalTextRender: any = null;

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    PixelOperator: require('./assets/font/PixelOperator.ttf'),
    'PixelOperator-Bold': require('./assets/font/PixelOperator-Bold.ttf'),
  });

  useEffect(() => {
    if (fontError) {
      console.warn('[Agenda] No se pudieron cargar las fuentes PixelOperator:', fontError);
    }
  }, [fontError]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    syncCalendarIcon();
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') syncCalendarIcon();
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!fontsLoaded) return;
    if (didApplyGlobalFont) return;
    didApplyGlobalFont = true;

    // Texto siempre en PixelOperator-Bold (legibilidad). fontWeight se ignora: la negrita va en el archivo de fuente.
    originalTextRender = originalTextRender ?? (Text as any).render;
    (Text as any).render = function render(...args: any[]) {
      const origin = originalTextRender.apply(this, args);
      return React.cloneElement(origin, {
        ...origin.props,
        allowFontScaling: false,
        maxFontSizeMultiplier: 1,
        style: [
          origin.props?.style,
          {
            fontFamily: 'PixelOperator-Bold',
            fontWeight: 'normal',
          },
        ],
      });
    };

    // TextInput: default global + normaliza fontWeight.
    TextInput.defaultProps = TextInput.defaultProps ?? {};
    TextInput.defaultProps.style = [
      TextInput.defaultProps.style,
      { fontFamily: 'PixelOperator-Bold', fontWeight: 'normal' },
    ];
    (TextInput.defaultProps as any).allowFontScaling = false;
    (TextInput.defaultProps as any).maxFontSizeMultiplier = 1;
  }, [fontsLoaded]);

  // Nunca bloquear el primer frame: si useFonts se queda colgado, la UI
  // quedaba en blanco permanente. Las fuentes se aplican cuando lleguen.
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <PreferencesProvider>
          <AgendaScreen />
        </PreferencesProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
