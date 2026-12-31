import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {startTestServer} from './support/app-server.js';

let app;
before(async () => {
  app = await startTestServer({NOW_ISO: '2026-12-14T09:15'});
});
after(async () => {
  await app.stop();
});

test('từ chối hủy lại lịch đã hủy trước đó (TC3)', async () => {
  assert.equal((await app.book({date: '2027-01-20', title: 'Họp hủy hai lần'})).status, 201);
  const target = (await app.listBookings()).find((item) => item.title === 'Họp hủy hai lần');

  const first = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(first.status, 200);

  const second = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(second.status, 409);
  assert.equal(second.body.error, 'Lịch này đã được hủy trước đó');

  const saved = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(saved.status, 'cancelled');
});

test('từ chối hủy chuỗi following từ buổi đã hủy, giữ nguyên các buổi sau (TC4)', async () => {
  const create = await app.book({
    roomId: 2,
    title: 'Chuỗi kiểm tra hủy lặp',
    date: '2027-02-01',
    startTime: '09:00',
    endTime: '10:00',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(create.status, 201);

  const series = (await app.listBookings()).filter((item) => item.title === 'Chuỗi kiểm tra hủy lặp');
  assert.equal(series.length, 3);

  assert.equal((await app.api(`/api/bookings/${series[0].id}/cancel`, 'PATCH', {scope: 'single'})).status, 200);

  const retryFollowing = await app.api(`/api/bookings/${series[0].id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(retryFollowing.status, 409);
  assert.equal(retryFollowing.body.error, 'Lịch này đã được hủy trước đó');

  const afterRetry = (await app.listBookings()).filter((item) => item.title === 'Chuỗi kiểm tra hủy lặp');
  assert.deepEqual(afterRetry.map((item) => item.status), ['cancelled', 'booked', 'booked']);
});

test('từ chối hủy chuỗi following từ buổi đã bắt đầu, giữ nguyên các buổi tương lai (TC4)', async () => {
  const create = await app.book({
    roomId: 3,
    title: 'Chuỗi bắt đầu quá khứ',
    date: '2026-12-14',
    startTime: '09:00',
    endTime: '10:00',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(create.status, 201);

  const series = (await app.listBookings()).filter((item) => item.title === 'Chuỗi bắt đầu quá khứ');
  assert.equal(series.length, 3);

  const response = await app.api(`/api/bookings/${series[0].id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(response.status, 409);
  assert.equal(response.body.error, 'Không thể hủy lịch đã bắt đầu');

  const afterAttempt = (await app.listBookings()).filter((item) => item.title === 'Chuỗi bắt đầu quá khứ');
  assert.deepEqual(afterAttempt.map((item) => item.status), ['booked', 'booked', 'booked']);
});

test('cho phép hủy chuỗi following từ buổi tương lai đang đặt, chỉ hủy từ buổi đó trở đi (TC4)', async () => {
  const create = await app.book({
    roomId: 3,
    title: 'Chuỗi hủy hợp lệ',
    date: '2027-03-01',
    startTime: '14:00',
    endTime: '15:00',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(create.status, 201);

  const series = (await app.listBookings()).filter((item) => item.title === 'Chuỗi hủy hợp lệ');
  const response = await app.api(`/api/bookings/${series[1].id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(response.status, 200);
  assert.deepEqual(response.body.cancelledIds, [series[1].id, series[2].id]);

  const afterCancel = (await app.listBookings()).filter((item) => item.title === 'Chuỗi hủy hợp lệ');
  assert.deepEqual(afterCancel.map((item) => item.status), ['booked', 'cancelled', 'cancelled']);
});
