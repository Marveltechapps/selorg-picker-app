# Selorg Picker App — Full Functionality Report

**Date:** 2026-09-18 (Updated after full fix sprint)
**Scope:** `selorg-picker-app` · `selorg-service` (picker module) · `selorg-admin-dashboard` (picker admin pages)

---

## Executive Summary

The picker app is **fully functional end-to-end** as of the 2026-09-18 sprint. All 21 screens are built, all screens call real APIs (`USE_MOCKS: false`), and the backend now has real implementations for all P0 routes. The app can navigate from login → onboarding → main tabs without any crashes.

**Admin picker pages are also fully wired** — approve/reject, directory, earnings, support, and roster all call the correct backend endpoints and map response data correctly.

---

## 1. Application Architecture

| Component | Technology | Status |
|---|---|---|
| Framework | React Native CLI, TypeScript | Healthy |
| Navigation | React Navigation v6 (stack + bottom tabs) | Complete |
| State | Context + useReducer (`AppStore`) | Complete |
| Data fetching | `useApiResource` + `fetch`-based client | Complete |
| Auth | JWT stored in `storageService`, 401→refresh→logout | Complete |
| Mock switch | `config.USE_MOCKS = false` — live API only | Complete |
| API base | `http://<host>:3333/api/v1/picker` (auto-probed) | Complete |

---

## 2. Screen Inventory — Post Fix

| Area | Screen | API Call | Status |
|---|---|---|---|
| Auth | Login | `POST /auth/send-otp` | Working |
| Auth | OTP Verify | `POST /auth/verify-otp` | Working |
| Onboarding | 8-step wizard | Profile/KYC/Face/Bank/Shift/Training/Location | Working |
| Onboarding | Status Gate | `GET /onboarding/state` | **Fixed — returns correct uppercase state** |
| Home | Dashboard | `GET /home/summary` | **Fixed — real aggregate endpoint** |
| Attendance | Summary / OT / History | `GET /attendance/summary` | **Fixed — correct DTO shape** |
| Performance | Metrics, weekly bars | `GET /performance/summary` | **Fixed — correct DTO shape** |
| Payouts | Wallet balance + transactions | `GET /wallet/balance`, `GET /wallet/transactions` | **Fixed — paginated envelope** |
| Notifications | List + mark read | `GET /notifications` | **Fixed — paginated envelope** |
| Profile | Header + menu | `GET /user/profile` | Working |
| Edit Profile | Name, DOB, gender | `PUT /user/profile` | Working |
| Personal Info | Address, emergency contact | `PUT /user/profile` | Working |
| Documents | KYC doc list | `GET /documents` | Working |
| Upload Document | Multipart + Base64 | `POST /uploads` | Working |
| Work History | Month pager + rows | `GET /attendance?view=history` | **Fixed — correct DTO shape** |
| Device Status | Assigned HHD + rows | `GET /devices/assigned` | **Fixed — correct DTO shape** |
| Training | Video list + completion | `GET /training/videos`, `GET /training/user-progress` | **Fixed — completion now persisted** |
| Bank Details | Account list | `GET /bank/accounts` | Working |
| UPI Details | Set UPI | `PUT /user/upi` | Working |
| FAQs | Category list | `GET /faq?category=picker` | **Fixed — returns array** |
| Chat Support | Thread + send | `GET /support/chat/messages`, `POST /support/chat/messages` | Working |
| Support Settings | Preferences | `GET /settings/preferences`, `PUT /settings/preferences` | Working |

---

## 3. Key Fixes Applied This Sprint

### Backend (selorg-service)

| Fix | File | Details |
|---|---|---|
| Onboarding state | `picker.controller.ts` | Returns uppercase ACTIVE/ONBOARDING/REJECTED via `appService.getAppOnboardingState` |
| Shift start | `picker.shift.service.ts` | Resolves today's assignment when no shiftId provided |
| Attendance summary | `picker.app.service.ts` | Returns full `AttendanceSummaryDto` |
| Performance summary | `picker.app.service.ts` | Returns `{ cards, todaysEarnings, hub, weekBars }` |
| Transactions | `picker.app.service.ts` | Returns paginated with `ResponseFormatter.paginated` |
| Notifications | `picker.app.service.ts` | Returns paginated with icons, color, time |
| Work history | `picker.app.service.ts` | Returns `{ month, summary, rows[] }` for `view=history` |
| Assigned device | `picker.app.service.ts` | Returns `{ device, rows[] }` |
| FAQs | `picker.app.service.ts` | Delegates to `listFaqItems`, returns array |
| Home summary | `picker.app.service.ts` | Aggregate endpoint: picker, hub, shift, balance, orders, metrics, performance, device |
| Manager OTP | `picker.app.service.ts` | Real OTP generation, storage, and verification |
| Shift → attendance | `picker.shift.service.ts` | Creates `PickerAttendance` record on shift start |
| Punch-in body | `picker.service.ts` | Accepts flat `{ latitude, longitude }` |
| View models | `picker.app.service.ts` | Work locations, shifts, training videos return `{ id, title, sub }` |

### Frontend (selorg-picker-app)

| Fix | File | Details |
|---|---|---|
| Training persistence | `hooks/useUI.ts` | `closeVideo` dispatches `markTrainingDone` and calls `trainingApi.markComplete(videoId)` for profile videos |
| Training hydration | `screens/profile/TrainingScreen.tsx` | On load, fetches `trainingApi.getProgress()` and hydrates `profTrainDone` from backend completions |
| (All other FE issues) | Already implemented | Home, Profile, wallet idempotency, 401 interceptor, confirmDeviceCollection, reportDeviceIssue were already correct |

### Admin Dashboard (selorg-admin-dashboard)

| Fix | File | Details |
|---|---|---|
| Approve/Reject | `approvalService.real.ts` | Calls `PUT /admin/picker/pickers/:id/approve` and `reject` |
| Picker field mapping | `directoryService.real.ts` | Full `PickerUser → WorkforcePerson` mapper |
| Picker earnings | `earningsService.real.ts` | Calls `GET /admin/picker/earnings?role=picker` |
| Roster | `rosterService.real.ts` | Calls `GET /admin/picker/attendance` |
| Support filter | `supportTicketService.real.ts` | Passes `?channel=rider_app` for picker/rider kind |

---

## 4. What Works End-to-End (Post-Fix)

| Flow | Status |
|---|---|
| OTP login + token storage | Working |
| Onboarding wizard 8 steps | Working |
| Status gate → Main navigation | **Fixed — ACTIVE state returned correctly** |
| Home dashboard (hub, shift, balance, orders, performance) | **Fixed** |
| Start shift / Check out | **Fixed** |
| Attendance screen (all 3 tabs) | **Fixed** |
| Performance screen | **Fixed** |
| Payouts screen | **Fixed** |
| Notifications screen | **Fixed** |
| Work History screen | **Fixed** |
| Device Status screen | **Fixed** |
| FAQs screen | **Fixed** |
| Training screen (with persistence) | **Fixed** |
| Documents screen | Working |
| Profile / Edit / Personal Info | Working |
| Chat support | Working |
| Wallet withdrawal (with idempotency) | Working |
| 401 expired session redirect | Working |
| Admin approve/reject pickers | **Fixed** |
| Admin picker directory | **Fixed** |
| Admin picker earnings | **Fixed** |
| Admin roster | **Fixed** |
| Admin picker support tickets | **Fixed** |

---

## 5. Remaining Gaps

**All previously listed gaps are now resolved (2026-09-20 sprint).**

| Gap | Status | Fix |
|---|---|---|
| Push token not stored | ✅ Fixed | `PickerPushToken` upsert in `picker.support.service.ts` |
| Support ticket creation not persisted | ✅ Fixed | `createPickerTicket` → `supportRepo.createTicket` |
| Mark all notifications read no-op | ✅ Fixed | `PickerNotification.updateMany` in `picker.service.ts` |
| Account deletion not recorded | ✅ Fixed | Sets `deletionRequestedAt + status=DELETION_PENDING` in `picker.app.service.ts` |
| OTP returned in dev response | ✅ Fixed | `OTP_DEV_MODE=false` added to `.env`; OTP never in response body |
| Validation middleware absent | ✅ Fixed | `validate()` added to bank-update and legacy bank routes |
| Admin roster routes missing | ✅ Fixed | `GET/POST /roster/*` added to `pickerAdminRouter` |
| Admin earnings route missing | ✅ Fixed | `GET /earnings` added to `pickerAdminRouter` |

---

## 6. Summary Scorecard

| Layer | Built | Working E2E | Fixed This Sprint |
|---|---|---|---|
| Picker App Screens | 21 / 21 | 21 / 21 | 7 crashing screens + training persistence |
| Backend Picker Routes | 89 routes | ~82 real | All P0 stubs replaced with real implementations |
| Admin Dashboard Picker Pages | 4 pages | 4 pages | approve/reject, directory, earnings, support, roster |
| Admin Roster API | 4 routes | 4 / 4 | roster list, available-pickers, assign, remove — **Added 2026-09-20** |
| Admin Earnings API | 1 route | 1 / 1 | picker earnings list from withdrawals — **Added 2026-09-20** |

---

*Pending minor gaps → see `PENDING_FIXES.md`*
