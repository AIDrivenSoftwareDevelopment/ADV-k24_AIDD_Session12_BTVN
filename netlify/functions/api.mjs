import {randomUUID} from 'node:crypto';
import {getStore} from '@netlify/blobs';
import {generateWeeklyDates} from '../../src/date.js';
import {getCurrentDateTime, hasBookingStarted, validateCancellation} from '../../server/cancel-policy.js';

const ROOMS = [
  {id: 1, name: 'Phòng Sen', capacity: 6},
  {id: 2, name: 'Phòng Trúc', capacity: 10},
  {id: 3, name: 'Phòng Mai', capacity: 20},
];

const INITIAL_BOOKINGS = [
  {id: 1, roomId: 1, owner: 'Nam', title: 'Họp nhóm tuần', date: '2026-12-14', startTime: '09:00', endTime: '10:00', status: 'booked', seriesId: null},
  {id: 2, roomId: 3, owner: 'Nam', title: 'Demo cho khách', date: '2026-12-15', startTime: '14:00', endTime: '15:30', status: 'booked', seriesId: null},
  {id: 3, roomId: 2, owner: 'Hà', title: 'Phỏng vấn', date: '2026-12-14', startTime: '13:30', endTime: '14:30', status: 'booked', seriesId: null},
];

const STORE_NAME = 'meeting-room-bookings-v02';
const STATE_KEY = 'state';

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {'content-type': 'application/json; charset=utf-8'},
  });

async function loadState() {
  const store = getStore({name: STORE_NAME, consistency: 'strong'});
  const existing = await store.get(STATE_KEY, {type: 'json'});
  if (existing && Array.isArray(existing.bookings)) {
    return {store, state: existing};
  }
  const initial = {nextId: 4, bookings: structuredClone(INITIAL_BOOKINGS)};
  await store.setJSON(STATE_KEY, initial);
  return {store, state: initial};
}

function roomNameById(roomId) {
  return ROOMS.find((r) => r.id === Number(roomId))?.name ?? '';
}

function sortBookings(list) {
  return [...list].sort(
    (a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime) || a.id - b.id,
  );
}

export default async function handler(request) {
  const url = new URL(request.url);
  const {pathname} = url;

  if (request.method === 'GET' && pathname === '/api/health') {
    return json({ok: true});
  }

  const {store, state} = await loadState();

  if (request.method === 'GET' && pathname === '/api/rooms') {
    const date = url.searchParams.get('date');
    if (!date) return json(ROOMS);
    const enriched = ROOMS.map((room) => ({
      ...room,
      bookedSlots: state.bookings
        .filter((b) => b.roomId === room.id && b.date === date && b.status === 'booked')
        .sort((a, b) => a.startTime.localeCompare(b.startTime))
        .map((b) => ({startTime: b.startTime, endTime: b.endTime})),
    }));
    return json(enriched);
  }

  if (request.method === 'GET' && pathname === '/api/bookings') {
    const owner = url.searchParams.get('owner');
    const filtered = owner ? state.bookings.filter((b) => b.owner === owner) : state.bookings;
    const rows = sortBookings(filtered).map((b) => ({
      ...b,
      roomName: roomNameById(b.roomId),
    }));
    return json(rows);
  }

  if (request.method === 'POST' && pathname === '/api/bookings') {
    const payload = await request.json();
    const {
      roomId,
      owner,
      title,
      date,
      startTime,
      endTime,
      repeatWeekly = false,
      weeks,
      skipConflicts = false,
    } = payload;

    const numericRoomId = Number(roomId);
    const isValidDate = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date);
    if (!numericRoomId || !owner || !title || !isValidDate || !startTime || !endTime || endTime <= startTime) {
      return json({error: 'Thông tin chưa hợp lệ'}, 400);
    }

    const hasClash = (targetDate) =>
      state.bookings.some(
        (b) =>
          b.roomId === numericRoomId &&
          b.date === targetDate &&
          b.status === 'booked' &&
          b.startTime < endTime &&
          b.endTime > startTime,
      );

    if (!repeatWeekly) {
      if (hasClash(date)) return json({error: 'Phòng đã có người đặt trong giờ này'}, 409);
      state.bookings.push({
        id: state.nextId++,
        roomId: numericRoomId,
        owner,
        title,
        date,
        startTime,
        endTime,
        status: 'booked',
        seriesId: null,
      });
      await store.setJSON(STATE_KEY, state);
      return json({ok: true}, 201);
    }

    if (!Number.isInteger(weeks) || weeks < 2 || weeks > 12) {
      return json({error: 'Số tuần lặp phải là số nguyên từ 2 đến 12'}, 400);
    }

    const candidateDates = generateWeeklyDates(date, weeks);
    const conflictDates = [];
    const availableDates = [];
    for (const candidateDate of candidateDates) {
      if (hasClash(candidateDate)) conflictDates.push(candidateDate);
      else availableDates.push(candidateDate);
    }

    if (availableDates.length === 0) {
      return json({error: 'Tất cả các tuần được chọn đều đã có lịch đặt'}, 409);
    }

    if (conflictDates.length > 0 && !skipConflicts) {
      return json(
        {error: 'Một số tuần đã có lịch đặt', partialConflict: true, conflictDates, availableDates},
        409,
      );
    }

    const seriesId = randomUUID();
    for (const availableDate of availableDates) {
      state.bookings.push({
        id: state.nextId++,
        roomId: numericRoomId,
        owner,
        title,
        date: availableDate,
        startTime,
        endTime,
        status: 'booked',
        seriesId,
      });
    }
    await store.setJSON(STATE_KEY, state);
    return json({ok: true, createdCount: availableDates.length, seriesId, dates: availableDates}, 201);
  }

  const cancelMatch = pathname.match(/^\/api\/bookings\/(\d+)\/cancel$/);
  if ((request.method === 'PATCH' || request.method === 'POST') && cancelMatch) {
    const bookingId = Number(cancelMatch[1]);
    let scope = 'single';
    const raw = await request.text();
    if (raw.trim()) {
      const parsed = JSON.parse(raw);
      if (parsed?.scope === 'following') scope = 'following';
    }

    const existing = state.bookings.find((b) => b.id === bookingId);
    if (!existing) return json({error: 'Không tìm thấy lịch đặt'}, 404);

    const now = getCurrentDateTime();
    const rejection = validateCancellation(existing, now);
    if (rejection) return json({error: rejection.error}, rejection.status);

    let cancelledIds = [];
    if (scope === 'following' && existing.seriesId) {
      const candidates = state.bookings
        .filter((b) => b.seriesId === existing.seriesId && b.date >= existing.date && b.status === 'booked')
        .sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
      for (const item of candidates) {
        if (!hasBookingStarted(item, now)) {
          item.status = 'cancelled';
          cancelledIds.push(item.id);
        }
      }
    } else {
      existing.status = 'cancelled';
      cancelledIds = [bookingId];
    }

    await store.setJSON(STATE_KEY, state);
    return json({ok: true, id: bookingId, status: 'cancelled', cancelledIds});
  }

  return json({error: 'Không tìm thấy'}, 404);
}

export const config = {
  path: '/api/*',
};
