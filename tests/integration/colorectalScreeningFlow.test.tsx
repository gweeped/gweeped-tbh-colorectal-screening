// =============================================================================
// Integration Tests: Full BMS Session -> Colorectal Screening Dashboard Flow
// =============================================================================

import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import App from '@/App';

vi.mock('recharts', async () => {
  const actual = await vi.importActual<typeof import('recharts')>('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
      <div style={{ width: 600, height: 300 }}>{children}</div>
    ),
  };
});

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'bypass' }));
afterEach(() => {
  server.resetHandlers();
  document.cookie = 'bms-session-id=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
});
afterAll(() => server.close());

describe('Integration: BMS Session URL -> Colorectal Screening Home Page', () => {
  it('MUST connect via URL bms-session-id and render screening dashboard at /', async () => {
    window.history.replaceState({}, '', '/?bms-session-id=TEST-SESSION-GUID');

    server.use(
      http.get('https://hosxp.net/phapi/PasteJSON', () => {
        return HttpResponse.json({
          MessageCode: 200,
          Message: 'OK',
          RequestTime: '2026-12-01T14:00:00Z',
          result: {
            system_info: { version: '1.0.0', environment: 'production' },
            user_info: {
              name: 'ผู้ดูแลระบบ',
              position: 'นักวิชาการ',
              position_id: 1,
              hospital_code: '11435',
              doctor_code: '001',
              department: 'PCU',
              location: 'รพ.ทดสอบ',
              is_hr_admin: false,
              is_director: true,
              bms_url: 'https://test-bms.hosxp.net',
              bms_session_code: 'jwt-test-token',
              bms_database_name: 'tkbhosxpxe',
              bms_database_type: 'PostgreSQL',
            },
            key_value: 'jwt-test-token',
            expired_second: 36000,
          },
        });
      }),
      http.post('http://127.0.0.1:45011/api/sql', () => HttpResponse.error()),
      http.post('https://test-bms.hosxp.net/api/sql', async ({ request }) => {
        const body = (await request.json()) as { sql: string };
        const sql = body.sql;

        if (sql.includes('SELECT VERSION()')) {
          return HttpResponse.json({
            result: {},
            MessageCode: 200,
            Message: 'OK',
            RequestTime: '2026-12-01T14:00:00Z',
            data: [{ version: 'PostgreSQL 13.16' }],
            field: [6],
            field_name: ['version'],
            record_count: 1,
          });
        }
        if (sql.includes('AS target_population') && !sql.includes('village_id')) {
          return HttpResponse.json({
            result: {},
            MessageCode: 200,
            Message: 'OK',
            RequestTime: '2026-12-01T14:00:00Z',
            data: [{ target_population: 3200 }],
            record_count: 1,
          });
        }
        if (sql.includes('AS occult_blood_lab_count')) {
          return HttpResponse.json({
            result: {},
            MessageCode: 200,
            Message: 'OK',
            RequestTime: '2026-12-01T14:00:00Z',
            data: [
              {
                total_screened: 95,
                occult_blood_lab_count: 98,
                positive_count: 12,
                negative_count: 86,
                latest_lab_date: '2026-11-28',
              },
            ],
            record_count: 1,
          });
        }
        if (sql.includes('AS z121_diag_count')) {
          return HttpResponse.json({
            result: {},
            MessageCode: 200,
            Message: 'OK',
            RequestTime: '2026-12-01T14:00:00Z',
            data: [{ z121_diag_count: 88, latest_diag_date: '2026-11-27' }],
            record_count: 1,
          });
        }
        return HttpResponse.json({
          result: {},
          MessageCode: 200,
          Message: 'OK',
          RequestTime: '2026-12-01T14:00:00Z',
          data: [],
          record_count: 0,
        });
      }),
    );

    render(<App />);

    await waitFor(
      () => {
        expect(screen.getByText('ระบบคัดกรองมะเร็งลำไส้ใหญ่และไส้ตรง')).toBeInTheDocument();
      },
      { timeout: 5000 },
    );

    await waitFor(() => {
      expect(screen.getByText('3,200')).toBeInTheDocument();
      expect(screen.getByText(/28 พ\.ย\. 2569/)).toBeInTheDocument();
      expect(screen.getByText(/27 พ\.ย\. 2569/)).toBeInTheDocument();
    });
  });
});
