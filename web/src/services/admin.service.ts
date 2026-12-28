import { apiClient } from '@/lib/axios';
import type { ApiSuccessEnvelope } from '@/types/domain';
export interface AdminUser {id:string;name:string;email:string;role:string;image:string|null;phone:string;address:string;businessName:string;businessDescription:string;businessPhone:string;businessAddress:string;isActive:boolean;createdAt:string;emailVerified:boolean}
export interface AdminPackage {id:string;name:string;summary:string;description:string;categoryId:string;categoryName:string;managerId:string;managerName:string;businessName:string;basePriceMinor:number;currency:string;capacity:{minGuests:number;maxGuests:number};pricing?:{type?:'FIXED'|'PER_PERSON'};menus:Array<{title:string;items:Array<{name:string;description?:string;imageUrl?:string;foodCategory?:string}>}>;images:Array<{url:string;alt?:string}>;inclusions?:string[];exclusions?:string[];leadTimeHours?:number;serviceAreas?:string[];approvalStatus:string;isVisible:boolean;isFeatured?:boolean;createdAt:string;deletedAt:string|null}
export interface AdminBooking {id:string;bookingNumber:string;customerName:string;customerEmail:string;managerId:string;packageName:string;eventName:string;eventDate:string;venue:string;guestCount:number;totalMinor:number;currency:string;status:string;paymentStatus:string;issueReport?:{reason:string;reportedBy:string;reportedAt:string;resolution:string|null;resolvedBy:string|null;resolvedAt:string|null;status:'OPEN'|'RESOLVED'}|null;createdAt:string}
export interface AdminTransaction {id:string;bookingId:string;bookingNumber:string;customerName:string;managerId:string;packageName:string;amountMinor:number;currency:string;provider:string;providerRef:string;status:string;paidAt:string;createdAt:string}
async function get<T>(path:string,params?:Record<string,string>){const r=await apiClient.get<ApiSuccessEnvelope<T>>(path,{params});return r.data.data}
export interface AdminAnalyticsPackage {packageId:string;packageName:string;packageImage:string|null;categoryName:string;pricePerPersonMinor:number;currency:string;bookingCount:number}
export interface AdminAwaitingPayment {id:string;customerName:string;packageName:string;eventDate:string;guestCount:number;totalMinor:number;currency:string;paymentStatus:string}
export interface AdminOverview {stats:{customers:number;managers:number;packages:number;totalBookings:number;completedEvents:number;revenueMinor:number;successfulPayments:number;completedAwaitingPayment:number;currency:string};recentBookings:AdminBooking[];bookingStatuses:Array<{status:string;count:number}>;paymentStatusDistribution:Array<{status:string;count:number}>;monthlyRevenue:Array<{year:number;month:number;label:string;revenueMinor:number;transactions:number}>;popularPackages:AdminAnalyticsPackage[];awaitingPayments:AdminAwaitingPayment[]}
export interface AdminAnalytics extends Omit<AdminOverview,'recentBookings'> {rangeMonths:number}
export const getAdminOverview=()=>get<AdminOverview>('/admin/overview');
export const getAdminAnalytics=(months=6)=>get<AdminAnalytics>('/admin/analytics',{months:String(months)});
export const changeAdminBookingStatus=(id:string,status:'CONFIRMED'|'PREPARATION'|'IN_PROGRESS'|'COMPLETED'|'REJECTED'|'CANCELLED',note?:string)=>apiClient.patch(`/bookings/manager/${encodeURIComponent(id)}/status`,{status,...(note?{note}:{})}).then(r=>r.data.data);
export const getAdminUsers=(role?:string,search='')=>get<AdminUser[]>('/admin/users',{...(role?{role}:{}),...(search?{search}:{})});
export const getAdminManager=(id:string)=>get<AdminUser&{packages:Array<{name:string;approvalStatus:string;availability?:{isActive?:boolean};basePriceMinor:number;currency:string}>;bookingCount:number}>(`/admin/managers/${id}`);
export async function updateAdminRole(id:string,role:string){const r=await apiClient.patch(`/admin/users/${encodeURIComponent(id)}/role`,{role});return r.data.data}
export async function setManagerActive(id:string,isActive:boolean){const r=await apiClient.patch(`/admin/managers/${encodeURIComponent(id)}/active`,{isActive});return r.data.data}
export interface AdminPackageFilter {search?:string;approvalStatus?:string;visibility?:'visible'|'hidden';state?:'active'|'archived'|'all'}
export const getAdminPackages=(filter:AdminPackageFilter={})=>get<AdminPackage[]>('/admin/packages',Object.fromEntries(Object.entries(filter).filter(([,value])=>value!==undefined&&value!=='')) as Record<string,string>);
export async function updateAdminPackage(id:string,payload:Record<string,unknown>){const r=await apiClient.patch(`/admin/packages/${encodeURIComponent(id)}`,payload);return r.data.data}
export async function deleteAdminPackage(id:string){await apiClient.delete(`/admin/packages/${encodeURIComponent(id)}`)}
export async function restoreAdminPackage(id:string){const r=await apiClient.post(`/admin/packages/${encodeURIComponent(id)}/restore`);return r.data.data}
export interface AdminCategory{id:string;name:string;slug:string;description:string;imageUrl:string|null;icon:string|null;isActive:boolean;sortOrder:number}
export const getAdminCategories=()=>get<AdminCategory[]>('/admin/categories');
export async function saveAdminCategory(data:Partial<AdminCategory>&{name:string}){const r=data.id?await apiClient.patch(`/admin/categories/${data.id}`,data):await apiClient.post('/admin/categories',data);return r.data.data}
export async function deleteAdminCategory(id:string){await apiClient.delete(`/admin/categories/${id}`)}
export const getAdminBookings=(params:Record<string,string>)=>get<AdminBooking[]>('/admin/bookings',params);
export async function reportAdminBookingIssue(id:string,reason:string){const r=await apiClient.post(`/admin/bookings/${encodeURIComponent(id)}/issue`,{reason});return r.data.data}
export async function resolveAdminBookingIssue(id:string,resolution:string){const r=await apiClient.post(`/admin/bookings/${encodeURIComponent(id)}/resolve-issue`,{resolution});return r.data.data}
export const getAdminTransactions=(status?:string)=>get<AdminTransaction[]>('/admin/transactions',status?{status}:undefined);
