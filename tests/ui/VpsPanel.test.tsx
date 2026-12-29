import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import VpsPanel from '@/app/super-admin/infrastructure/VpsPanel';

const mockApiFetch = vi.fn();

vi.mock('@/lib/api/client', () => ({
  apiFetch: (...args: any[]) => mockApiFetch(...args),
}));

describe('VpsPanel live network speed & history charts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders live download/upload speeds, network history charts, and N/A temperature', async () => {
    mockApiFetch.mockResolvedValueOnce({
      demo: false,
      at: '2026-12-29T12:20:00Z',
      name: 'vps-staging-01',
      os: 'Ubuntu 24.04 LTS',
      cores: 2,
      cpu: 28.5,
      ram: 44.2,
      disk: 31.0,
      memory: 8589934592,
      storage: 107374182400,
      uptime: 1280000,
      rx: 1572864,
      tx: 98304,
      rx_display: '1.50 MB/s',
      tx_display: '96.00 KB/s',
      temp: null,
    });

    render(<VpsPanel />);

    await waitFor(() => {
      expect(screen.getByText('vps-staging-01')).toBeInTheDocument();
      expect(screen.getByText('Live readings')).toBeInTheDocument();
      expect(screen.getByText('Download (eth0 RX)')).toBeInTheDocument();
      expect(screen.getByText('Upload (eth0 TX)')).toBeInTheDocument();
      expect(screen.getAllByText('1.50 MB/s').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('96.00 KB/s').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('N/A')).toBeInTheDocument();
    });

    expect(
      screen.getByRole('img', { name: /Download \(eth0 RX\) history/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: /Upload \(eth0 TX\) history/i })
    ).toBeInTheDocument();
  });
});
