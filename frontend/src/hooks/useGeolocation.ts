import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Geolocation, type CallbackID } from '@capacitor/geolocation';
import { useAppStore } from '@/stores/useAppStore';
import type { GeoPoint } from '@/types/temple';

export type LocationStatus =
  | 'idle'
  | 'requesting'
  | 'detected'
  | 'permission_denied'
  | 'position_unavailable'
  | 'timeout'
  | 'low_accuracy'
  | 'unsupported'
  | 'error';

const LOW_ACCURACY_THRESHOLD_METERS = 500;

function classifyNativeGeoError(message: string): {
  status: LocationStatus;
  errorMessage: string;
  guidanceMessage: string;
} {
  const lower = message.toLowerCase();
  if (lower.includes('denied') || lower.includes('permission')) {
    return {
      status: 'permission_denied',
      errorMessage: 'Location permission was denied on this device.',
      guidanceMessage:
        'Open Android Settings → Apps → AI Temple Explorer → Permissions → Location → Allow only while using the app.',
    };
  }
  if (
    lower.includes('disabled') ||
    lower.includes('not enabled') ||
    lower.includes('location services') ||
    lower.includes('0007')
  ) {
    return {
      status: 'position_unavailable',
      errorMessage: 'Device GPS / Location Services are turned off.',
      guidanceMessage:
        'Turn on Location in Android Quick Settings or Settings → Location, then tap Refresh GPS.',
    };
  }
  if (lower.includes('timeout') || lower.includes('0010')) {
    return {
      status: 'timeout',
      errorMessage: 'GPS request timed out before getting a fix.',
      guidanceMessage:
        'Move outdoors with a clearer view of the sky and tap Detect GPS again, or pick a manual location.',
    };
  }
  return {
    status: 'error',
    errorMessage: message || 'Unable to read native GPS location.',
    guidanceMessage:
      'Ensure Location Services are enabled and AI Temple Explorer has foreground location access.',
  };
}

/**
 * Platform-aware foreground geolocation hook:
 * - Android: Capacitor Geolocation (`checkPermissions`, `requestPermissions`, `getCurrentPosition`, `watchPosition`).
 * - Web: Browser Geolocation API.
 * - Never performs background tracking and never invents a fake location.
 */
export function useGeolocation() {
  const location = useAppStore((s) => s.location);
  const setLocation = useAppStore((s) => s.setLocation);
  const [status, setStatus] = useState<LocationStatus>(location ? 'detected' : 'idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [guidanceMessage, setGuidanceMessage] = useState<string | null>(null);
  const [isWatching, setIsWatching] = useState(false);

  const nativeWatchIdRef = useRef<CallbackID | null>(null);
  const webWatchIdRef = useRef<number | null>(null);
  const isNative = Capacitor.isNativePlatform();

  const stopWatching = useCallback(async () => {
    if (nativeWatchIdRef.current !== null) {
      const id = nativeWatchIdRef.current;
      nativeWatchIdRef.current = null;
      try {
        await Geolocation.clearWatch({ id });
      } catch {
        // Ignore watch cleanup failures
      }
    }
    if (webWatchIdRef.current !== null && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(webWatchIdRef.current);
      webWatchIdRef.current = null;
    }
    setIsWatching(false);
  }, []);

  useEffect(() => {
    return () => {
      void stopWatching();
    };
  }, [stopWatching]);

  const ensureNativePermission = useCallback(async (): Promise<boolean> => {
    try {
      const current = await Geolocation.checkPermissions();
      if (current.location === 'granted') return true;
      const requested = await Geolocation.requestPermissions({ permissions: ['location'] });
      if (requested.location === 'granted' || requested.coarseLocation === 'granted') {
        return true;
      }
      setStatus('permission_denied');
      setErrorMessage('Location permission was denied on this device.');
      setGuidanceMessage(
        'Open Android Settings → Apps → AI Temple Explorer → Permissions → Location → Allow only while using the app.'
      );
      return false;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to check location permissions.';
      const classified = classifyNativeGeoError(msg);
      setStatus(classified.status);
      setErrorMessage(classified.errorMessage);
      setGuidanceMessage(classified.guidanceMessage);
      return false;
    }
  }, []);

  const applyReading = useCallback(
    (coords: { latitude: number; longitude: number; accuracy: number }, timestamp: number): GeoPoint => {
      const point: GeoPoint = {
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracyMeters: Math.round(coords.accuracy),
        label: 'Current GPS Location',
        source: 'gps',
        timestamp,
      };
      setLocation(point);
      if (coords.accuracy > LOW_ACCURACY_THRESHOLD_METERS) {
        setStatus('low_accuracy');
        setErrorMessage(
          `Low GPS accuracy (±${Math.round(coords.accuracy)} m). Move outdoors or refresh.`
        );
        setGuidanceMessage('Accuracy is above 500 m; verify your position on the map before navigating.');
      } else {
        setStatus('detected');
        setErrorMessage(null);
        setGuidanceMessage(null);
      }
      return point;
    },
    [setLocation]
  );

  const detectLocation = useCallback(async () => {
    setErrorMessage(null);
    setGuidanceMessage(null);
    setStatus('requesting');

    if (isNative) {
      const granted = await ensureNativePermission();
      if (!granted) return null;
      try {
        const position = await Geolocation.getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 12000,
          maximumAge: 15000,
        });
        return applyReading(position.coords, position.timestamp);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to read native GPS location.';
        const classified = classifyNativeGeoError(msg);
        setStatus(classified.status);
        setErrorMessage(classified.errorMessage);
        setGuidanceMessage(classified.guidanceMessage);
        return null;
      }
    }

    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setStatus('unsupported');
      setErrorMessage('Geolocation is not supported by this browser.');
      return null;
    }

    return new Promise<GeoPoint | null>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve(applyReading(position.coords, position.timestamp));
        },
        (error) => {
          switch (error.code) {
            case error.PERMISSION_DENIED:
              setStatus('permission_denied');
              setErrorMessage(
                'Location access denied. Enable permission in browser settings or pick a manual reference point.'
              );
              setGuidanceMessage('Check browser site permissions and allow Location access.');
              break;
            case error.POSITION_UNAVAILABLE:
              setStatus('position_unavailable');
              setErrorMessage(
                'GPS signal or network location is unavailable. Check device location services.'
              );
              break;
            case error.TIMEOUT:
              setStatus('timeout');
              setErrorMessage('Location request timed out. Try again or select a manual starting point.');
              break;
            default:
              setStatus('error');
              setErrorMessage(error.message || 'Unable to detect your location.');
          }
          resolve(null);
        },
        {
          enableHighAccuracy: true,
          timeout: 12000,
          maximumAge: 15000,
        }
      );
    });
  }, [applyReading, ensureNativePermission, isNative]);

  const startWatching = useCallback(async () => {
    await stopWatching();
    setErrorMessage(null);
    setGuidanceMessage(null);
    setStatus('requesting');

    if (isNative) {
      const granted = await ensureNativePermission();
      if (!granted) return;
      try {
        const id = await Geolocation.watchPosition(
          { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 },
          (position, err) => {
            if (err) {
              const classified = classifyNativeGeoError(err.message || 'GPS watch error');
              setStatus(classified.status);
              setErrorMessage(classified.errorMessage);
              setGuidanceMessage(classified.guidanceMessage);
              return;
            }
            if (position) {
              applyReading(position.coords, position.timestamp);
            }
          }
        );
        nativeWatchIdRef.current = id;
        setIsWatching(true);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to start foreground GPS updates.';
        const classified = classifyNativeGeoError(msg);
        setStatus(classified.status);
        setErrorMessage(classified.errorMessage);
        setGuidanceMessage(classified.guidanceMessage);
      }
      return;
    }

    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setStatus('unsupported');
      setErrorMessage('Geolocation is not supported by this browser.');
      return;
    }

    webWatchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        applyReading(position.coords, position.timestamp);
      },
      (error) => {
        setStatus(error.code === error.PERMISSION_DENIED ? 'permission_denied' : 'position_unavailable');
        setErrorMessage(error.message || 'Foreground GPS watch failed.');
        setIsWatching(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
    );
    setIsWatching(true);
  }, [applyReading, ensureNativePermission, isNative, stopWatching]);

  const setManualReference = useCallback(
    (point: GeoPoint) => {
      void stopWatching();
      setLocation({ ...point, source: 'manual' });
      setStatus('detected');
      setErrorMessage(null);
      setGuidanceMessage(null);
    },
    [setLocation, stopWatching]
  );

  const clearLocation = useCallback(() => {
    void stopWatching();
    setLocation(null);
    setStatus('idle');
    setErrorMessage(null);
    setGuidanceMessage(null);
  }, [setLocation, stopWatching]);

  return {
    location,
    status,
    errorMessage,
    guidanceMessage,
    isWatching,
    isNative,
    detectLocation,
    startWatching,
    stopWatching,
    setManualReference,
    clearLocation,
  };
}
