import { Types } from 'mongoose';

import { connectDatabase } from '../../config/db.js';
import { AppError } from '../../utils/app-error.js';
import { BookingModel } from '../booking/booking.model.js';
import { PackageModel } from '../package/package.model.js';
import { PaymentModel } from '../payment/payment.model.js';

export async function getManagerDashboard(managerId: string) {
  await connectDatabase();
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const [packageCount, totals, paid, pendingPayments, recentBookings, upcomingEvents, statusCounts, revenueRows] = await Promise.all([
    PackageModel.countDocuments({ createdBy: managerId, deletedAt: null }),
    BookingModel.aggregate([{ $match: { assignedManagerId: managerId, deletedAt: null } }, { $group: {
      _id: null,
      totalBookingRequests: { $sum: 1 },
      confirmedBookings: { $sum: { $cond: [{ $eq: ['$status', 'CONFIRMED'] }, 1, 0] } },
      completedEvents: { $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] } },
      completedAwaitingPayment: { $sum: { $cond: [{ $and: [{ $eq: ['$status', 'COMPLETED'] }, { $ne: ['$paymentStatus', 'PAID'] }] }, 1, 0] } },
    } }]),
    PaymentModel.aggregate([
      { $match: { status: 'PAID' } },
      { $lookup: { from: 'bookings', localField: 'bookingId', foreignField: '_id', as: 'booking' } },
      { $unwind: '$booking' },
      { $match: { 'booking.assignedManagerId': managerId } },
      { $group: { _id: null, totalRevenueMinor: { $sum: '$amountMinor' }, successfulTransactions: { $sum: 1 } } },
    ]),
    BookingModel.countDocuments({ assignedManagerId: managerId, deletedAt: null, status: 'COMPLETED', paymentStatus: { $in: ['UNPAID', 'PENDING', 'FAILED'] } }),
    BookingModel.find({ assignedManagerId: managerId, deletedAt: null }).sort({ createdAt: -1 }).limit(6).lean(),
    BookingModel.find({ assignedManagerId: managerId, deletedAt: null, status: { $in: ['CONFIRMED', 'PREPARATION', 'IN_PROGRESS'] }, 'event.date': { $gte: now } }).sort({ 'event.date': 1 }).limit(6).lean(),
    BookingModel.aggregate([{ $match: { assignedManagerId: managerId, deletedAt: null } }, { $group: { _id: '$status', count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    PaymentModel.aggregate([
      { $match: { status: 'PAID', paidAt: { $gte: start } } },
      { $lookup: { from: 'bookings', localField: 'bookingId', foreignField: '_id', as: 'booking' } },
      { $unwind: '$booking' },
      { $match: { 'booking.assignedManagerId': managerId } },
      { $group: { _id: { year: { $year: '$paidAt' }, month: { $month: '$paidAt' } }, revenueMinor: { $sum: '$amountMinor' }, transactions: { $sum: 1 } } },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
  ]);

  const stats = totals[0] ?? { totalBookingRequests: 0, confirmedBookings: 0, completedEvents: 0, completedAwaitingPayment: 0 };
  const revenue = paid[0] ?? { totalRevenueMinor: 0, successfulTransactions: 0 };
  const monthNames = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(start.getFullYear(), start.getMonth() + index, 1);
    return { year: date.getFullYear(), month: date.getMonth() + 1, label: date.toLocaleDateString('en', { month: 'short' }), revenueMinor: 0, transactions: 0 };
  });
  for (const row of revenueRows) {
    const point = monthNames.find((item) => item.year === row._id.year && item.month === row._id.month);
    if (point) { point.revenueMinor = row.revenueMinor; point.transactions = row.transactions; }
  }
  const brief = (booking: Record<string, any>) => ({
    id: String(booking._id), bookingNumber: booking.bookingNumber,
    customerName: booking.contact?.name ?? 'Customer', customerEmail: booking.contact?.email ?? '', customerPhone: booking.contact?.phone ?? '',
    packageName: booking.packageSnapshot?.name ?? 'Catering package', eventName: booking.event?.name ?? '', eventType: booking.event?.type ?? 'OTHER',
    eventDate: booking.event?.date, venue: booking.event?.venue ?? '', guestCount: booking.event?.guestCount ?? 0,
    totalMinor: booking.pricing?.totalMinor ?? 0, currency: booking.pricing?.currency ?? 'BDT', status: booking.status, paymentStatus: booking.paymentStatus,
  });

  return {
    stats: {
      totalPackages: packageCount,
      totalBookingRequests: stats.totalBookingRequests,
      confirmedBookings: stats.confirmedBookings,
      completedEvents: stats.completedEvents,
      totalRevenueMinor: revenue.totalRevenueMinor,
      completedAwaitingPayment: pendingPayments,
      successfulTransactions: revenue.successfulTransactions,
      pendingPayments,
      currency: 'BDT',
    },
    recentBookings: recentBookings.map(brief),
    upcomingEvents: upcomingEvents.map(brief),
    bookingStatusDistribution: statusCounts.map((row) => ({ status: row._id, count: row.count })),
    monthlyRevenue: monthNames,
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

export async function listManagerEvents(managerId: string, group: 'upcoming' | 'ongoing' | 'completed') {
  await connectDatabase();
  const now = new Date();
  const filter: Record<string, unknown> = { assignedManagerId: managerId, deletedAt: null };
  if (group === 'upcoming') { filter.status = { $in: ['CONFIRMED', 'PREPARATION'] }; filter['event.date'] = { $gte: now }; }
  if (group === 'ongoing') filter.status = 'IN_PROGRESS';
  if (group === 'completed') filter.status = 'COMPLETED';
  const docs = await BookingModel.find(filter).sort({ 'event.date': group === 'completed' ? -1 : 1 }).limit(100).lean();
  return docs.map((booking) => ({
    id: String(booking._id), bookingNumber: booking.bookingNumber,
    customerName: booking.contact?.name ?? 'Customer', customerEmail: booking.contact?.email ?? '',
    packageName: booking.packageSnapshot?.name ?? 'Catering package', eventDate: booking.event?.date,
    venue: booking.event?.venue ?? '', guestCount: booking.event?.guestCount ?? 0,
    totalMinor: booking.pricing?.totalMinor ?? 0, currency: booking.pricing?.currency ?? 'BDT',
    status: booking.status, paymentStatus: booking.paymentStatus,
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
