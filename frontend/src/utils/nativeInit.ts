import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Keyboard, KeyboardResize } from '@capacitor/keyboard';

/**
 * Configures native Android UI chrome (status bar, splash screen, keyboard resize).
 * Safe no-op on web browsers.
 */
export async function initNativeShell(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

  try {
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setBackgroundColor({ color: '#0B3328' });
    await StatusBar.setStyle({ style: Style.Dark });
  } catch {
    // Non-fatal on devices/API levels where StatusBar API differs
  }

  try {
    await Keyboard.setResizeMode({ mode: KeyboardResize.Body });
  } catch {
    // Non-fatal
  }

  try {
    await SplashScreen.hide();
  } catch {
    // Non-fatal
  }
}
