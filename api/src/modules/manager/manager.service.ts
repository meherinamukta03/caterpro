import { Types } from 'mongoose';

import { connectDatabase } from '../../config/db.js';
import { AppError } from '../../utils/app-error.js';
import { BookingModel } from '../booking/booking.model.js';
import { PackageModel } from '../package/package.model.js';
import { PaymentModel } from '../payment/payment.model.js';
import { countCompletedBookingsAwaitingPayment, getCompletedBookingsAwaitingPayment, getMonthlyVerifiedRevenue, getPaymentStatusDistribution, getPopularPackages, getVerifiedRevenue } from '../analytics/analytics.service.js';

export async function getManagerDashboard(managerId: string) {
  await connectDatabase();
  const now = new Date();
  const [packageCountRows, totals, revenue, recentBookings, upcomingEvents, statusCounts, monthlyRevenue, popularPackages, awaitingPayments, completedAwaitingPayment, paymentStatusDistribution] = await Promise.all([
    PackageModel.aggregate([{ $match: { createdBy: managerId, deletedAt: null } }, { $count: 'count' }]),
    BookingModel.aggregate([{ $match: { assignedManagerId: managerId, deletedAt: null } }, { $group: {
      _id: null,
      totalBookingRequests: { $sum: 1 },
      confirmedBookings: { $sum: { $cond: [{ $eq: ['$status', 'CONFIRMED'] }, 1, 0] } },
      completedEvents: { $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] } },
    } }]),
    getVerifiedRevenue({ managerId }),
    BookingModel.find({ assignedManagerId: managerId, deletedAt: null }).sort({ createdAt: -1 }).limit(6).lean(),
    BookingModel.find({ assignedManagerId: managerId, deletedAt: null, status: { $in: ['CONFIRMED', 'PREPARATION', 'IN_PROGRESS'] }, 'event.date': { $gte: now } }).sort({ 'event.date': 1 }).limit(6).lean(),
    BookingModel.aggregate([{ $match: { assignedManagerId: managerId, deletedAt: null } }, { $group: { _id: '$status', count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    getMonthlyVerifiedRevenue({ managerId }),
    getPopularPackages({ managerId }),
    getCompletedBookingsAwaitingPayment({ managerId }),
    countCompletedBookingsAwaitingPayment({ managerId }),
    getPaymentStatusDistribution({ managerId }),
  ]);

  const stats = totals[0] ?? { totalBookingRequests: 0, confirmedBookings: 0, completedEvents: 0 };
  const pendingPayments = paymentStatusDistribution.find((row) => row._id === 'PENDING')?.count ?? 0;
  const brief = (booking: Record<string, any>) => ({
    id: String(booking._id), bookingNumber: booking.bookingNumber,
    customerName: booking.contact?.name ?? 'Customer', customerEmail: booking.contact?.email ?? '', customerPhone: booking.contact?.phone ?? '',
    packageName: booking.packageSnapshot?.name ?? 'Catering package', eventName: booking.event?.name ?? '', eventType: booking.event?.type ?? 'OTHER',
    eventDate: booking.event?.date, venue: booking.event?.venue ?? '', guestCount: booking.event?.guestCount ?? 0,
    totalMinor: booking.pricing?.totalMinor ?? 0, currency: booking.pricing?.currency ?? 'BDT', status: booking.status, paymentStatus: booking.paymentStatus,
  });

  return {
    stats: {
      totalPackages: packageCountRows[0]?.count ?? 0,
      totalBookingRequests: stats.totalBookingRequests,
      confirmedBookings: stats.confirmedBookings,
      completedEvents: stats.completedEvents,
      totalRevenueMinor: revenue.revenueMinor,
      completedAwaitingPayment,
      successfulTransactions: revenue.successfulTransactions,
      pendingPayments,
      currency: 'BDT',
    },
    recentBookings: recentBookings.map(brief),
    upcomingEvents: upcomingEvents.map(brief),
    bookingStatusDistribution: statusCounts.map((row) => ({ status: row._id, count: row.count })),
    monthlyRevenue,
    popularPackages,
    awaitingPayments,
    paymentStatusDistribution: paymentStatusDistribution.map((row) => ({ status: row._id, count: row.count })),
  };
}

export async function listManagerBookings(managerId: string, status?: string) {
  await connectDatabase();
  const filter: Record<string, unknown> = { assignedManagerId: managerId, deletedAt: null };
  if (status) filter.status = status;
  const docs = await BookingModel.find(filter).sort({ createdAt: -1 }).limit(100).lean();
  return docs.map((booking) => ({
    id: String(booking._id), bookingNumber: booking.bookingNumber,
    customerName: booking.contact?.name ?? 'Customer', customerEmail: booking.contact?.email ?? '', customerPhone: booking.contact?.phone ?? '',
    packageName: booking.packageSnapshot?.name ?? 'Catering package', eventName: booking.event?.name ?? '', eventType: booking.event?.type ?? 'OTHER',
    eventDate: booking.event?.date, venue: booking.event?.venue ?? '', guestCount: booking.event?.guestCount ?? 0,
    totalMinor: booking.pricing?.totalMinor ?? 0, currency: booking.pricing?.currency ?? 'BDT',
    status: booking.status, paymentStatus: booking.paymentStatus,
  }));
}

export async function getManagerBooking(managerId: string, bookingId: string) {
  await connectDatabase();
  if (!Types.ObjectId.isValid(bookingId)) throw new AppError('Booking not found.', 404, 'NOT_FOUND');
  const booking = await BookingModel.findOne({ _id: bookingId, assignedManagerId: managerId, deletedAt: null }).lean();
  if (!booking) throw new AppError('Booking not found.', 404, 'NOT_FOUND');
  const pkg = await PackageModel.findById(booking.packageId).select('name description inclusions menus images').lean();
  return {
    id: String(booking._id), bookingNumber: booking.bookingNumber,
    customer: booking.contact, packageName: booking.packageSnapshot?.name ?? 'Catering package',
    package: pkg ?? booking.packageSnapshot,
    event: booking.event, pricing: booking.pricing, status: booking.status, paymentStatus: booking.paymentStatus,
    timeline: booking.timeline, createdAt: booking.createdAt,
  };
}

export async function listManagerEvents(managerId: string, group: 'pending' | 'upcoming' | 'ongoing' | 'completed') {
  await connectDatabase();
  const now = new Date();
  const filter: Record<string, unknown> = { assignedManagerId: managerId, deletedAt: null };
  if (group === 'pending') filter.status = 'PENDING';
  if (group === 'upcoming') { filter.status = { $in: ['CONFIRMED', 'PREPARATION'] }; filter['event.date'] = { $gte: now }; }
  if (group === 'ongoing') filter.status = 'IN_PROGRESS';
  if (group === 'completed') filter.status = 'COMPLETED';
  const sortOrder: Record<string, 1 | -1> = group === 'pending'
    ? { createdAt: -1 }
    : { 'event.date': group === 'completed' ? -1 : 1 };
  const docs = await BookingModel.find(filter).sort(sortOrder).limit(100).lean();
  return docs.map((booking) => ({
    id: String(booking._id),
    bookingNumber: booking.bookingNumber,
    customerName: booking.contact?.name ?? 'Customer',
    customerEmail: booking.contact?.email ?? '',
    customerPhone: booking.contact?.phone ?? '',
    packageName: booking.packageSnapshot?.name ?? 'Catering package',
    eventName: booking.event?.name ?? '',
    eventType: booking.event?.type ?? 'OTHER',
    eventDate: booking.event?.date,
    eventTime: booking.event?.startTime ?? '',
    venue: booking.event?.venue ?? '',
    guestCount: booking.event?.guestCount ?? 0,
    notes: booking.event?.notes ?? null,
    totalMinor: booking.pricing?.totalMinor ?? 0,
    currency: booking.pricing?.currency ?? 'BDT',
    status: booking.status,
    paymentStatus: booking.paymentStatus,
  }));
}

export async function listManagerPayments(managerId: string) {
  await connectDatabase();
  return PaymentModel.aggregate([
    { $lookup: { from: 'bookings', localField: 'bookingId', foreignField: '_id', as: 'booking' } },
    { $unwind: '$booking' },
    { $match: { 'booking.assignedManagerId': managerId } },
    { $sort: { createdAt: -1 } },
    { $limit: 100 },
    { $project: {
      id: { $toString: '$_id' }, bookingId: { $toString: '$bookingId' }, bookingNumber: '$booking.bookingNumber',
      packageName: '$booking.packageSnapshot.name', customerName: '$booking.contact.name',
      amountMinor: 1, currency: 1, status: 1, provider: 1, providerRef: 1, paidAt: 1, createdAt: 1,
    } },
  ]);
}
