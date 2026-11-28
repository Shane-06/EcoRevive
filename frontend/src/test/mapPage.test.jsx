import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import MapPage from '../pages/MapPage';
import mapService from '../services/map.service';
import environmentService from '../services/environment.service';
import speciesService from '../services/species.service';
import suitabilityService from '../services/suitability.service';

describe('Milestone 14 — MapPage End-to-End Integration Tests', () => {
  const mockSpeciesCatalog = {
    species: [
      {
        name: 'Neem',
        soilType: 'Well-drained loam',
        minSpacingMeters: 5.0,
        sunlight: 'Full Sun',
        waterNeed: 'Low-Moderate',
        climateRegion: 'Tropical / Subtropical',
      },
      {
        name: 'Peepal',
        soilType: 'Deep loam',
        minSpacingMeters: 8.0,
        sunlight: 'Full Sun',
        waterNeed: 'Moderate',
        climateRegion: 'Subtropical',
      },
    ],
  };

  const mockEnvironmentData = {
    location: { latitude: 30.65, longitude: 76.78 },
    weather: {
      status: 'available',
      source: 'Open-Meteo',
      data: {
        temperature: 28.5,
        temperatureUnit: '°C',
        humidity: 58,
        humidityUnit: '%',
        windSpeed: 10.5,
        windSpeedUnit: 'km/h',
        condition: 'Clear sky',
        forecast: { maxTemp: 33.0, minTemp: 22.0 },
      },
    },
    soil: {
      status: 'available',
      source: 'ISRIC SoilGrids',
      data: {
        ph: 7.1,
        texture: 'Loam',
        clayPercentage: 20.0,
        sandPercentage: 45.0,
        siltPercentage: 35.0,
        organicCarbon: 15.0,
      },
    },
  };

  const mockSuitabilityData = {
    species: 'Neem',
    location: { latitude: 30.65, longitude: 76.78 },
    overall: {
      status: 'suitable',
      explanation: 'All environmental parameters meet baseline deterministic rules.',
    },
    checks: {
      soil: { status: 'suitable', reason: 'pH 7.1 and Loam texture are compatible.' },
      sunlight: { status: 'suitable', reason: 'Full sun supported.' },
      water: { status: 'suitable', reason: 'Supported humidity.' },
      spacing: { status: 'suitable', reason: '5.0m spacing required.' },
    },
  };

  const mockTreeViewportData = {
    trees: [
      {
        treeId: 'TRE-2026-00001',
        species: 'Neem',
        latitude: 30.65,
        longitude: 76.78,
        status: 'Verified',
      },
    ],
    pagination: { total: 1, page: 1, pageSize: 50, totalPages: 1 },
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(speciesService, 'getSpeciesCatalog').mockResolvedValue(mockSpeciesCatalog);
    vi.spyOn(environmentService, 'getEnvironment').mockResolvedValue(mockEnvironmentData);
    vi.spyOn(suitabilityService, 'assessSuitability').mockResolvedValue(mockSuitabilityData);
    vi.spyOn(mapService, 'getTreesInViewport').mockResolvedValue(mockTreeViewportData);
  });

  it('should render the MapPage with title, search bar, and map container', async () => {
    render(<MapPage />);

    expect(screen.getByRole('heading', { name: 'Environmental Map', level: 1 })).toBeInTheDocument();
    expect(screen.getByTestId('leaflet-map')).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Lat/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Lng/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(speciesService.getSpeciesCatalog).toHaveBeenCalled();
      expect(environmentService.getEnvironment).toHaveBeenCalled();
      expect(suitabilityService.assessSuitability).toHaveBeenCalled();
    });
  });

  it('should render environment data when environment tab is active', async () => {
    render(<MapPage />);

    await waitFor(() => {
      expect(screen.getByText('Atmospheric Weather')).toBeInTheDocument();
      expect(screen.getByText('28.5 °C')).toBeInTheDocument();
      expect(screen.getByText('58 %')).toBeInTheDocument();
      expect(screen.getByText('Soil Properties (0–5cm)')).toBeInTheDocument();
      expect(screen.getByText('7.1')).toBeInTheDocument();
    });

    const map = screen.getByRole('region', { name: 'Tree map and coordinates' });
    const analysis = screen.getByRole('region', { name: 'Site analysis' });
    expect(map.compareDocumentPosition(analysis) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(map.querySelector('a[href="#site-analysis"]')).toHaveTextContent('View site analysis');
    expect(analysis).toHaveAttribute('id', 'site-analysis');
    expect(analysis).toContainElement(screen.getByTestId('environment-panel'));
  });

  it('should switch to Suitability tab and display deterministic evaluation', async () => {
    render(<MapPage />);

    await waitFor(() => {
      expect(screen.getByText('Atmospheric Weather')).toBeInTheDocument();
    });

    const suitabilityTabBtn = screen.getByRole('button', { name: /suitability/i });
    fireEvent.click(suitabilityTabBtn);

    await waitFor(() => {
      expect(screen.getByTestId('suitability-panel')).toBeInTheDocument();
      expect(screen.getByTestId('overall-status-suitable')).toBeInTheDocument();
      expect(screen.getByText(/pH 7.1 and Loam texture are compatible/i)).toBeInTheDocument();
    });
  });

  it('should switch to Species tab and display species catalog overview', async () => {
    render(<MapPage />);

    await waitFor(() => {
      expect(screen.getByText('Atmospheric Weather')).toBeInTheDocument();
    });

    const speciesTabBtn = screen.getByRole('button', { name: /species/i });
    fireEvent.click(speciesTabBtn);

    await waitFor(() => {
      expect(screen.getByText('Species Catalog Overview')).toBeInTheDocument();
      expect(screen.getByText(/EcoRevive supports 10 canonical native tree species/i)).toBeInTheDocument();
    });
  });

  it('should validate invalid coordinate inputs in search form', async () => {
    render(<MapPage />);

    await waitFor(() => {
      expect(screen.getByText('Atmospheric Weather')).toBeInTheDocument();
    });

    const latInput = screen.getByPlaceholderText(/Lat/i);
    const assessBtn = screen.getByRole('button', { name: /assess/i });

    // Enter out-of-range latitude (e.g. 120)
    fireEvent.change(latInput, { target: { value: '120' } });
    fireEvent.click(assessBtn);

    expect(screen.getByText(/Latitude must be a valid number between -90 and 90/i)).toBeInTheDocument();
  });

  it('should update location and trigger environment/suitability queries on valid coordinate submit', async () => {
    render(<MapPage />);

    await waitFor(() => {
      expect(screen.getByText('Atmospheric Weather')).toBeInTheDocument();
    });

    const latInput = screen.getByPlaceholderText(/Lat/i);
    const lngInput = screen.getByPlaceholderText(/Lng/i);
    const assessBtn = screen.getByRole('button', { name: /assess/i });

    fireEvent.change(latInput, { target: { value: '28.61' } });
    fireEvent.change(lngInput, { target: { value: '77.20' } });
    fireEvent.click(assessBtn);

    await waitFor(() => {
      expect(environmentService.getEnvironment).toHaveBeenCalledWith({ lat: 28.61, lng: 77.2 }, expect.objectContaining({ signal: expect.any(AbortSignal) }));
      expect(suitabilityService.assessSuitability).toHaveBeenCalledWith({
        lat: 28.61,
        lng: 77.2,
        species: 'Neem',
      });
    });
  });

  it('Milestone 4: should prevent duplicate initial environment queries on mount', async () => {
    render(<MapPage />);

    await waitFor(() => {
      expect(screen.getByText('Atmospheric Weather')).toBeInTheDocument();
    });

    // Exactly 1 initial query for environment
    expect(environmentService.getEnvironment).toHaveBeenCalledTimes(1);
    expect(suitabilityService.assessSuitability).toHaveBeenCalledTimes(1);
  });

  it('Milestone 4: should not re-query environment provider when only species selection changes', async () => {
    render(<MapPage />);

    await waitFor(() => {
      expect(screen.getByText('Atmospheric Weather')).toBeInTheDocument();
    });

    expect(environmentService.getEnvironment).toHaveBeenCalledTimes(1);

    // Switch to Suitability tab
    const suitabilityTabBtn = screen.getByRole('button', { name: /suitability/i });
    fireEvent.click(suitabilityTabBtn);

    await waitFor(() => {
      expect(screen.getByTestId('suitability-panel')).toBeInTheDocument();
    });

    // Select Peepal from species selector dropdown
    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: 'Peepal' } });

    await waitFor(() => {
      expect(suitabilityService.assessSuitability).toHaveBeenCalledWith({
        lat: 30.65,
        lng: 76.78,
        species: 'Peepal',
      });
    });

    // Environment service was NOT called again!
    expect(environmentService.getEnvironment).toHaveBeenCalledTimes(1);
  });

  it('Milestone 4: should protect against stale responses from previous coordinate requests', async () => {
    let resolveFirst;
    const slowFirstPromise = new Promise((resolve) => {
      resolveFirst = resolve;
    });

    // Mock initial load normally, then delay next call
    render(<MapPage />);

    await waitFor(() => {
      expect(screen.getByText('Atmospheric Weather')).toBeInTheDocument();
    });

    // Next call will be slow
    environmentService.getEnvironment.mockImplementationOnce(() => slowFirstPromise);

    const latInput = screen.getByPlaceholderText(/Lat/i);
    const lngInput = screen.getByPlaceholderText(/Lng/i);
    const assessBtn = screen.getByRole('button', { name: /assess/i });

    // Submit slow request A (25.0, 75.0)
    fireEvent.change(latInput, { target: { value: '25.0' } });
    fireEvent.change(lngInput, { target: { value: '75.0' } });
    fireEvent.click(assessBtn);

    // Immediately submit fast request B (26.0, 76.0)
    environmentService.getEnvironment.mockResolvedValueOnce({
      ...mockEnvironmentData,
      location: { latitude: 26.0, longitude: 76.0 },
      weather: {
        ...mockEnvironmentData.weather,
        data: { ...mockEnvironmentData.weather.data, temperature: 99.0 },
      },
    });

    fireEvent.change(latInput, { target: { value: '26.0' } });
    fireEvent.change(lngInput, { target: { value: '76.0' } });
    fireEvent.click(assessBtn);

    // Fast request B finishes and renders 99 °C
    await waitFor(() => {
      expect(screen.getByText('99 °C')).toBeInTheDocument();
    });

    // Slow request A finishes with 11 °C later
    resolveFirst({
      ...mockEnvironmentData,
      location: { latitude: 25.0, longitude: 75.0 },
      weather: {
        ...mockEnvironmentData.weather,
        data: { ...mockEnvironmentData.weather.data, temperature: 11.0 },
      },
    });

    // Stale response must be discarded; 99 °C remains
    expect(screen.getByText('99 °C')).toBeInTheDocument();
    expect(screen.queryByText('11 °C')).not.toBeInTheDocument();
  });
});
