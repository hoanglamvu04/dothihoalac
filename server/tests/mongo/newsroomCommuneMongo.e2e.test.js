import test from 'node:test';
import assert from 'node:assert/strict';

test('MongoDB: commune plan, protected insert-only apply, audit and real area article filtering',{
  skip:process.env.DTHL_MONGO_E2E!=='true'&&'Run with isolated MongoDB CI',timeout:60000,
},async t=>{
  assert.equal(process.env.NODE_ENV,'test');
  const uri=process.env.MONGO_URI||'';
  assert.match(uri,/^mongodb:\/\/(?:127\.0\.0\.1|localhost):27017\/dthl_pr78_ci_communes$/);
  const [{default:mongoose},{default:request},{createApp},{signAccessToken},
    {default:Area},{default:Content},{default:User},{default:Role},{default:Permission},
    {default:UserRole},{default:RolePermission},{default:Audit},{seedAreas}]=await Promise.all([
      import('mongoose'),import('supertest'),import('../../src/app.js'),import('../../src/services/token.service.js'),
      import('../../src/modules/taxonomy/area.model.js'),import('../../src/modules/contents/content.model.js'),
      import('../../src/modules/users/user.model.js'),import('../../src/modules/roles/role.model.js'),
      import('../../src/modules/roles/permission.model.js'),import('../../src/modules/roles/userRole.model.js'),
      import('../../src/modules/roles/rolePermission.model.js'),import('../../src/modules/system/adminActivityLog.model.js'),
      import('../../src/seeds/seedAreas.js'),
    ]);
  await mongoose.connect(uri,{serverSelectionTimeoutMS:15000});
  t.after(async()=>mongoose.disconnect());
  for(const model of [Area,Content,User,Role,Permission,UserRole,RolePermission,Audit])await model.init();
  const [zone,district,existing,inactive]=await Area.create([
    {name:'Hòa Lạc',slug:'hoa-lac',areaType:'functional_zone',description:'Preserve legacy zone'},
    {name:'Thạch Thất',slug:'thach-that',areaType:'district'},
    {name:'Xã Yên Xuân',slug:'yen-xuan-2025',areaType:'commune',description:'Preserve existing commune'},
    {name:'Hạ Bằng',slug:'ha-bang',areaType:'commune',isActive:false},
  ]);
  const before=await Area.findById(existing._id).lean();
  const [admin,member]=await User.create([
    {email:'commune-admin@example.invalid',username:'communeadmin',displayName:'Catalog Admin',passwordHash:'test-only'},
    {email:'commune-member@example.invalid',username:'communemember',displayName:'Catalog Member',passwordHash:'test-only'},
  ]);
  const role=await Role.create({name:'Catalog manager',slug:'catalog-manager'});
  const permission=await Permission.create({name:'Manage taxonomy',slug:'manage_taxonomy'});
  await UserRole.create({userId:admin._id,roleId:role._id});
  await RolePermission.create({roleId:role._id,permissionId:permission._id});
  const auth=user=>({Authorization:'Bearer '+signAccessToken({sub:String(user._id),sid:String(new mongoose.Types.ObjectId())})});
  const app=createApp(), endpoint='/api/v1/admin/taxonomy/areas/newsroom-communes';
  await request(app).get(endpoint).expect(401);
  await request(app).post(endpoint).send({confirm:true}).expect(401);
  await request(app).get(endpoint).set(auth(member)).expect(403);
  await request(app).post(endpoint).set(auth(member)).send({confirm:true}).expect(403);
  await request(app).post(endpoint).set(auth(admin)).send({confirm:false}).expect(422);
  const plan=(await request(app).get(endpoint).set(auth(admin)).expect(200)).body.data;
  assert.equal(plan.ready,1);assert.equal(plan.missing,7);assert.equal(plan.blocked,1);
  assert.equal(await Area.countDocuments(),4,'preview/auth checks do not write');
  const result=(await request(app).post(endpoint).set(auth(admin)).send({confirm:true}).expect(200)).body.data;
  assert.equal(result.created.length,7);assert.equal(result.ready,8);assert.equal(result.blocked,1);
  assert.deepEqual(await Area.findById(existing._id).lean(),before);
  assert.equal((await Area.findById(zone._id)).areaType,'functional_zone');
  assert.equal((await Area.findById(district._id)).areaType,'district');
  assert.equal((await Area.findById(inactive._id)).isActive,false);
  assert.equal(await Audit.countDocuments({action:'taxonomy.newsroom-commune.create',adminId:admin._id}),7);
  const again=(await request(app).post(endpoint).set(auth(admin)).send({confirm:true}).expect(200)).body.data;
  assert.equal(again.created.length,0);assert.equal(await Area.countDocuments(),11);
  await Area.updateOne({_id:inactive._id},{$set:{isActive:true}});
  const final=(await request(app).get(endpoint).set(auth(admin)).expect(200)).body.data;
  assert.equal(final.ready,9);
  const publicAreas=(await request(app).get('/api/v1/taxonomy/areas').expect(200)).body.data;
  const communeSlugs=final.items.map(row=>row.area.slug);
  assert.ok(communeSlugs.every(slug=>publicAreas.some(row=>row.slug===slug&&row.areaType==='commune')));
  const commune=await Area.findOne({slug:'xa-hoa-lac'});
  const content=(slug,extra)=>({title:'Tin kiểm thử '+slug,slug,authorId:admin._id,contentType:'article',
    status:'published',visibility:'public',publishedAt:new Date(),...extra});
  await Content.create([
    content('commune-primary',{primaryAreaId:commune._id}),
    content('commune-secondary',{primaryAreaId:existing._id,areaIds:[commune._id]}),
    content('legacy-zone',{primaryAreaId:zone._id}),
    content('commune-draft',{primaryAreaId:commune._id,status:'draft'}),
    content('commune-private',{primaryAreaId:commune._id,visibility:'private'}),
  ]);
  const news=(await request(app).get('/api/v1/articles').query({area:commune.slug,limit:10,page:1}).expect(200)).body;
  assert.deepEqual(news.data.map(row=>row.slug).sort(),['commune-primary','commune-secondary']);
  assert.equal(news.meta.total,2);
  await t.test('smart public article search, Vietnamese dates, rank, scope and privacy',async()=>{
    const {default:Category}=await import('../../src/modules/taxonomy/category.model.js');
    const category=await Category.create({name:'Quy hoạch thử nghiệm',slug:'search-planning-test',contentScope:'article'});
    const other=await Category.create({name:'Khác thử nghiệm',slug:'search-other-test',contentScope:'article'});
    const today=new Date();
    const midnight=new Date(new Date(today.getTime()+7*3600000).toISOString().slice(0,10)+'T00:00:00+07:00');
    const old=new Date(midnight.getTime()-86400000);
    const fixture=(slug,extra)=>content(slug,{primaryAreaId:commune._id,primaryCategoryId:category._id,publishedAt:midnight,...extra});
    await Content.create([
      fixture('smart-title',{title:'Quy hoạch Hòa Lạc công bố',publishedAt:old}),
      fixture('smart-body',{title:'Thông tin mới của địa phương',bodyText:'Hòa Lạc đang triển khai quy hoạch'}),
      fixture('smart-today',{title:'Thông báo Quốc lộ 21'}),
      fixture('smart-other',{title:'Quy hoạch Hòa Lạc',primaryCategoryId:other._id}),
      fixture('smart-private',{title:'Quy hoạch Hòa Lạc',visibility:'private'}),
      fixture('smart-draft',{title:'Quy hoạch Hòa Lạc',status:'draft'}),
      fixture('smart-deleted',{title:'Quy hoạch Hòa Lạc',deletedAt:today}),
      fixture('smart-future',{title:'Tin tương lai',publishedAt:new Date(today.getTime()+86400000)}),
    ]);
    const search=async query=>(await request(app).get('/api/v1/articles').query({category:category.slug,limit:10,...query}).expect(200)).body;
    const ranked=await search({q:'quy hoach hoa lac',sort:'relevance',limit:1});
    assert.equal(ranked.meta.total,2);assert.equal(ranked.data[0].slug,'smart-title');
    const second=await search({q:'quy hoach hoa lac',sort:'relevance',limit:1,page:2});
    assert.equal(second.data[0].slug,'smart-body');assert.equal('bodyText' in second.data[0],false);
    assert.equal((await search({q:'quy hoach hoa lac',sort:'newest'})).data[0].slug,'smart-body');
    assert.equal((await search({q:'QL21'})).data[0].slug,'smart-today');
    const daily=await search({q:'tin mới hôm nay',area:commune.slug});
    assert.deepEqual(daily.data.map(row=>row.slug).sort(),['smart-body','smart-today']);
    assert.deepEqual((await search({q:'tin mới hôm nay',publishedFrom:old.toISOString(),publishedTo:new Date(midnight.getTime()-1).toISOString()})).data.map(row=>row.slug),['smart-title']);
    assert.equal((await search({q:'.*'})).meta.total,0);
    assert.equal((await search({q:'quy hoach',area:zone.slug})).meta.total,0);
  });
  // A rerun of the core area seed must not overwrite a configured commune,
  // including its slug/description or existing legacy records.
  await seedAreas();
  assert.deepEqual(await Area.findById(existing._id).lean(),before);
  assert.equal((await Area.findById(zone._id)).description,'Preserve legacy zone');
  assert.equal((await Area.findOne({slug:'xa-hoa-lac'}))._id.toString(),commune._id.toString());
});
