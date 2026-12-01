# ระบบคัดกรองมะเร็งลำไส้ใหญ่และไส้ตรง (HOSxP Dashboard)

แดชบอร์ดติดตามผลการคัดกรองมะเร็งลำไส้ใหญ่และไส้ตรง (Colorectal Cancer Screening) จากข้อมูลประชากรในเขตรับผิดชอบของ **HOSxP** ผ่าน **BMS Session API** แบบ **Read-only** พร้อมการปกปิดข้อมูลส่วนบุคคล (Privacy-conscious design)

## ความสามารถหลัก (Features)

1. **ตัวกรองช่วงเวลาและช่วงอายุเป้าหมาย**
   - เลือกช่วงเวลาได้ทั้ง `วันนี้`, `7 วัน`, `30 วัน`, `เดือนนี้`, `ปีนี้` หรือ `กำหนดช่วงเอง`
   - เลือกช่วงอายุประชากรเป้าหมายในเขต (`person.house_regist_type_id IN (1, 3)` ที่ยังมีชีวิตและยังไม่จำหน่าย) ได้ทั้งปุ่มลัด (`50–70 ปี (เกณฑ์ สธ.)`, `45–75 ปี`, `60 ปีขึ้นไป`, `ทุกช่วงอายุ`) หรือกำหนดช่วงอายุ `min–max` เอง
2. **KPI สำคัญพร้อมเปรียบเทียบช่วงก่อนหน้า (%)**
   - จำนวนผู้ได้รับการคัดกรองทั้งหมด และอัตราความครอบคลุมประชากรในเขต
   - จำนวนการตรวจ Lab `"Occult blood"` พร้อมวันที่ตรวจล่าสุด (พ.ศ.)
   - จำนวนการวินิจฉัยรหัส ICD-10 `'Z121'` พร้อมวันที่ถูก Diag ล่าสุด (พ.ศ.)
   - สรุปผลตรวจผิดปกติ (`Positive`, สีแดง) เทียบกับผลปกติ (`Negative`, สีเขียว)
3. **แผนภูมิแนวโน้มรายเดือน & สรุปผล Lab Result**
   - กราฟแท่งแสดงแนวโน้มผลคัดกรองรายเดือนแยกตามผลตรวจ (ผลลบ / ผลบวก / รอผล-อื่นๆ) และจำนวนวินิจฉัย `Z121`
   - กราฟโดนัทและรายละเอียดค่าผล Lab ทั้งหมดที่บันทึกในระบบ
4. **TOP 10 ชุมชนที่ได้รับการคัดกรองมากที่สุด**
   - จัดอันดับหมู่บ้าน/ชุมชนในเขต พร้อมจำนวนประชากรเป้าหมาย, จำนวนคัดกรอง, อัตราความครอบคลุม (%), ผลบวก และ `Z121`
5. **รายการตรวจ Occult blood และวันที่ถูก Diag `'Z121'`**
   - แสดงวันที่สั่งตรวจ, วันที่รายงานผล, ผล Lab Result และวันที่ถูก Diag `'Z121'` ในรูปแบบวันที่ พ.ศ.
   - **การจัดการข้อมูลอ่อนไหว:** ไม่ดึง `cid`, `pname`, `fname`, `lname` จากฐานข้อมูล และปิดบังเลข HN เป็นรูปแบบ `***XXXX` ตั้งแต่ระดับ SQL

## Quick Start

```bash
npm install
npm run dev
```

เปิดเบราว์เซอร์ไปที่ `http://localhost:5173/?bms-session-id=YOUR_SESSION_ID`

### Docker

```bash
docker compose up -d
```

เปิดเบราว์เซอร์ไปที่ `http://localhost:3080/?bms-session-id=YOUR_SESSION_ID`

## How It Works

1. ผู้ใช้เปิดแอปพร้อม `?bms-session-id=GUID` (หรือเชื่อมต่อจาก Cookie อายุ 7 วัน / กรอก Session ID ในหน้า Login)
2. แอปเรียก `GET https://hosxp.net/phapi/PasteJSON?Action=GET&code={sessionId}` เพื่อรับ `bms_url`, `bms_session_code` (JWT) และข้อมูลผู้ใช้/โรงพยาบาล
3. แอปตรวจสอบ Local API Gateway ที่ `http://127.0.0.1:45011` ก่อน หากเชื่อมต่อได้จะใช้ local endpoint แทน remote tunnel เพื่อลด latency
4. ตรวจจับชนิดฐานข้อมูล (`MySQL` / `MariaDB` / `PostgreSQL`) อัตโนมัติด้วย `SELECT VERSION()`
5. รันชุด SQL Parameterized Queries (Read-only) ผ่าน `executeSqlViaApiQueued()` เพื่อโหลดข้อมูลแสดงผลในหน้าหลัก

## Project Structure

```text
src/
  services/
    bmsSession.ts            # Session retrieval, parameterized SQL execution, local API probe
    apiQueue.ts              # Concurrency control (max 3), deduplication, retry on 429
    queryBuilder.ts          # MySQL / PostgreSQL SQL expression builder
    colorectalScreening.ts   # Screening SQL builders, result classification, data aggregation
  hooks/
    useBmsSession.ts         # Session state management
    useQuery.ts              # Generic async query lifecycle
    useColorectalScreening.ts # Dashboard filter & data fetching hook
  contexts/
    BmsSessionContext.tsx    # Session provider & auto-connect from URL/cookie
  components/
    ui/                      # shadcn/ui primitives
    layout/                  # AppHeader, AppLayout, LoadingSpinner
    session/                 # LoginForm, SessionExpired, SessionValidator
    dashboard/               # ScreeningFilters, ScreeningKpiCards, ScreeningCharts,
                             # TopCommunitiesCard, ScreeningRecordsTable
  pages/
    ColorectalScreeningDashboard.tsx  # Main home page (/)
  types/
    index.ts                 # BMS Session & SQL API interfaces
    colorectalScreening.ts   # Colorectal screening domain interfaces
  utils/
    sessionStorage.ts        # Cookie CRUD & URL parameter handling
    dateUtils.ts             # Thai Buddhist Era (พ.ศ.) & preset date range helpers
tests/
  unit/                      # Service & utility unit tests
  component/                 # React component tests
  integration/               # Full session -> dashboard flow tests
  api/                       # BMS Session API contract tests
```

## Development & Verification

```bash
npm run dev              # Start dev server (port 5173)
npm test                 # Run all tests (Vitest)
npm run test:unit        # Unit tests only
npm run test:component   # Component tests only
npm run test:integration # Integration tests only
npm run test:api         # API contract tests only
npm run test:coverage    # Coverage report
npm run lint             # ESLint
npm run build            # TypeScript check & production build
```

## HOSxP Tables & BMS Session API Reference

- **Session retrieval**: `GET https://hosxp.net/phapi/PasteJSON?Action=GET&code={sessionId}`
- **SQL execution**: `POST {bms_url}/api/sql` with `Authorization: Bearer {token}` (ใช้ Named Parameter Binding `:param_name`)
- **Read-only tables used**: `person`, `house`, `village`, `lab_head`, `lab_order`, `lab_items`, `ovstdiag`
- **Database support**: รองรับทั้ง MySQL/MariaDB และ PostgreSQL

ดูรายละเอียด API เพิ่มเติมใน [docs/BMS-SESSION-FOR-DEV.md](docs/BMS-SESSION-FOR-DEV.md)

## Pre-Push Checklist สำหรับขึ้น Git / BMS Marketplace

- [ ] แยกโปรเจกต์ `bms-session-id-blank-template` ออกมาเป็น root ของ Git repository (ไม่ซ้อนในโฟลเดอร์ `docs/`)
- [ ] ตรวจสอบว่าไม่มีการ hardcode `bms-session-id` หรือ `.env` ที่มี token จริงในโค้ดที่จะ commit
- [ ] รัน `npm test`, `npm run lint`, และ `npm run build` ผ่านทั้งหมด
- [ ] เตรียม Privacy Policy URL, ไอคอน และ Banner สำหรับกรอกใน Developer Portal (`https://hosxp-marketplace.bmscloud.in.th`)
- [ ] หาก BMS Marketplace แสดงผลแอปผ่าน `<iframe>` จากคนละโดเมน ให้ตรวจสอบค่า `X-Frame-Options` ใน [nginx.conf](nginx.conf) ให้สอดคล้องกับข้อกำหนดของแพลตฟอร์ม
