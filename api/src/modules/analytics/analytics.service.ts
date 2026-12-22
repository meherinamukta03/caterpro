import { connectDatabase } from '../../config/db.js';
import { BookingModel } from '../booking/booking.model.js';
import { CategoryModel } from '../category/category.model.js';
import { PackageModel } from '../package/package.model.js';
import { PaymentModel } from '../payment/payment.model.js';
import type { PipelineStage } from 'mongoose';

export interface AnalyticsScope { managerId?: string; customerId?: string }

function bookingMatch(scope: AnalyticsScope) {
  return { deletedAt: null, ...(scope.managerId ? { assignedManagerId: scope.managerId } : {}), ...(scope.customerId ? { customerId: scope.customerId } : {}) };
}

function paidRevenuePipeline(scope: AnalyticsScope = {}): PipelineStage[] {
  return [
    { $match: { provider: 'STRIPE', status: 'PAID' } },
    { $sort: { paidAt: 1, _id: 1 } },
    { $group: { _id: '$bookingId', amountMinor: { $first: '$amountMinor' }, currency: { $first: '$currency' }, paidAt: { $first: '$paidAt' }, providerRef: { $first: '$providerRef' } } },
    { $lookup: { from: BookingModel.collection.name, localField: '_id', foreignField: '_id', as: 'booking' } },
    { $unwind: '$booking' },
    { $match: { 'booking.deletedAt': null, ...(scope.managerId ? { 'booking.assignedManagerId': scope.managerId } : {}), ...(scope.customerId ? { 'booking.customerId': scope.customerId } : {}) } },
  ];
}

export async function getVerifiedRevenue(scope: AnalyticsScope = {}) {
  await connectDatabase();
  const [summary] = await PaymentModel.aggregate([...paidRevenuePipeline(scope), { $group: { _id: null, revenueMinor: { $sum: '$amountMinor' }, successfulTransactions: { $sum: 1 } } }]);
  return { revenueMinor: summary?.revenueMinor ?? 0, successfulTransactions: summary?.successfulTransactions ?? 0 };
}

export async function getMonthlyVerifiedRevenue(scope: AnalyticsScope = {}, months = 6) {
  await connectDatabase();
  const start = new Date();
  start.setDate(1);
  start.setHours(0, 0, 0, 0);
  start.setMonth(start.getMonth() - months + 1);
  const rows = await PaymentModel.aggregate([...paidRevenuePipeline(scope), { $match: { paidAt: { $gte: start } } }, { $group: { _id: { year: { $year: '$paidAt' }, month: { $month: '$paidAt' } }, revenueMinor: { $sum: '$amountMinor' }, transactions: { $sum: 1 } } }, { $sort: { '_id.year': 1, '_id.month': 1 } }]);
  return Array.from({ length: months }, (_, index) => {
    const date = new Date(start.getFullYear(), start.getMonth() + index, 1);
    const row = rows.find((item) => item._id.year === date.getFullYear() && item._id.month === date.getMonth() + 1);
    return { year: date.getFullYear(), month: date.getMonth() + 1, label: date.toLocaleDateString('en', { month: 'short' }), revenueMinor: row?.revenueMinor ?? 0, transactions: row?.transactions ?? 0 };
  });
}

export async function getPopularPackages(scope: AnalyticsScope = {}, limit = 5) {
  await connectDatabase();
  return BookingModel.aggregate([
    { $match: { ...bookingMatch(scope), status: { $nin: ['CANCELLED', 'REJECTED'] } } },
    { $group: { _id: '$packageId', bookingCount: { $sum: 1 }, packageSnapshot: { $first: '$packageSnapshot' } } },
    { $sort: { bookingCount: -1, _id: 1 } },
    { $limit: limit },
    { $lookup: { from: PackageModel.collection.name, localField: '_id', foreignField: '_id', as: 'package' } },
    { $unwind: { path: '$package', preserveNullAndEmptyArrays: true } },
    { $lookup: { from: CategoryModel.collection.name, localField: 'package.categoryId', foreignField: '_id', as: 'category' } },
    { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
    { $project: { _id: 0, packageId: { $toString: '$_id' }, packageName: { $ifNull: ['$package.name', '$packageSnapshot.name'] }, packageImage: { $ifNull: [{ $arrayElemAt: ['$package.images.url', 0] }, null] }, categoryName: { $ifNull: ['$category.name', 'Catering'] }, pricePerPersonMinor: { $ifNull: ['$package.basePriceMinor', '$packageSnapshot.basePriceMinor'] }, currency: { $ifNull: ['$package.currency', '$packageSnapshot.currency'] }, bookingCount: 1 } },
  ]);
}

export async function getCompletedBookingsAwaitingPayment(scope: AnalyticsScope = {}, limit = 10) {
  await connectDatabase();
  return BookingModel.aggregate([
    { $match: { ...bookingMatch(scope), status: 'COMPLETED', paymentStatus: { $in: ['UNPAID', 'PENDING', 'FAILED'] } } },
    { $lookup: { from: PaymentModel.collection.name, let: { bookingId: '$_id' }, pipeline: [{ $match: { $expr: { $and: [{ $eq: ['$bookingId', '$$bookingId'] }, { $eq: ['$status', 'PAID'] }, { $eq: ['$provider', 'STRIPE'] }] } } }, { $limit: 1 }, { $project: { _id: 1 } }], as: 'verifiedPayment' } },
    { $match: { verifiedPayment: { $eq: [] } } },
    { $sort: { 'event.date': 1 } },
    { $limit: limit },
    { $project: { id: { $toString: '$_id' }, customerName: '$contact.name', packageName: '$packageSnapshot.name', eventDate: '$event.date', guestCount: '$event.guestCount', totalMinor: '$pricing.totalMinor', currency: '$pricing.currency', paymentStatus: 1 } },
  ]);
}

export async function countCompletedBookingsAwaitingPayment(scope: AnalyticsScope = {}) {
  await connectDatabase();
  const [result] = await BookingModel.aggregate([
    { $match: { ...bookingMatch(scope), status: 'COMPLETED', paymentStatus: { $in: ['UNPAID', 'PENDING', 'FAILED'] } } },
    { $lookup: { from: PaymentModel.collection.name, let: { bookingId: '$_id' }, pipeline: [{ $match: { $expr: { $and: [{ $eq: ['$bookingId', '$$bookingId'] }, { $eq: ['$status', 'PAID'] }, { $eq: ['$provider', 'STRIPE'] }] } } }, { $limit: 1 }, { $project: { _id: 1 } }], as: 'verifiedPayment' } },
    { $match: { verifiedPayment: { $eq: [] } } },
    { $count: 'count' },
  ]);
  return result?.count ?? 0;
}

export async function getPaymentStatusDistribution(scope: AnalyticsScope = {}) {
  await connectDatabase();
  const pipeline: PipelineStage[] = [
    { $match: { ...(scope.customerId ? { customerId: scope.customerId } : {}), provider: 'STRIPE' } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ];
  if (!scope.managerId) return PaymentModel.aggregate(pipeline);
  return PaymentModel.aggregate([
    ...pipeline.slice(0, 1),
    { $lookup: { from: BookingModel.collection.name, localField: 'bookingId', foreignField: '_id', as: 'booking' } },
    { $unwind: '$booking' },
    { $match: { 'booking.assignedManagerId': scope.managerId, 'booking.deletedAt': null } },
    ...pipeline.slice(1),
  ]);
}
