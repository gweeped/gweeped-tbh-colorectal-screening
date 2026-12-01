// =============================================================================
// Component Tests: Colorectal Screening Dashboard & AppHeader
// =============================================================================

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ColorectalScreeningDashboard from '@/pages/ColorectalScreeningDashboard';
import { AppHeader } from '@/components/layout/AppHeader';

// Mock Recharts ResponsiveContainer so charts render predictably in jsdom
vi.mock('recharts', async () => {
  const actual = await vi.importActual<typeof import('recharts')>('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
      <div style={{ width: 600, height: 300 }}>{children}</div>
    ),
  };
});

const mockUseBmsSessionContext = vi.fn();
vi.mock('@/contexts/BmsSessionContext', () => ({
  useBmsSessionContext: () => mockUseBmsSessionContext(),
}));

const mockDownloadCsv = vi.fn();
const mockDownloadXlsx = vi.fn();
vi.mock('@/utils/exportRecords', () => ({
  downloadScreeningCsv: (...args: unknown[]) => mockDownloadCsv(...args),
  downloadScreeningXlsx: (...args: unknown[]) => mockDownloadXlsx(...args),
}));

const mockFetchDashboard = vi.fn();
vi.mock('@/services/colorectalScreening', async () => {
  const actual = await vi.importActual<typeof import('@/services/colorectalScreening')>(
    '@/services/colorectalScreening',
  );
  return {
    ...actual,
    fetchColorectalScreeningDashboard: (...args: unknown[]) => mockFetchDashboard(...args),
  };
});

const sampleData = {
  kpis: {
    totalTargetPopulation: 5281,
    totalScreened: { current: 180, previous: 120, changePercent: 50 },
    occultBloodLabCount: { current: 182, previous: 120, changePercent: 51.7 },
    z121DiagCount: { current: 151, previous: 100, changePercent: 51 },
    positiveCount: { current: 45, previous: 30, changePercent: 50 },
    negativeCount: { current: 130, previous: 85, changePercent: 52.9 },
    positiveRatePercent: 24.7,
    coverageRatePercent: 3.4,
    latestLabDate: '2026-11-24',
    latestDiagDate: '2026-11-23',
  },
  monthlyTrend: [
    {
      month: '2026-11',
      totalScreened: 20,
      negativeCount: 15,
      positiveCount: 4,
      otherCount: 1,
      z121Count: 18,
    },
  ],
  labSummary: {
    total: 182,
    negativeCount: 130,
    positiveCount: 45,
    pendingCount: 7,
    otherCount: 0,
    breakdown: [
      { resultLabel: 'Negative', labItemName: 'Occult blood', category: 'negative' as const, count: 130, percentage: 71.4 },
      { resultLabel: 'Positive', labItemName: 'Occult blood', category: 'positive' as const, count: 45, percentage: 24.7 },
    ],
  },
  topCommunities: [
    {
      villageId: '1',
      villageMoo: '1',
      villageName: 'ตาบาปอเย๊าะ',
      targetPopulation: 510,
      screenedCount: 46,
      positiveCount: 17,
      z121Count: 45,
      coveragePercent: 9,
    },
  ],
  records: [
    {
      maskedHn: '01***62',
      age: 57,
      sex: 'หญิง',
      villageName: 'ตาบาปอเย๊าะ',
      labItemName: 'Occult blood',
      labOrderDate: '2026-11-19',
      labReportDate: '2026-11-19',
      labResult: 'Positive',
      resultCategory: 'positive' as const,
      z121DiagDate: '2026-11-19',
    },
  ],
  lastUpdatedAt: new Date(2026, 11, 1, 14, 10),
};

describe('AppHeader & ColorectalScreeningDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseBmsSessionContext.mockReturnValue({
      session: {
        sessionId: 'abc',
        apiUrl: 'https://test.hosxp.net',
        bearerToken: 'token',
        databaseType: 'postgresql',
        databaseName: 'tkbhosxpxe',
        expirySeconds: 36000,
        connectedAt: new Date(),
        userInfo: {
          name: 'เจ้าหน้าที่คัดกรอง',
          position: 'พยาบาล',
          positionId: 1,
          hospitalCode: '11435',
          doctorCode: '001',
          department: 'PCU',
          location: 'รพ.ตากใบ',
          isHrAdmin: false,
          isDirector: false,
        },
        systemInfo: { version: '1.0', environment: 'production' },
        isLocalApi: false,
      },
      sessionState: 'connected',
      executeQuery: vi.fn(),
      disconnectSession: vi.fn(),
    });
  });

  it('MUST render Thai app title and subtitle in Navbar without extra nav links', () => {
    render(
      <MemoryRouter>
        <AppHeader />
      </MemoryRouter>,
    );

    expect(screen.getByText('คัดกรองมะเร็งลำไส้')).toBeInTheDocument();
    expect(screen.getByText('ระบบคัดกรองประชากรในเขต • HOSxP')).toBeInTheDocument();
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'หน้าหลัก' })).toBeInTheDocument();
  });

  it('MUST render KPIs, Thai BE dates, comma numbers, communities, and masked HN', async () => {
    mockFetchDashboard.mockResolvedValueOnce(sampleData);

    render(<ColorectalScreeningDashboard />);

    await waitFor(() => {
      expect(screen.getByText('5,281')).toBeInTheDocument();
    });

    expect(screen.getByText('ระบบคัดกรองมะเร็งลำไส้ใหญ่และไส้ตรง')).toBeInTheDocument();
    expect(screen.getByText(/24 พ\.ย\. 2569/)).toBeInTheDocument();
    expect(screen.getByText(/23 พ\.ย\. 2569/)).toBeInTheDocument();
    expect(screen.getByText('หมู่ 1 ตาบาปอเย๊าะ')).toBeInTheDocument();
    expect(screen.getByText('01***62')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'ดาวน์โหลด Excel' }));
    expect(mockDownloadXlsx).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'ดาวน์โหลด CSV' }));
    expect(mockDownloadCsv).toHaveBeenCalledTimes(1);
  });

  it('MUST show Thai error message and retry button when fetch fails', async () => {
    mockFetchDashboard
      .mockRejectedValueOnce(new Error('เชื่อมต่อฐานข้อมูลไม่ได้'))
      .mockResolvedValueOnce(sampleData);

    render(<ColorectalScreeningDashboard />);

    await waitFor(() => {
      expect(screen.getByText('เชื่อมต่อฐานข้อมูลไม่ได้')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /ลองใหม่/ }));

    await waitFor(() => {
      expect(screen.getByText('5,281')).toBeInTheDocument();
    });
  });

  it('MUST show empty state guidance when no screening records exist', async () => {
    mockFetchDashboard.mockResolvedValueOnce({
      ...sampleData,
      kpis: {
        ...sampleData.kpis,
        totalScreened: { current: 0, previous: 0, changePercent: 0 },
        occultBloodLabCount: { current: 0, previous: 0, changePercent: 0 },
        z121DiagCount: { current: 0, previous: 0, changePercent: 0 },
        positiveCount: { current: 0, previous: 0, changePercent: 0 },
        negativeCount: { current: 0, previous: 0, changePercent: 0 },
      },
      monthlyTrend: [],
      topCommunities: [],
      records: [],
    });

    render(<ColorectalScreeningDashboard />);

    await waitFor(() => {
      expect(
        screen.getByText('ไม่พบข้อมูลการคัดกรอง Occult blood หรือ Diag Z121 ในช่วงเวลาที่เลือก'),
      ).toBeInTheDocument();
    });
  });

  it('MUST allow changing date preset and age range filter', async () => {
    mockFetchDashboard.mockResolvedValue(sampleData);

    render(<ColorectalScreeningDashboard />);

    await waitFor(() => {
      expect(mockFetchDashboard).toHaveBeenCalledTimes(1);
    });

    fireEvent.click(screen.getByRole('button', { name: '30 วัน' }));
    await waitFor(() => {
      expect(mockFetchDashboard).toHaveBeenCalledTimes(2);
    });

    fireEvent.click(screen.getByRole('button', { name: '45–75 ปี' }));
    await waitFor(() => {
      expect(mockFetchDashboard).toHaveBeenCalledTimes(3);
    });
    const lastCallFilter = mockFetchDashboard.mock.calls[2][2];
    expect(lastCallFilter.minAge).toBe(45);
    expect(lastCallFilter.maxAge).toBe(75);
  });
});
