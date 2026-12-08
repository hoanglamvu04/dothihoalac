import mongoose from 'mongoose';
import { getOrCreateModel } from '../../utils/modelHelpers.js';
// Independent append-only review records: syncing Google Docs cannot overwrite these.
const schema=new mongoose.Schema({
  contentId:{type:mongoose.Schema.Types.ObjectId,ref:'Content',required:true,index:true},
  kind:{type:String,enum:['source_review','correction'],required:true},
  text:{type:String,trim:true,required:true,maxlength:2000},
  sourceUrl:{type:String,trim:true,maxlength:2000,default:''},
  status:{type:String,enum:['pending','approved','rejected'],default:'pending'},
  submittedBy:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},
  reviewedBy:{type:mongoose.Schema.Types.ObjectId,ref:'User',default:null},
  reviewedAt:{type:Date,default:null},
},{timestamps:true,collection:'articleeditorialrecords'});
schema.index({contentId:1,status:1,createdAt:-1});
export default getOrCreateModel('ArticleEditorialRecord',schema,'articleeditorialrecords');
