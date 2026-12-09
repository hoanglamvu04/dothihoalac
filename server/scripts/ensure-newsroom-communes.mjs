#!/usr/bin/env node
// Default is a read-only plan. Only --apply adds the fixed newsroom catalog.
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import {readNewsroomCommunePlan,ensureNewsroomCommunes} from '../src/modules/taxonomy/newsroomCommune.service.js';

dotenv.config({quiet:true});
const args=process.argv.slice(2);
if(args.some(arg=>arg!=='--apply')||args.length>1||!process.env.MONGO_URI){
  process.stderr.write('Usage: node scripts/ensure-newsroom-communes.mjs [--apply]; MONGO_URI required in server environment.\n');
  process.exitCode=2;
}else{
  try{
    await mongoose.connect(process.env.MONGO_URI,{autoIndex:false,autoCreate:false,serverSelectionTimeoutMS:10000,connectTimeoutMS:10000});
    const apply=args.includes('--apply');
    const result=apply?await ensureNewsroomCommunes():await readNewsroomCommunePlan();
    process.stdout.write(JSON.stringify({mode:apply?'apply':'read-only',...result},null,2)+'\n');
    if(apply&&result.ready!==result.total)process.exitCode=1;
  }catch(error){
    process.stderr.write('COMMUNE_CATALOG_FAILED: '+(error?.code||error?.name||'DatabaseError')+'\n');
    process.exitCode=2;
  }finally{await mongoose.disconnect().catch(()=>{});}
}
