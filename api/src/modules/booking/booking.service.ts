import { randomUUID } from 'node:crypto';
import { Types } from 'mongoose';

import { connectDatabase, getDatabase } from '../../config/db.js';
import { AppError } from '../../utils/app-error.js';
import { PackageModel } from '../package/package.model.js';
import { getMonthlyVerifiedRevenue, getPaymentStatusDistribution, getVerifiedRevenue } from '../analytics/analytics.service.js';

import { BookingModel } from './booking.model.js';
import type { CreateBookingInput } from './booking.validation.js';

interface PackageForBooking {
  _id: Types.ObjectId;
  createdBy?: unknown;
  name: string;
  basePriceMinor: number;
  currency: string;
  pricing?: { type?: 'FIXED' | 'PER_PERSON' };
  capacity: { minGuests: number; maxGuests: number };
  menus?: Array<{ title: string; items: Array<{ name: string; description?: string | null }> }>;
  inclusions?: string[];
  images?: Array<{ url: string; alt?: string | null; isPrimary?: boolean }>;
}

interface BookingDoc {
  _id: Types.ObjectId;
  bookingNumber: string;
  customerId: string;
  packageId: Types.ObjectId;
  assignedManagerId?: string | null;
  packageSnapshot: { name: string; basePriceMinor: number; currency: string };
  event: CreateBookingInput['event'] & { date: Date };
  pricing: { currency: string; unitPriceMinor: number; quantity: number; subtotalMinor: number; totalMinor: number };
  status: 'PENDING' | 'CONFIRMED' | 'PREPARATION' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'REJECTED';
  paymentStatus: string;
  contact: CreateBookingInput['contact'];
  timeline: Array<{ status: string; at: Date; note?: string | null }>;
  createdAt: Date;
  cancellation?: { reason?: string | null; cancelledAt?: Date | null };
}

function serializeBooking(booking: BookingDoc) {
  return {
    id: String(booking._id),
    bookingNumber: booking.bookingNumber,
    packageId: String(booking.packageId),
    packageName: booking.packageSnapshot.name,
    packageSnapshot: booking.packageSnapshot,
    event: { ...booking.event, date: new Date(booking.event.date).toISOString() },
    pricing: booking.pricing,
    status: booking.status,
    paymentStatus: booking.paymentStatus,
    contact: booking.contact,
    timeline: booking.timeline,
    cancellation: booking.cancellation ?? null,
    createdAt: booking.createdAt,
  };
}

async function getOwnedBooking(id: string, customerId: string): Promise<BookingDoc> {
  if (!Types.ObjectId.isValid(id)) throw new AppError('Booking not found.', 404, 'NOT_FOUND');
  const booking = await BookingModel.findOne({ _id: id, customerId, deletedAt: null }).lean();
  if (!booking) throw new AppError('Booking not found.', 404, 'NOT_FOUND');
  return booking as unknown as BookingDoc;
}

export async function createBooking(input: CreateBookingInput, customerId: string) {
  await connectDatabase();
  if (!Types.ObjectId.isValid(input.packageId)) throw new AppError('Package not found.', 404, 'PACKAGE_NOT_FOUND');

  const pkg = await PackageModel.findOne({
    _id: input.packageId,
    approvalStatus: 'APPROVED',
    'availability.isActive': true,
    deletedAt: null,
  }).select('name basePriceMinor currency pricing.type capacity.minGuests capacity.maxGuests createdBy').lean() as unknown as PackageForBooking | null;
  if (!pkg) throw new AppError('This package is no longer available.', 404, 'PACKAGE_NOT_FOUND');

  if (pkg.createdBy) {
    const managerFilter: Record<string, unknown> = { role: 'MANAGER', isActive: { $ne: false } };
    if (Types.ObjectId.isValid(String(pkg.createdBy))) {
      managerFilter.$or = [{ _id: new Types.ObjectId(String(pkg.createdBy)) }, { id: String(pkg.createdBy) }];
    } else {
      managerFilter.id = String(pkg.createdBy);
    }
    const activeManager = await getDatabase().collection('user').findOne(managerFilter, { projection: { _id: 1 } });
    if (!activeManager) throw new AppError('This package is no longer available.', 404, 'PACKAGE_NOT_FOUND');
  }

  if (input.event.guestCount < pkg.capacity.minGuests || input.event.guestCount > pkg.capacity.maxGuests) {
    throw new AppError(`Guest count must be between ${pkg.capacity.minGuests} and ${pkg.capacity.maxGuests}.`, 400, 'GUEST_COUNT_OUT_OF_RANGE');
  }
  const eventDate = new Date(input.event.date);
  if (Number.isNaN(eventDate.getTime()) || eventDate.getTime() <= Date.now()) {
    throw new AppError('Choose an event date in the future.', 400, 'INVALID_EVENT_DATE');
  }

  const unitPriceMinor = Math.round(pkg.basePriceMinor);
  const totalMinor = pkg.pricing?.type === 'FIXED'
    ? unitPriceMinor
    : unitPriceMinor * input.event.guestCount;
  const booking = await BookingModel.create({
    bookingNumber: `FF-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 6).toUpperCase()}`,
    customerId,
    packageId: pkg._id,
    assignedManagerId: pkg.createdBy ? String(pkg.createdBy) : null,
    packageSnapshot: { name: pkg.name, basePriceMinor: unitPriceMinor, currency: pkg.currency },
    event: { ...input.event, date: eventDate },
    pricing: {
      currency: pkg.currency,
      unitPriceMinor,
      quantity: input.event.guestCount,
      subtotalMinor: totalMinor,
      discountMinor: 0,
      taxMinor: 0,
      serviceFeeMinor: 0,
      totalMinor,
    },
    status: 'PENDING',
    paymentStatus: 'UNPAID',
    contact: input.contact,
    timeline: [{ status: 'PENDING', by: customerId, note: 'Booking request submitted.' }],
  });

  return serializeBooking(booking.toObject() as unknown as BookingDoc);
}

export async function listCustomerBookings(customerId: string, page = 1, limit = 20) {
  await connectDatabase();
  const filter = { customerId, deletedAt: null };
  const [items, total] = await Promise.all([
    BookingModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    BookingModel.countDocuments(filter),
  ]);
  return {
    items: (items as unknown as BookingDoc[]).map(serializeBooking),
    meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)), hasNext: page * limit < total, hasPrev: page > 1 },
  };
}

export async function getCustomerBooking(id: string, customerId: string) {
  await connectDatabase();
  const booking = await getOwnedBooking(id, customerId);
  const pkg = await PackageModel.findById(booking.packageId)
    .select('name summary description basePriceMinor currency pricing menus inclusions images')
    .lean() as unknown as PackageForBooking & { summary?: string; description?: string } | null;
  return {
    ...serializeBooking(booking),
    package: pkg ? {
      name: pkg.name,
      summary: pkg.summary ?? '',
      description: pkg.description ?? '',
      pricePerPersonMinor: pkg.basePriceMinor,
      currency: pkg.currency,
      menus: pkg.menus ?? [],
      inclusions: pkg.inclusions ?? [],
      images: pkg.images ?? [],
    } : booking.packageSnapshot,
  };
}

export async function cancelCustomerBooking(id: string, customerId: string, reason?: string) {
  await connectDatabase();
  const booking = await getOwnedBooking(id, customerId);
  if (booking.status !== 'PENDING') {
    throw new AppError('Only pending booking requests can be cancelled.', 409, 'BOOKING_NOT_CANCELLABLE');
  }
  const updated = await BookingModel.findOneAndUpdate(
    { _id: id, customerId, status: 'PENDING', deletedAt: null },
    {
      $set: { status: 'CANCELLED', 'cancellation.reason': reason?.trim() || 'Cancelled by customer.', 'cancellation.cancelledAt': new Date(), 'cancellation.cancelledBy': customerId },
      $push: { timeline: { status: 'CANCELLED', by: customerId, note: reason?.trim() || 'Cancelled by customer.' } },
    },
    { returnDocument: 'after' },
  ).lean();
  if (!updated) throw new AppError('This booking can no longer be cancelled.', 409, 'BOOKING_NOT_CANCELLABLE');
  return serializeBooking(updated as unknown as BookingDoc);
}

type ManagedStatus = 'CONFIRMED' | 'PREPARATION' | 'IN_PROGRESS' | 'COMPLETED' | 'REJECTED' | 'CANCELLED';

export async function changeManagedBookingStatus(id: string, status: ManagedStatus, actorId: string, isAdmin: boolean, note?: string) {
  await connectDatabase();
  if (!Types.ObjectId.isValid(id)) throw new AppError('Booking not found.', 404, 'NOT_FOUND');
  const booking = await BookingModel.findOne({ _id: id, deletedAt: null }).lean() as unknown as BookingDoc | null;
  if (!booking) throw new AppError('Booking not found.', 404, 'NOT_FOUND');
  if (!isAdmin && booking.assignedManagerId !== actorId) throw new AppError('You do not manage this booking.', 403, 'FORBIDDEN');

  const allowedNext: Record<string, string[]> = {
    PENDING: ['CONFIRMED', 'REJECTED'],
    CONFIRMED: ['PREPARATION'],
    PREPARATION: ['IN_PROGRESS'],
    IN_PROGRESS: ['COMPLETED'],
  };
  const adminCanCancel = isAdmin && status === 'CANCELLED' && ['PENDING', 'CONFIRMED', 'PREPARATION', 'IN_PROGRESS'].includes(booking.status);
  if (!adminCanCancel && !allowedNext[booking.status]?.includes(status)) {
    throw new AppError(`Booking cannot move from ${booking.status} to ${status}.`, 409, 'INVALID_BOOKING_TRANSITION');
  }
  const write = await BookingModel.updateOne(
    { _id: id, status: booking.status, deletedAt: null },
    { $set: { status }, $push: { timeline: { status, by: actorId, note: note?.trim() || null } } },
  );
  if (write.modifiedCount !== 1) throw new AppError('Booking status changed. Refresh and try again.', 409, 'BOOKING_STATUS_CONFLICT');
  const updated = await BookingModel.findOne({ _id: id, deletedAt: null }).lean();
  if (!updated) throw new AppError('Booking not found.', 404, 'NOT_FOUND');
  return serializeBooking(updated as unknown as BookingDoc);
}

export async function getCustomerDashboard(customerId: string) {
  await connectDatabase();
  const [resultRows, paidRevenue, monthlyPaymentSummary, paymentStatuses] = await Promise.all([BookingModel.aggregate<{
    overview: Array<{ totalBookings: number; pendingRequests: number; confirmedBookings: number; completedEvents: number; totalAmountPaidMinor: number }>;
    recent: Array<{ _id: Types.ObjectId; bookingNumber: string; packageSnapshot: { name: string }; event: { date: Date; guestCount: number }; pricing: { totalMinor: number; currency: string }; status: string; paymentStatus: string }>;
    statuses: Array<{ _id: string; count: number }>;
  }>([
    { $match: { customerId, deletedAt: null } },
    { $facet: {
      overview: [{ $group: { _id: null, totalBookings: { $sum: 1 }, pendingRequests: { $sum: { $cond: [{ $eq: ['$status', 'PENDING'] }, 1, 0] } }, confirmedBookings: { $sum: { $cond: [{ $eq: ['$status', 'CONFIRMED'] }, 1, 0] } }, completedEvents: { $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] } }, totalAmountPaidMinor: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'PAID'] }, '$pricing.totalMinor', 0] } } } }],
      recent: [{ $sort: { createdAt: -1 } }, { $limit: 5 }, { $project: { bookingNumber: 1, packageSnapshot: 1, event: 1, pricing: 1, status: 1, paymentStatus: 1 } }],
      statuses: [{ $group: { _id: '$status', count: { $sum: 1 } } }, { $sort: { _id: 1 } }],
    } },
  ]), getVerifiedRevenue({ customerId }), getMonthlyVerifiedRevenue({ customerId }), getPaymentStatusDistribution({ customerId })]);
  const result = resultRows[0];
  const overview = result?.overview[0];
  return {
    stats: {
      totalBookings: overview?.totalBookings ?? 0,
      pendingRequests: overview?.pendingRequests ?? 0,
      confirmedBookings: overview?.confirmedBookings ?? 0,
      completedEvents: overview?.completedEvents ?? 0,
      totalAmountPaidMinor: paidRevenue.revenueMinor,
      currency: result?.recent[0]?.pricing.currency ?? 'BDT',
    },
    recentBookings: (result?.recent ?? []).map((item) => ({
      id: String(item._id), bookingNumber: item.bookingNumber, packageName: item.packageSnapshot.name,
      eventDate: item.event.date, guestCount: item.event.guestCount, totalMinor: item.pricing.totalMinor,
      currency: item.pricing.currency, status: item.status, paymentStatus: item.paymentStatus,
    })),
    bookingStatusDistribution: result?.statuses.map((item) => ({ status: item._id, count: item.count })) ?? [],
    paymentStatusDistribution: paymentStatuses.map((item) => ({ status: item._id, count: item.count })),
    monthlyPaymentSummary,
  };
}
