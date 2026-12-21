import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useGeolocation } from '@/hooks/useGeolocation';
import { useAppStore } from '@/stores/useAppStore';

describe('useGeolocation permission & error states', () => {
  beforeEach(() => {
    useAppStore.setState({ location: null });
    vi.restoreAllMocks();
  });

  it('handles permission denied without silently substituting a fake location', async () => {
    const getCurrentPosition = vi.fn((_ok, err) => {
      err({ code: 1, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3, message: 'Denied' });
    });
    Object.defineProperty(globalThis.navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition },
    });

    const { result } = renderHook(() => useGeolocation());
    await act(async () => {
      const point = await result.current.detectLocation();
      expect(point).toBeNull();
    });

    expect(result.current.status).toBe('permission_denied');
    expect(result.current.location).toBeNull();
    expect(result.current.errorMessage).toContain('denied');
  });

  it('handles timeout cleanly', async () => {
    const getCurrentPosition = vi.fn((_ok, err) => {
      err({ code: 3, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3, message: 'Timeout' });
    });
    Object.defineProperty(globalThis.navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition },
    });

    const { result } = renderHook(() => useGeolocation());
    await act(async () => {
      await result.current.detectLocation();
    });

    expect(result.current.status).toBe('timeout');
    expect(result.current.location).toBeNull();
  });

  it('flags low accuracy GPS readings (> 500 m)', async () => {
    const getCurrentPosition = vi.fn((ok) => {
      ok({
        coords: { latitude: 11.401, longitude: 79.695, accuracy: 1200 },
        timestamp: Date.now(),
      });
    });
    Object.defineProperty(globalThis.navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition },
    });

    const { result } = renderHook(() => useGeolocation());
    await act(async () => {
      await result.current.detectLocation();
    });

    expect(result.current.status).toBe('low_accuracy');
    expect(result.current.location?.source).toBe('gps');
    expect(result.current.errorMessage).toContain('Low GPS accuracy');
  });

  it('accepts high-accuracy GPS readings', async () => {
    const getCurrentPosition = vi.fn((ok) => {
      ok({
        coords: { latitude: 11.4005, longitude: 79.6941, accuracy: 18 },
        timestamp: Date.now(),
      });
    });
    Object.defineProperty(globalThis.navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition },
    });

    const { result } = renderHook(() => useGeolocation());
    await act(async () => {
      await result.current.detectLocation();
    });

    expect(result.current.status).toBe('detected');
    expect(result.current.location?.latitude).toBeCloseTo(11.4005);
  });
});
