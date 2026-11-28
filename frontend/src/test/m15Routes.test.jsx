import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import AppRoutes from '../routes/AppRoutes';
import { AuthProvider } from '../context/AuthContext';
import { storage } from '../utils/storage';
import { STORAGE_KEYS, ROLES } from '../utils/constants';
import treeService from '../services/tree.service';
import verificationService from '../services/verification.service';
import identityService from '../services/identity.service';
import dashboardService from '../services/dashboard.service';
import environmentService from '../services/environment.service';
import mapService from '../services/map.service';
import speciesService from '../services/species.service';
import suitabilityService from '../services/suitability.service';
import { apiClient } from '../api/client';

function CurrentResourceLocation() {
  const { pathname, search, hash } = useLocation();
  return <span data-testid="resource-location" hidden>{pathname}{search}{hash}</span>;
}

function mockMapData() {
  vi.spyOn(mapService, 'getTreesInViewport').mockResolvedValue({ trees: [] });
  vi.spyOn(speciesService, 'getSpeciesCatalog').mockResolvedValue({ species: [] });
  vi.spyOn(environmentService, 'getEnvironment').mockResolvedValue({});
  vi.spyOn(suitabilityService, 'assessSuitability').mockResolvedValue({});
}

const verifiedTree = {
  id: 'tree-1',
  treeId: 'ER-PLT-00001',
  species: 'Neem',
  status: 'Verified',
  plantedOn: '2026-08-30',
  latitude: 30.65,
  longitude: 76.78,
};

function mockPublicIdentity() {
  vi.spyOn(identityService, 'getPublicProfile').mockResolvedValueOnce({ tree: verifiedTree });
  vi.spyOn(identityService, 'getPublicQr').mockResolvedValueOnce({
    treeId: verifiedTree.treeId,
    profileUrl: `http://localhost:5173/tree/${verifiedTree.treeId}`,
    qrDataUrl: 'data:image/png;base64,sample',
  });
}

describe('Milestone 15 — Route Guards & Access Control Tests', () => {
  beforeEach(() => {
    storage.clear();
    vi.restoreAllMocks();
  });

  const renderWithRouter = (initialRoute = '/') => {
    return render(
      <MemoryRouter initialEntries={[initialRoute]}>
        <AuthProvider>
          <AppRoutes />
          <CurrentResourceLocation />
        </AuthProvider>
      </MemoryRouter>
    );
  };

  it('Public Route: should allow unauthenticated access to /tree/:treeId', async () => {
    mockPublicIdentity();
    renderWithRouter('/tree/ER-PLT-00001');

    expect(await screen.findByText('Public Registry View')).toBeInTheDocument();
    expect(screen.getByTestId('qr-code-image')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sign In', exact: true })).toBeInTheDocument();
  });

  it('keeps the contributor workspace when opening a verified tree and its public QR from My Plantations', async () => {
    storage.setItem(STORAGE_KEYS.TOKEN, 'mock-contributor-jwt');
    storage.setItem(STORAGE_KEYS.USER, { id: 'c1', name: 'Contributor Joe', role: ROLES.CONTRIBUTOR });
    vi.spyOn(treeService, 'getMyPlantations').mockResolvedValue({ trees: [verifiedTree] });
    mockPublicIdentity();
    renderWithRouter('/trees');

    const navigation = await screen.findByRole('navigation', { name: 'Contributor navigation' });
    fireEvent.click(await screen.findByRole('link', { name: 'View Public Profile & QR' }));

    expect(await screen.findByRole('heading', { name: 'Tree Profile & QR Code' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Contributor navigation' })).toBe(navigation);
    expect(screen.queryByRole('link', { name: 'Home', exact: true })).not.toBeInTheDocument();
    expect(screen.getByTestId('qr-code-image')).toBeInTheDocument();
    expect(screen.getByTestId('resource-location')).toHaveTextContent('/tree/ER-PLT-00001');

    fireEvent.click(screen.getByRole('link', { name: 'Back to My Plantations' }));
    expect(await screen.findByRole('heading', { name: 'Contributor Plantation Hub' })).toBeInTheDocument();
  });

  it('Protected Contributor Route: should block unauthenticated access to /trees and redirect to /login', () => {
    renderWithRouter('/trees');
    expect(screen.getByText(/Sign In to EcoRevive/i)).toBeInTheDocument();
  });

  it('Protected Contributor Route: should allow authenticated contributor to access /trees', async () => {
    storage.setItem(STORAGE_KEYS.TOKEN, 'mock-contributor-jwt');
    storage.setItem(STORAGE_KEYS.USER, {
      id: 'c1',
      name: 'Contributor Joe',
      email: 'c1@ecorevive.test',
      role: ROLES.CONTRIBUTOR,
    });

    vi.spyOn(treeService, 'getMyPlantations').mockResolvedValueOnce({
      trees: [],
      pagination: { total: 0, page: 1, pageSize: 10, totalPages: 1 },
    });

    renderWithRouter('/trees');

    expect(await screen.findByText('Contributor Plantation Hub')).toBeInTheDocument();
  });

  it('Protected Admin Route: should block unauthenticated access to /admin and redirect to /login', () => {
    renderWithRouter('/admin');
    expect(screen.getByText(/Sign In to EcoRevive/i)).toBeInTheDocument();
  });

  it('Protected Admin Route: should block contributor from accessing /admin/verifications (403)', () => {
    storage.setItem(STORAGE_KEYS.TOKEN, 'mock-contributor-jwt');
    storage.setItem(STORAGE_KEYS.USER, {
      id: 'c1',
      name: 'Contributor Joe',
      email: 'c1@ecorevive.test',
      role: ROLES.CONTRIBUTOR,
    });

    renderWithRouter('/admin/verifications');

    expect(screen.getByText('Access Restricted')).toBeInTheDocument();
    expect(screen.getByText(/You do not have the required role permissions to view this resource/i)).toBeInTheDocument();
  });

  it('Protected Admin Route: should allow authenticated admin to access /admin/verifications', async () => {
    storage.setItem(STORAGE_KEYS.TOKEN, 'mock-admin-jwt');
    storage.setItem(STORAGE_KEYS.USER, {
      id: 'a1',
      name: 'Admin Sarah',
      email: 'admin@ecorevive.test',
      role: ROLES.ADMIN,
    });

    vi.spyOn(verificationService, 'getReviewQueue').mockResolvedValueOnce({
      trees: [],
      pagination: { total: 0, page: 1, pageSize: 10, totalPages: 1 },
    });

    renderWithRouter('/admin/verifications');

    expect(await screen.findByText('Coordinator Verification Hub')).toBeInTheDocument();
  });

  it('opens a saved admin queue filter after sign-in, highlights Verifications, and offers sign-out without a Home link', async () => {
    vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
      data: { token: 'mock-admin-jwt', user: { id: 'a1', name: 'Admin Sarah', role: ROLES.ADMIN } },
    });
    const queue = vi.spyOn(verificationService, 'getReviewQueue').mockResolvedValue({
      trees: [],
      pagination: { total: 11, page: 2, pageSize: 10, totalPages: 2 },
    });

    renderWithRouter('/admin?status=Rejected&page=2');
    fireEvent.click(screen.getByRole('button', { name: 'Admin', exact: true }));
    fireEvent.change(screen.getByLabelText('Email Address'), { target: { value: 'admin@ecorevive.test' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'example-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign In', exact: true }));

    const adminNavigation = await screen.findByRole('navigation', { name: 'Admin navigation' });
    expect(screen.queryByRole('link', { name: 'Home', exact: true })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'EcoRevive admin overview' })).toHaveAttribute('href', '/admin/dashboard');
    expect(within(adminNavigation).getByRole('link', { name: 'Verifications' })).toHaveAttribute('aria-current', 'page');
    expect(await screen.findByRole('button', { name: 'Rejected', pressed: true })).toBeInTheDocument();
    expect(queue).toHaveBeenCalledWith({ status: 'Rejected', page: 2, pageSize: 10 }, expect.objectContaining({ signal: expect.any(AbortSignal) }));

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByRole('heading', { name: 'Sign In to EcoRevive' })).toBeInTheDocument();
    expect(storage.getItem(STORAGE_KEYS.TOKEN)).toBeNull();
  });

  it('keeps the admin navigation mounted while switching to Map and EcoGuide', async () => {
    storage.setItem(STORAGE_KEYS.TOKEN, 'mock-admin-jwt');
    storage.setItem(STORAGE_KEYS.USER, { id: 'a1', name: 'Admin Sarah', role: ROLES.ADMIN });
    vi.spyOn(verificationService, 'getReviewQueue').mockResolvedValue({ trees: [] });
    mockMapData();

    renderWithRouter('/admin/verifications');
    const navigation = await screen.findByRole('navigation', { name: 'Admin navigation' });
    const mapLink = within(navigation).getByRole('link', { name: 'Map' });
    fireEvent.click(mapLink);
    expect(await screen.findByRole('heading', { name: 'Environmental Map' })).toBeInTheDocument();
    expect(mapLink).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('leaflet-map')).toBeInTheDocument();

    const ecoGuideLink = within(navigation).getByRole('link', { name: 'EcoGuide' });
    fireEvent.click(ecoGuideLink);
    expect(await screen.findByRole('heading', { name: 'EcoGuide Assistant' })).toBeInTheDocument();
    expect(ecoGuideLink).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('ecoguide-input')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Admin navigation' })).toBe(navigation);
    expect(screen.queryByRole('link', { name: 'Home', exact: true })).not.toBeInTheDocument();
  });

  it.each([
    ['/map', 'Map', 'Environmental Map'],
    ['/ecoguide', 'EcoGuide', 'EcoGuide Assistant'],
  ])('redirects an admin from %s to the workspace while preserving the link', async (oldPath, label, heading) => {
    storage.setItem(STORAGE_KEYS.TOKEN, 'mock-admin-jwt');
    storage.setItem(STORAGE_KEYS.USER, { id: 'a1', name: 'Admin Sarah', role: ROLES.ADMIN });
    mockMapData();
    const suffix = '?from=bookmark#section';
    renderWithRouter(oldPath + suffix);

    const navigation = await screen.findByRole('navigation', { name: 'Admin navigation' });
    expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
    expect(within(navigation).getByRole('link', { name: label })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('resource-location')).toHaveTextContent(`/admin${oldPath}${suffix}`);
    expect(screen.queryByRole('link', { name: 'Home', exact: true })).not.toBeInTheDocument();
  });

  it.each(['/admin/map', '/admin/ecoguide'])('blocks contributor access to %s', (route) => {
    storage.setItem(STORAGE_KEYS.TOKEN, 'mock-contributor-jwt');
    storage.setItem(STORAGE_KEYS.USER, { id: 'c1', name: 'Contributor Joe', role: ROLES.CONTRIBUTOR });

    renderWithRouter(route);
    expect(screen.getByText('Access Restricted')).toBeInTheDocument();
  });

  it.each([
    [ROLES.CONTRIBUTOR, 'Contributor', '/dashboard'],
    [ROLES.CARETAKER, 'Caretaker', '/monitor'],
  ])('keeps the %s workspace mounted across Map and EcoGuide', async (role, label, route) => {
    storage.setItem(STORAGE_KEYS.TOKEN, 'mock-field-jwt');
    storage.setItem(STORAGE_KEYS.USER, { id: 'field-1', name: 'Field User', role });
    vi.spyOn(dashboardService, 'getMyDashboard').mockResolvedValue({});
    mockMapData();
    renderWithRouter(route);

    const navigation = await screen.findByRole('navigation', { name: `${label} navigation` });
    const map = within(navigation).getByRole('link', { name: 'Map' });
    fireEvent.click(map);
    expect(await screen.findByRole('heading', { name: 'Environmental Map' })).toBeInTheDocument();
    expect(map).toHaveAttribute('aria-current', 'page');
    const guide = within(navigation).getByRole('link', { name: 'EcoGuide' });
    fireEvent.click(guide);
    expect(await screen.findByRole('heading', { name: 'EcoGuide Assistant' })).toBeInTheDocument();
    expect(guide).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('navigation', { name: `${label} navigation` })).toBe(navigation);
  });

  it('opens the contributor registration form directly from the dashboard action', async () => {
    storage.setItem(STORAGE_KEYS.TOKEN, 'mock-contributor-jwt');
    storage.setItem(STORAGE_KEYS.USER, { id: 'c1', name: 'Contributor Joe', role: ROLES.CONTRIBUTOR });
    vi.spyOn(dashboardService, 'getMyDashboard').mockResolvedValue({});
    vi.spyOn(treeService, 'getMyPlantations').mockResolvedValue({ trees: [] });
    vi.spyOn(speciesService, 'getSpeciesCatalog').mockResolvedValue({ species: [{ name: 'Neem' }] });
    renderWithRouter('/dashboard');

    fireEvent.click(await screen.findByRole('link', { name: 'Register Plantation' }));
    expect(await screen.findByRole('heading', { name: 'Register New Plantation' })).toBeInTheDocument();
    expect(screen.getByTestId('plantation-lat-input')).toHaveValue('');
    expect(screen.getByTestId('resource-location')).toHaveTextContent('/trees?view=register');
  });
});
