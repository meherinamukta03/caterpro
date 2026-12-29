import { Router } from 'express';
import { Types } from 'mongoose';
import { z } from 'zod';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { AppError } from '../../utils/app-error.js';
import { sendSuccess } from '../../utils/response.js';
import { connectDatabase, getDatabase } from '../../config/db.js';
import { getAuth } from '../../config/auth.js';
import { BookingModel } from '../booking/booking.model.js';
import { CategoryModel } from '../category/category.model.js';
import { PackageModel } from '../package/package.model.js';
import { PaymentModel } from '../payment/payment.model.js';
import { countCompletedBookingsAwaitingPayment, getCompletedBookingsAwaitingPayment, getMonthlyVerifiedRevenue, getPaymentStatusDistribution, getPopularPackages, getVerifiedRevenue } from '../analytics/analytics.service.js';

export const adminRoutes = Router();
adminRoutes.use(authenticate, authorize('ADMIN'));
const idParam = (id: string) => { if (!id) throw new AppError('A record id is required.', 400, 'VALIDATION_ERROR'); };
const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const roleSchema = z.object({ role: z.enum(['CUSTOMER','MANAGER','ADMIN']) });
const activeSchema = z.object({ isActive: z.boolean() });
const categorySchema = z.object({ name:z.string().trim().min(2).max(80), description:z.string().max(500).optional().default(''), imageUrl:z.string().url().or(z.literal('')).optional().default(''), icon:z.string().max(80).optional().default(''), sortOrder:z.number().int().optional().default(0) });
const packageAdminSchema = z.object({ name:z.string().trim().min(2).max(120).optional(), summary:z.string().trim().min(10).max(300).optional(), description:z.string().optional(), basePriceMinor:z.number().int().nonnegative().optional(), availability:z.object({isActive:z.boolean()}).optional(), approvalStatus:z.enum(['PENDING','APPROVED','REJECTED']).optional(), isFeatured:z.boolean().optional() }).refine(v=>Object.keys(v).length>0);

adminRoutes.get('/overview', asyncHandler(async (_req,res)=>{
  await connectDatabase();
  const [users,packages,bookingTotals,revenue,recentBookings,statuses,monthlyRevenue,popularPackages,awaitingPayments,awaitingCount,paymentStatuses] = await Promise.all([
    getDatabase().collection('user').aggregate([{ $group:{_id:'$role',count:{$sum:1}} }]).toArray(),
    PackageModel.aggregate([{$match:{deletedAt:null}},{$count:'count'}]),
    BookingModel.aggregate([{$match:{deletedAt:null}},{$group:{_id:null,totalBookings:{$sum:1},completedEvents:{$sum:{$cond:[{$eq:['$status','COMPLETED']},1,0]}}}}]),
    getVerifiedRevenue(),
    BookingModel.find({deletedAt:null}).sort({createdAt:-1}).limit(8).lean(),
    BookingModel.aggregate([{$match:{deletedAt:null}},{$group:{_id:'$status',count:{$sum:1}}},{$sort:{_id:1}}]),
    getMonthlyVerifiedRevenue(), getPopularPackages(), getCompletedBookingsAwaitingPayment(), countCompletedBookingsAwaitingPayment(), getPaymentStatusDistribution(),
  ]);
  const counts=Object.fromEntries(users.map(x=>[x._id,x.count]));
  sendSuccess(res,{stats:{customers:counts.CUSTOMER??0,managers:counts.MANAGER??0,packages:packages[0]?.count??0,totalBookings:bookingTotals[0]?.totalBookings??0,completedEvents:bookingTotals[0]?.completedEvents??0,revenueMinor:revenue.revenueMinor,successfulPayments:revenue.successfulTransactions,completedAwaitingPayment:awaitingCount,currency:'BDT'},recentBookings:recentBookings.map(b=>({id:String(b._id),bookingNumber:b.bookingNumber,customerName:b.contact?.name??'Customer',managerId:b.assignedManagerId,packageName:b.packageSnapshot?.name??'Package',eventDate:b.event?.date,status:b.status,paymentStatus:b.paymentStatus,totalMinor:b.pricing?.totalMinor??0,currency:b.pricing?.currency??'BDT'})),bookingStatuses:statuses.map(x=>({status:x._id,count:x.count})),paymentStatusDistribution:paymentStatuses.map(x=>({status:x._id,count:x.count})),monthlyRevenue,popularPackages,awaitingPayments},{message:'Admin overview loaded'});
}));

adminRoutes.get('/analytics',asyncHandler(async(req,res)=>{
  await connectDatabase();
  const parsed=z.object({months:z.coerce.number().int().min(3).max(12).default(6)}).safeParse(req.query);
  if(!parsed.success)throw new AppError('Invalid analytics range. Choose between 3 and 12 months.',400,'VALIDATION_ERROR',parsed.error.flatten());
  const months=parsed.data.months;
  const [users,packages,bookingTotals,statuses,revenue,monthlyRevenue,popularPackages,awaitingPayments,awaitingCount,paymentStatuses]=await Promise.all([
    getDatabase().collection('user').aggregate([{$group:{_id:'$role',count:{$sum:1}}}]).toArray(),
    PackageModel.aggregate([{$match:{deletedAt:null}},{$count:'count'}]),
    BookingModel.aggregate([{$match:{deletedAt:null}},{$group:{_id:null,totalBookings:{$sum:1},completedEvents:{$sum:{$cond:[{$eq:['$status','COMPLETED']},1,0]}}}}]),
    BookingModel.aggregate([{$match:{deletedAt:null}},{$group:{_id:'$status',count:{$sum:1}}},{$sort:{_id:1}}]),
    getVerifiedRevenue(),
    getMonthlyVerifiedRevenue({},months),
    getPopularPackages({},10),
    getCompletedBookingsAwaitingPayment({},50),
    countCompletedBookingsAwaitingPayment(),
    getPaymentStatusDistribution(),
  ]);
  const counts=Object.fromEntries(users.map(x=>[x._id,x.count]));
  sendSuccess(res,{rangeMonths:months,stats:{customers:counts.CUSTOMER??0,managers:counts.MANAGER??0,packages:packages[0]?.count??0,totalBookings:bookingTotals[0]?.totalBookings??0,completedEvents:bookingTotals[0]?.completedEvents??0,revenueMinor:revenue.revenueMinor,successfulPayments:revenue.successfulTransactions,completedAwaitingPayment:awaitingCount,currency:'BDT'},monthlyRevenue,bookingStatuses:statuses.map(x=>({status:x._id,count:x.count})),paymentStatusDistribution:paymentStatuses.map(x=>({status:x._id,count:x.count})),popularPackages,awaitingPayments},{message:'Admin analytics loaded'});
}));

adminRoutes.get('/users', asyncHandler(async(req,res)=>{await connectDatabase();const q=String(req.query.search??'').trim();const role=String(req.query.role??'');const filter:Record<string,unknown>={};if(['CUSTOMER','MANAGER','ADMIN'].includes(role))filter.role=role;if(q)filter.$or=[{name:{$regex:q,$options:'i'}},{email:{$regex:q,$options:'i'}}];const rows=await getDatabase().collection('user').find(filter).sort({createdAt:-1}).limit(200).toArray();sendSuccess(res,rows.map(u=>({id:String(u.id??u._id),name:u.name,email:u.email,role:u.role,image:u.image??null,phone:u.phone??'',address:u.address??'',businessName:u.businessName??'',businessDescription:u.businessDescription??'',businessPhone:u.businessPhone??'',businessAddress:u.businessAddress??'',businessImage:u.businessImage??null,isActive:u.isActive!==false,createdAt:u.createdAt,emailVerified:u.emailVerified??false})),{message:'Users loaded'});}));
adminRoutes.get('/managers/:id',asyncHandler(async(req,res)=>{const id=req.params.id??'';idParam(id);const user=await (await getAuth().$context).adapter.findOne<Record<string,unknown>>({model:'user',where:[{field:'id',value:id},{field:'role',value:'MANAGER'}]});if(!user)throw new AppError('Manager not found.',404,'NOT_FOUND');const [packages,bookings]=await Promise.all([PackageModel.find({createdBy:id,deletedAt:null}).select('name approvalStatus availability.isActive basePriceMinor currency').lean(),BookingModel.countDocuments({assignedManagerId:id,deletedAt:null})]);sendSuccess(res,{...user,id:String(user.id??user._id),packages,bookingCount:bookings},{message:'Manager details loaded'});}));
adminRoutes.patch('/users/:id/role',validate(roleSchema),asyncHandler(async(req,res)=>{const id=req.params.id??'';idParam(id);if(id===req.user!.id)throw new AppError('You cannot change your own role.',403,'SELF_ROLE_CHANGE_FORBIDDEN');const ctx=await getAuth().$context;const existing=await ctx.adapter.findOne({model:'user',where:[{field:'id',value:id}]});if(!existing)throw new AppError('User not found.',404,'NOT_FOUND');await ctx.adapter.update({model:'user',where:[{field:'id',value:id}],update:{role:req.body.role}});sendSuccess(res,{id,role:req.body.role},{message:'User role updated'});}));
adminRoutes.patch('/managers/:id/active',validate(activeSchema),asyncHandler(async(req,res)=>{const id=req.params.id??'';idParam(id);const ctx=await getAuth().$context;const existing=await ctx.adapter.findOne({model:'user',where:[{field:'id',value:id},{field:'role',value:'MANAGER'}]});if(!existing)throw new AppError('Manager not found.',404,'NOT_FOUND');await ctx.adapter.update({model:'user',where:[{field:'id',value:id}],update:{isActive:req.body.isActive}});sendSuccess(res,{id,isActive:req.body.isActive},{message:req.body.isActive?'Manager activated':'Manager deactivated'});}));

adminRoutes.get('/packages',asyncHandler(async(req,res)=>{
  await connectDatabase();
  const q=String(req.query.search??'').trim();
  const approvalStatus=String(req.query.approvalStatus??'');
  const visibility=String(req.query.visibility??'');
  const state=String(req.query.state??'active');
  const filter:Record<string,unknown>={};
  if(state==='archived')filter.deletedAt={$ne:null};
  else if(state!=='all')filter.deletedAt=null;
  if(['PENDING','APPROVED','REJECTED'].includes(approvalStatus))filter.approvalStatus=approvalStatus;
  if(visibility==='visible')filter['availability.isActive']=true;
  if(visibility==='hidden')filter['availability.isActive']=false;
  if(q){const pattern=escapeRegex(q);filter.$or=[{name:{$regex:pattern,$options:'i'}},{summary:{$regex:pattern,$options:'i'}}];}
  const rows=await PackageModel.find(filter).sort({createdAt:-1}).limit(200).lean();
  const creatorIds=[...new Set(rows.map(x=>String(x.createdBy)).filter(Boolean))];
  const creatorObjectIds=creatorIds.filter(id=>Types.ObjectId.isValid(id)).map(id=>new Types.ObjectId(id));
  const users=creatorIds.length?await getDatabase().collection('user').find({$or:[...(creatorObjectIds.length?[{_id:{$in:creatorObjectIds}}]:[]),{id:{$in:creatorIds}}]}).project({name:1,businessName:1,id:1}).toArray():[];
  const userMap=new Map(users.map(u=>[String(u.id??u._id),u]));
  const cats=await CategoryModel.find({_id:{$in:rows.map(x=>x.categoryId)},deletedAt:null}).select('name').lean();
  const catMap=new Map(cats.map(c=>[String(c._id),c.name]));
  sendSuccess(res,rows.map(p=>({id:String(p._id),name:p.name,slug:p.slug,summary:p.summary,description:p.description,categoryId:String(p.categoryId),categoryName:catMap.get(String(p.categoryId))??'',managerId:p.createdBy,managerName:userMap.get(String(p.createdBy))?.name??'',businessName:userMap.get(String(p.createdBy))?.businessName??'',basePriceMinor:p.basePriceMinor,currency:p.currency,capacity:p.capacity,pricing:p.pricing,menus:p.menus,images:p.images,inclusions:p.inclusions??[],exclusions:p.exclusions??[],leadTimeHours:p.leadTimeHours,serviceAreas:p.serviceAreas??[],approvalStatus:p.approvalStatus,isVisible:p.availability?.isActive===true,isFeatured:p.isFeatured===true,createdAt:p.createdAt,deletedAt:p.deletedAt??null})),{message:'Packages loaded'});
}));
adminRoutes.patch('/packages/:id',validate(packageAdminSchema),asyncHandler(async(req,res)=>{
  const id=req.params.id??'';
  if(!Types.ObjectId.isValid(id))throw new AppError('Package not found.',404,'NOT_FOUND');
  // Dotted key preserves availability.unavailableDates and availability.weeklyBlackout.
  const update:Record<string,unknown>={...req.body};
  if(req.body.availability){update['availability.isActive']=req.body.availability.isActive;delete update.availability;}
  const result=await PackageModel.updateOne({_id:id,deletedAt:null},{$set:update});
  if(!result.matchedCount)throw new AppError('Package not found.',404,'NOT_FOUND');
  sendSuccess(res,{id,...req.body},{message:'Package updated'});
}));
adminRoutes.delete('/packages/:id',asyncHandler(async(req,res)=>{
  const id=req.params.id??'';
  if(!Types.ObjectId.isValid(id))throw new AppError('Package not found.',404,'NOT_FOUND');
  const result=await PackageModel.updateOne({_id:id,deletedAt:null},{$set:{deletedAt:new Date(),'availability.isActive':false}});
  if(!result.matchedCount)throw new AppError('Package not found.',404,'NOT_FOUND');
  sendSuccess(res,{id},{message:'Package archived'});
}));
adminRoutes.post('/packages/:id/restore',asyncHandler(async(req,res)=>{
  const id=req.params.id??'';
  if(!Types.ObjectId.isValid(id))throw new AppError('Package not found.',404,'NOT_FOUND');
  const pkg=await PackageModel.findById(id).select('_id deletedAt').lean();
  if(!pkg)throw new AppError('Package not found.',404,'NOT_FOUND');
  if(!pkg.deletedAt)throw new AppError('This package is not archived.',409,'PACKAGE_NOT_ARCHIVED');
  const result=await PackageModel.updateOne({_id:id,deletedAt:{$ne:null}},{$set:{deletedAt:null,'availability.isActive':true}});
  if(result.matchedCount!==1)throw new AppError('Package not found.',404,'NOT_FOUND');
  sendSuccess(res,{id,restored:true},{message:'Package restored'});
}));

adminRoutes.get('/categories',asyncHandler(async(_req,res)=>{await connectDatabase();const rows=await CategoryModel.find({deletedAt:null}).sort({sortOrder:1,name:1}).lean();sendSuccess(res,rows.map(c=>({...c,id:String(c._id)})),{message:'Categories loaded'});}));
const categorySlug=(name:string)=>name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const duplicateCategoryError=(error:unknown)=>{if((error as {code?:number})?.code===11000)throw new AppError('A category with this name already exists.',409,'CATEGORY_EXISTS');throw error;};

adminRoutes.post('/categories',validate(categorySchema),asyncHandler(async(req,res)=>{await connectDatabase();const slug=categorySlug(String(req.body.name));const existing=await CategoryModel.findOne({slug}).select('isActive deletedAt').lean();if(existing)throw new AppError(existing.deletedAt?'A category with this name was previously archived. Choose a different name or restore the existing category.':'A category with this name already exists.',409,'CATEGORY_EXISTS');const doc=await CategoryModel.create({...req.body,slug,imageUrl:req.body.imageUrl||null,icon:req.body.icon||null,isActive:true,deletedAt:null}).catch(duplicateCategoryError);sendSuccess(res,{id:String(doc._id),name:doc.name,slug:doc.slug,description:doc.description,imageUrl:doc.imageUrl,icon:doc.icon,isActive:doc.isActive,sortOrder:doc.sortOrder},{message:'Category created',status:201});}));
adminRoutes.patch('/categories/:id',validate(categorySchema.partial()),asyncHandler(async(req,res)=>{const id=req.params.id??'';if(!Types.ObjectId.isValid(id))throw new AppError('Category not found.',404,'NOT_FOUND');const update:Record<string,unknown>={...req.body};if(update.name){update.slug=categorySlug(String(update.name));const conflict=await CategoryModel.findOne({slug:String(update.slug),_id:{$ne:id}}).select('_id').lean();if(conflict)throw new AppError('A category with this name already exists.',409,'CATEGORY_EXISTS');}if('imageUrl'in update)update.imageUrl=update.imageUrl||null;if('icon'in update)update.icon=update.icon||null;const doc=await CategoryModel.findOneAndUpdate({_id:id,deletedAt:null},{$set:update},{returnDocument:'after'}).lean().catch(duplicateCategoryError);if(!doc)throw new AppError('Category not found.',404,'NOT_FOUND');sendSuccess(res,{...doc,id:String(doc._id)},{message:'Category updated'});}));
adminRoutes.delete('/categories/:id',asyncHandler(async(req,res)=>{const id=req.params.id??'';if(!Types.ObjectId.isValid(id))throw new AppError('Category not found.',404,'NOT_FOUND');const category=await CategoryModel.findById(id);if(!category)throw new AppError('Category not found.',404,'NOT_FOUND');if(await PackageModel.exists({categoryId:id,deletedAt:null}))throw new AppError('This category is still used by packages. Reassign or archive those packages first.',409,'CATEGORY_IN_USE');category.deletedAt=new Date();category.isActive=false;await category.save();sendSuccess(res,{id},{message:'Category archived'});}));

adminRoutes.get('/bookings',asyncHandler(async(req,res)=>{await connectDatabase();const q=String(req.query.search??'').trim();const filter:Record<string,unknown>={deletedAt:null};if(req.query.status)filter.status=String(req.query.status);if(req.query.paymentStatus)filter.paymentStatus=String(req.query.paymentStatus);if(req.query.managerId)filter.assignedManagerId=String(req.query.managerId);if(req.query.from||req.query.to){filter['event.date']={...(req.query.from?{$gte:new Date(String(req.query.from))}:{}),...(req.query.to?{$lte:new Date(String(req.query.to))}:{})};}if(q)filter['contact.name']={$regex:escapeRegex(q),$options:'i'};if(req.query.issue==='open')filter['issueReport.status']='OPEN';if(req.query.issue==='resolved')filter['issueReport.status']='RESOLVED';const rows=await BookingModel.find(filter).sort({createdAt:-1}).limit(300).lean();sendSuccess(res,rows.map(b=>({id:String(b._id),bookingNumber:b.bookingNumber,customerName:b.contact?.name,customerEmail:b.contact?.email,managerId:b.assignedManagerId,packageName:b.packageSnapshot?.name,eventName:b.event?.name,eventDate:b.event?.date,venue:b.event?.venue,guestCount:b.event?.guestCount,totalMinor:b.pricing?.totalMinor,currency:b.pricing?.currency,status:b.status,paymentStatus:b.paymentStatus,issueReport:b.issueReport??null,createdAt:b.createdAt,timeline:b.timeline})),{message:'Bookings loaded'});}));

const issueReasonSchema=z.object({reason:z.string().trim().min(5,'Describe the issue in at least 5 characters.').max(500)});
const issueResolveSchema=z.object({resolution:z.string().trim().min(5,'Describe the resolution in at least 5 characters.').max(500)});
adminRoutes.post('/bookings/:id/issue',validate(issueReasonSchema),asyncHandler(async(req,res)=>{
  const id=req.params.id??'';if(!Types.ObjectId.isValid(id))throw new AppError('Booking not found.',404,'NOT_FOUND');
  const booking=await BookingModel.findOneAndUpdate({_id:id,deletedAt:null},{$set:{'issueReport.reason':req.body.reason,'issueReport.reportedBy':req.user!.id,'issueReport.reportedAt':new Date(),'issueReport.status':'OPEN','issueReport.resolution':null,'issueReport.resolvedBy':null,'issueReport.resolvedAt':null}},{returnDocument:'after'}).lean();
  if(!booking)throw new AppError('Booking not found.',404,'NOT_FOUND');
  sendSuccess(res,{id,issueReport:booking.issueReport},{message:'Booking issue reported'});
}));
adminRoutes.post('/bookings/:id/resolve-issue',validate(issueResolveSchema),asyncHandler(async(req,res)=>{
  const id=req.params.id??'';if(!Types.ObjectId.isValid(id))throw new AppError('Booking not found.',404,'NOT_FOUND');
  const booking=await BookingModel.findOneAndUpdate({_id:id,deletedAt:null,'issueReport.status':'OPEN'},{$set:{'issueReport.resolution':req.body.resolution,'issueReport.resolvedBy':req.user!.id,'issueReport.resolvedAt':new Date(),'issueReport.status':'RESOLVED'}},{returnDocument:'after'}).lean();
  if(!booking)throw new AppError('Open booking issue not found.',404,'NOT_FOUND');
  sendSuccess(res,{id,issueReport:booking.issueReport},{message:'Booking issue resolved'});
}));
adminRoutes.get('/transactions',asyncHandler(async(req,res)=>{await connectDatabase();const filter:Record<string,unknown>={};if(req.query.status)filter.status=String(req.query.status);const rows=await PaymentModel.aggregate([{$match:filter},{$sort:{createdAt:-1}},{$limit:500},{$lookup:{from:'bookings',localField:'bookingId',foreignField:'_id',as:'booking'}},{$unwind:{path:'$booking',preserveNullAndEmptyArrays:true}},{$project:{id:{$toString:'$_id'},bookingId:{$toString:'$bookingId'},bookingNumber:'$booking.bookingNumber',customerName:'$booking.contact.name',managerId:'$booking.assignedManagerId',packageName:'$booking.packageSnapshot.name',amountMinor:1,currency:1,provider:1,providerRef:1,status:1,paidAt:1,createdAt:1}}]);sendSuccess(res,rows,{message:'Transactions loaded'});}));
