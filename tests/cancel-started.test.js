import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {startTestServer} from './support/app-server.js';

let app;
before(async () => {
  app = await startTestServer({NOW_ISO: '2026-12-14T09:30'});
});
after(async () => {
  await app.stop();
});

test('từ chối hủy lịch đã bắt đầu trong quá khứ (TC1)', async () => {
  const started = (await app.listBookings()).find(
    (item) => item.title === 'Họp nhóm tuần' && item.date === '2026-12-14',
  );
  assert.ok(started, 'Cần có lịch mẫu Họp nhóm tuần ngày 2026-12-14');

  const response = await app.api(`/api/bookings/${started.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 409);
  assert.equal(response.body.error, 'Không thể hủy lịch đã bắt đầu');

  const afterAttempt = (await app.listBookings()).find((item) => item.id === started.id);
  assert.equal(afterAttempt.status, 'booked');
});

test('từ chối hủy lịch tại đúng phút bắt đầu (TC1)', async () => {
  const create = await app.book({
    roomId: 2,
    title: 'Họp đúng giờ bắt đầu',
    date: '2026-12-14',
    startTime: '09:30',
    endTime: '10:30',
  });
  assert.equal(create.status, 201);
  const exact = (await app.listBookings()).find((item) => item.title === 'Họp đúng giờ bắt đầu');

  const response = await app.api(`/api/bookings/${exact.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 409);
  assert.equal(response.body.error, 'Không thể hủy lịch đã bắt đầu');

  const afterAttempt = (await app.listBookings()).find((item) => item.id === exact.id);
  assert.equal(afterAttempt.status, 'booked');
});

test('cho phép hủy lịch chưa bắt đầu và mở lại khung giờ (TC2)', async () => {
  const create = await app.book({
    roomId: 1,
    title: 'Họp sắp diễn ra',
    date: '2026-12-14',
    startTime: '10:00',
    endTime: '11:00',
  });
  assert.equal(create.status, 201);
  const upcoming = (await app.listBookings()).find((item) => item.title === 'Họp sắp diễn ra');

  const cancelResponse = await app.api(`/api/bookings/${upcoming.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(cancelResponse.status, 200);
  assert.deepEqual(cancelResponse.body.cancelledIds, [upcoming.id]);

  const saved = (await app.listBookings()).find((item) => item.id === upcoming.id);
  assert.equal(saved.status, 'cancelled');

  const rebook = await app.book({
    roomId: 1,
    title: 'Đặt lại khung giờ đã mở',
    date: '2026-12-14',
    startTime: '10:00',
    endTime: '11:00',
  });
  assert.equal(rebook.status, 201);
});
