import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nextProvider } from 'react-i18next';
import i18n from '@/i18n';
import App from '@/App';
import { useAppStore } from '@/stores/useAppStore';

// Leaflet SVG <Polyline> cleanup crashes under jsdom; mock Polyline only (real rendering verified live in browser).
vi.mock('react-leaflet', async () => {
  const actual = await vi.importActual<typeof import('react-leaflet')>('react-leaflet');
  return {
    ...actual,
    Polyline: () => null,
  };
});

function renderApp(initialPath = '/') {
  window.history.pushState({}, '', initialPath);
  return render(
    <I18nextProvider i18n={i18n}>
      <App />
    </I18nextProvider>
  );
}

describe('AI Temple Explorer Free-Maps (OSM/OSRM/Overpass) + Gemini Website flows', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    useAppStore.setState({
      language: 'en',
      showSplash: false,
      location: null,
      favouriteIds: ['chidambaram-nataraja'],
      visitedIds: [],
      activeTripTempleIds: ['chidambaram-nataraja', 'thillai-kali-amman'],
      savedTrips: [],
      chatHistory: [],
    });
  });

  it('renders home screen and navigates to Discover with live search filtering', async () => {
    const user = userEvent.setup();
    renderApp('/');

    expect(
      screen.getByRole('heading', { name: /Sacred Chola heritage/i })
    ).toBeInTheDocument();

    await user.click(screen.getAllByRole('link', { name: /Discover/i })[0]);
    expect(screen.getByRole('heading', { name: /Temple Discovery/i })).toBeInTheDocument();
    expect(screen.getByText(/9 temples shown/i)).toBeInTheDocument();

    const searchInput = screen.getByRole('searchbox', { name: /Search temples/i });
    await user.type(searchInput, 'Vishnu');
    await waitFor(() => {
      expect(screen.getByText(/1 temples shown/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/Srimushnam Bhuvaraha Swamy Temple/i)).toBeInTheDocument();
  });

  it('switches UI language to Tamil and Telugu dynamically', async () => {
    const user = userEvent.setup();
    renderApp('/');

    await user.click(screen.getByRole('button', { name: 'தமிழ்' }));
    await waitFor(() => {
      expect(document.documentElement.lang).toBe('ta');
      expect(screen.getAllByText(/சிதம்பரம் நடராஜர் கோவில்/i).length).toBeGreaterThan(0);
    });

    await user.click(screen.getByRole('button', { name: 'తెలుగు' }));
    await waitFor(() => {
      expect(document.documentElement.lang).toBe('te');
      expect(screen.getAllByText(/చిదంబరం నటరాజ ఆలయం/i).length).toBeGreaterThan(0);
    });
  });

  it('validates pilgrimage planner form and saves trip with graceful fallback', async () => {
    const user = userEvent.setup();
    renderApp('/planner');

    expect(screen.getByRole('heading', { name: /AI Pilgrimage Planner/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Save Trip/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/Trip saved to database|Backend unreachable — saved locally/i)
      ).toBeInTheDocument();
    });
  });

  it('displays honest OpenStreetMap handoff disclaimer and links', () => {
    renderApp('/navigate');
    expect(screen.getByText(/provides OpenStreetMap Directions and geo: app handoff/i)).toBeInTheDocument();
    // Without GPS origin, honestly links to OSM pin rather than inventing an origin.
    const pinLink = screen.getByRole('link', { name: /Navigate with OpenStreetMap/i });
    expect(pinLink).toHaveAttribute('href', expect.stringContaining('https://www.openstreetmap.org/?mlat=11.40000&mlon=79.69390'));
    const geoLink = screen.getByRole('link', { name: /geo: App Link/i });
    expect(geoLink).toHaveAttribute('href', expect.stringContaining('geo:11.40000,79.69390'));
  });

  it('builds OpenStreetMap directions URL when GPS/manual origin is set', () => {
    useAppStore.setState({
      location: { latitude: 11.39, longitude: 79.69, source: 'manual', label: 'Test Origin' },
    });
    renderApp('/navigate');
    const dirLink = screen.getByRole('link', { name: /Navigate with OpenStreetMap/i });
    expect(dirLink).toHaveAttribute('href', expect.stringContaining('https://www.openstreetmap.org/directions?'));
  });

  it('renders interactive OpenStreetMap Leaflet map with mandatory contributor attribution', () => {
    renderApp('/map');
    expect(screen.getByLabelText(/OpenStreetMap Interactive Temple Map/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^OpenStreetMap$/i })).toHaveAttribute(
      'href',
      'https://www.openstreetmap.org/copyright'
    );
    expect(screen.getByRole('button', { name: /Load OSRM Road Route/i })).toBeInTheDocument();
  });

  it('refuses to invent first temple as starting location on Planner when GPS is missing', async () => {
    const user = userEvent.setup();
    renderApp('/planner');
    await user.click(screen.getByRole('button', { name: /Optimize Road Route/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/first temple is never substituted as your current location/i)
      ).toBeInTheDocument();
    });
  });

  it('refuses to invent first temple as starting location on Map when GPS is missing', async () => {
    const user = userEvent.setup();
    renderApp('/map');
    await user.click(screen.getByRole('button', { name: /Load OSRM Road Route/i }));
    await waitFor(() => {
      expect(screen.getByText(/Starting location is missing/i)).toBeInTheDocument();
    });
  });

  it('shows OSM Nominatim attribution and does not autocomplete on keystrokes', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    renderApp('/planner');

    expect(
      screen.getByRole('link', { name: /© OpenStreetMap contributors/i })
    ).toBeInTheDocument();

    const callsBefore = fetchSpy.mock.calls.filter(([u]) =>
      String(u).includes('/geocode/search')
    ).length;
    const addrInput = screen.getByRole('textbox', { name: /Search starting address/i });
    await user.type(addrInput, 'Chidambaram');
    const callsAfterTyping = fetchSpy.mock.calls.filter(([u]) =>
      String(u).includes('/geocode/search')
    ).length;
    expect(callsAfterTyping).toBe(callsBefore);
    fetchSpy.mockRestore();
  });

  it('renders deduplicated OpenStreetMap Overpass discoveries on Discover screen', async () => {
    const user = userEvent.setup();
    const origFetch = globalThis.fetch;
    const mockFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/places/nearby')) {
        return new Response(
          JSON.stringify({
            provider: 'osm_overpass_api',
            attribution: '© OpenStreetMap contributors (Overpass API)',
            places: [
              {
                placeId: 'way/1001',
                osmType: 'way',
                osmId: 1001,
                name: 'Thillai Nataraja Temple',
                religion: 'hindu',
                classification: 'hindu_temple',
                address: 'Chidambaram',
                latitude: 11.3994,
                longitude: 79.6936,
                mapsUri: 'https://www.openstreetmap.org/way/1001',
                source: 'osm_overpass_api',
                attribution: '© OpenStreetMap contributors (Overpass API)',
                matchesCuratedId: 'chidambaram-nataraja',
                matchesCuratedName: 'Chidambaram Nataraja Temple',
                matchesCuratedSlug: 'chidambaram-nataraja-temple',
                recordType: 'matches_curated_record',
              },
              {
                placeId: 'node/3003',
                osmType: 'node',
                osmId: 3003,
                name: 'Kollidam Mariamman Koil',
                religion: 'hindu',
                classification: 'hindu_temple',
                address: 'Kollidam',
                latitude: 11.29,
                longitude: 79.72,
                mapsUri: 'https://www.openstreetmap.org/node/3003',
                source: 'osm_overpass_api',
                attribution: '© OpenStreetMap contributors (Overpass API)',
                matchesCuratedId: null,
                recordType: 'osm_overpass_discovery',
              },
            ],
            total: 2,
            cached: false,
            cacheStatus: 'MISS',
            fetchedAt: new Date().toISOString(),
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return origFetch(input, init);
    });
    vi.stubGlobal('fetch', mockFetch);

    renderApp('/discover');
    await user.click(screen.getByRole('button', { name: /Search OpenStreetMap/i }));

    await waitFor(() => {
      expect(screen.getByText(/OSM Overpass Discoveries — New \(1\)/i)).toBeInTheDocument();
      expect(screen.getByText(/Kollidam Mariamman Koil/i)).toBeInTheDocument();
      expect(screen.getByText(/Matched Curated Database Records \(1 deduplicated\)/i)).toBeInTheDocument();
    });
    vi.unstubAllGlobals();
  });
});
