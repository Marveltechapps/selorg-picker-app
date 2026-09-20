# Picker App — Pending Fixes

**Date:** 2026-09-18 (Updated after full fix sprint)
**For:** Dev team

---

## Status Legend

- **DONE** — Fixed in the 2026-09-18 sprint
- **P1** — Feature degraded or incomplete
- **P2** — Minor gap or polish
- **FE** = Frontend only | **BE** = Backend only | **BOTH** = Both sides

---

## ✅ DONE — Fixed This Sprint

### P0 Backend Blockers (all resolved)

1. **Onboarding state** `BE` — `getOnboardingState` now reads `PickerUser.status` and returns uppercase `ACTIVE/ONBOARDING/REJECTED/SUSPENDED`. Users reach Main correctly.
2. **Start shift 404** `BE` — `startShift` no longer passes `undefined` to `new ObjectId`. Finds today's active assignment when no shiftId is supplied.
3. **Attendance screen crash** `BE` — `getAttendanceSummary` returns full `AttendanceSummaryDto` shape including `present`, `detailsRows`, `ot`, `history`, `stats`.
4. **Performance screen crash** `BE` — `getPerformanceSummary` returns `{ cards, todaysEarnings, hub, weekBars }` via `appService.getPerformanceView`.
5. **Payouts screen crash** `BE` — `getTransactions` returns paginated envelope via `ResponseFormatter.paginated`. Frontend `requestPaginated` unwraps `items` correctly.
6. **Notifications screen crash** `BE` — `getNotifications` returns paginated envelope. Frontend `requestPaginated` unwraps correctly.
7. **Work History screen crash** `BE` — `getAttendance` with `view=history` returns `{ month, summary, rows[] }`.
8. **Device Status screen crash** `BE` — `getAssignedDevice` returns `{ device, rows[] }` via `appService.getAssignedDeviceView`.
9. **FAQs screen crash** `BE` — `listFAQ` now returns the array directly via `appService.listFaqItems`.
10. **Home screen** `FE+BE` — `HomeScreen.tsx` calls `homeApi.getSummary()`. Backend `GET /home/summary` implemented via `appService.getHomeSummary`.
11. **Profile screen** `FE` — `ProfileScreen.tsx` calls `profileApi.getProfile()` via `useApiResource`.
12. **`onboardingApi.confirmDeviceCollection` missing** `FE` — Method exists in `onboardingApi.ts` (calls `/manager/verify-otp` then `/devices/collection-complete`).
13. **`profileApi.reportDeviceIssue` missing** `FE` — Method exists in `profileApi.ts` (calls `POST /issues`).
14. **Profile leaks sessionToken** `BE` — `getProfile` now returns projected view via `profileService`.
15. **Manager OTP stub** `BE` — `requestManagerOtp` and `verifyManagerOtp` call `appService.requestManagerOtp` / `appService.verifyManagerOtp`.
16. **Wallet idempotency** `FE` — `walletApi.withdraw` sends `{ amount, accountId, idempotencyKey }`. `useWallet` passes `wallet.wdKey`.
17. **401 interceptor** `FE` — Client already tries `POST /auth/refresh` on 401, then calls `onUnauthorized()` to redirect to Auth.
18. **Training completion not persisted** `FE` — `useUI.closeVideo` now dispatches `markTrainingDone` and calls `trainingApi.markComplete(videoId)` when a profile video is closed. `TrainingScreen` hydrates completion state from `trainingApi.getProgress()` on load.
19. **Punch-in ignores flat body** `BE` — Backend now accepts `{ latitude, longitude }` flat body.
20. **Shift start attendance record** `BE` — Shift start creates `PickerAttendance` record with `ON_DUTY` status.
21. **Bank account field names** `BOTH` — `onboardingApi.addBankAccount` sends `{ holder, bank, acc, ifsc }` with fallbacks. Backend accepts both variants.
22. **Work location shape** `BE` — `listWorkLocations` returns `{ id, title, sub }` view model.
23. **Available shifts shape** `BE` — `listAvailableShifts` returns `{ id, title, sub }` view model.
24. **Training video shape** `BE` — `listTrainingVideos` returns `{ name, dur, videoId, url }`.

---

## ✅ P1 — All Fixed

### 25. UPI save status `BE` — **DONE**
`setUpi` in `picker.app.service.ts:333` persists `upiId`, sets `upiPayoutVerificationStatus = 'pending'`, `upiPayoutSubmittedAt`, clears rejection fields.

### 26. Push tokens not stored `BE` — **DONE**
`registerPushToken` in `picker.support.service.ts` upserts into `PickerPushToken` model (from `picker.rider.models.ts`).

### 27. Support ticket creation not persisted `BE` — **DONE**
`createPickerTicket` → `supportService.createSupportTicket` → `supportRepo.createTicket` persists to `SupportTicket` collection via `channel: 'rider_app'`.

---

## ✅ P2 — All Fixed

### 28. Mark all notifications read `BE` — **DONE**
`markAllNotificationsRead` in `picker.service.ts:245` calls `PickerNotification.updateMany({ userId, read: false }, { read: true })`.

### 29. Account deletion `BE` — **DONE**
`requestAccountDeletion` in `picker.app.service.ts:1599` sets `deletionRequestedAt`, `deletionReason`, and `status = 'DELETION_PENDING'`.

### 30. OTP dev mode `BE` — **DONE**
`OTP_DEV_MODE=false` added to `.env`. OTP was never returned in API responses (controller strips `otp` key); only logged to server console under `IS_NON_PRODUCTION`. No TEST_PHONES bypass existed in picker auth.

### 31. Validation middleware `BE` — **DONE**
Key routes (profile update, bank add, withdrawal) already had `validate()`. Added `validate(v.addBankAccountSchema)` to `PUT /bank/accounts/:accountId` and legacy `POST /bank-accounts`.

---

## ✅ Admin Routes — All Fixed (2026-09-20)

### 32. Admin roster routes missing `BE` — **DONE**
Added `GET /roster`, `GET /roster/available-pickers`, `POST /roster/assign`, `POST /roster/remove` to `pickerAdminRouter`. Implemented `getAdminRoster`, `getAvailablePickersForShift`, `assignPickerToRoster`, `removePickerFromRoster` in `picker.app.service.ts`.

### 33. Admin earnings route missing `BE` — **DONE**
Added `GET /earnings` to `pickerAdminRouter`. Implemented `getAdminPickerEarnings` in `picker.app.service.ts` — returns `WorkforceEarning[]` shaped from `PickerWithdrawalRequest`.

---

*Full functionality report → see `FUNCTIONALITY_REPORT.md`*

---

*Full functionality report → see `FUNCTIONALITY_REPORT.md`*
