import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat,mkdir,readdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {gzipSync} from 'node:zlib';
import {chromium,webkit,devices} from 'playwright';
import {isArchivedPath,isArchivedInternalHref} from '../../src/utils/newsroomScope.mjs';

const origin='http://127.0.0.1:4173';
const dist=fileURLToPath(new URL('../../dist/',import.meta.url));
const out=fileURLToPath(new URL('../../test-results/newsroom/',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.ico':'image/x-icon','.woff2':'font/woff2','.json':'application/json'};
const category={_id:'650000000000000000000001',slug:'quy-hoach',name:'Quy hoạch',contentScope:'article',isActive:true};
const emptyCategory={...category,_id:'650000000000000000000005',slug:'du-an-dtxd',name:'Dự án ĐTXD'};
const area={_id:'650000000000000000000002',slug:'hoa-lac',name:'Hòa Lạc',areaType:'commune',isActive:true};
const communeFixtures=[{...area,_id:'650000000000000000000010',slug:'xa-yen-xuan',name:'Xã Yên Xuân'},area,...['Yên Bài','Đoài Phương','Thạch Thất','Hạ Bằng','Tây Phương','Kiều Phú','Phú Cát'].map((name,i)=>({...area,_id:'65000000000000000000001'+(i+1),name,slug:['yen-bai','doai-phuong','thach-that','ha-bang','tay-phuong','kieu-phu','phu-cat'][i]}))];
const tag={_id:'650000000000000000000003',slug:'ho-so-thu-nghiem',name:'Chủ đề thử nghiệm',isActive:true};
const rows=Array.from({length:14},(_,i)=>({
  _id:(i+1).toString(16).padStart(24,'0'),slug:'nw13-fixture-'+i,title:i===0?'TIN THỬ NGHIỆM NEWSROOM HÒA LẠC':'Bài viết thử nghiệm '+i+' về quy hoạch Hòa Lạc',summary:'Sapo kiểm thử giao diện từ dữ liệu giả lập, không phải tin thật.',contentType:'article',status:'published',visibility:'public',publishedAt:new Date(Date.now()-i*60000).toISOString(),isFeatured:i===0,viewCount:14-i,primaryCategoryId:category,primaryAreaId:area,authorId:{displayName:'Biên tập thử nghiệm'},allowComments:false,tagIds:[tag],...(i===0?{thumbnailMediaId:{url:origin+'/fixture-broken.webp',width:1200,height:675}}:i===1?{thumbnailMediaId:{url:origin+'/fixture-image.svg',width:900,height:600}}:{})
}));
const profile={slug:'nw13-project',name:'Hồ sơ thử nghiệm',summary:'Dữ liệu hồ sơ giả lập phục vụ kiểm thử.',topic:tag};
const detail={...rows[0],article:{presentation:{format:'longform'},sourceNote:'Nguồn kiểm thử',sourceUrl:'https://example.org/source'},body:{bodyHtml:'<h2>Phần thứ nhất</h2><p style="line-height:2.2;margin-bottom:36px"><span style="line-height:2.5">Nội dung kiểm thử</span> và <a href="/nha-dat/old">liên kết cũ</a>.</p><p><br></p><p>Đoạn tiếp theo.</p><figure style="margin:36px 0;border-radius:12px"><img src="/fixture-image.svg" alt="Ảnh kiểm thử" style="margin:24px auto;border-radius:12px"><figcaption style="margin-top:24px">Chú thích ảnh kiểm thử.</figcaption></figure><h3>Phần thứ hai</h3><p>Phần đọc tiếp.</p>',readingTime:2},editorialRecords:[{kind:'correction',text:'Thông báo đính chính thử nghiệm',reviewedAt:new Date().toISOString()}]};
const json=(route,data,meta,status=200)=>route.fulfill({status,json:{success:status===200,data,...(meta?{meta}:{})}});
const meta=(total,limit=100,page=1)=>({page,limit,total,totalPages:Math.max(1,Math.ceil(total/limit))});
async function mock(context,archivedCalls,hasMedia=false,areaCalls=null,portraitLead=false,fullDrawer=false,accountUser=null,desktopFeed=false){
  await context.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin)return route.abort();
    const p=url.pathname;
    if(p==='/fixture-broken.webp')return route.fulfill({status:404,body:''});
    if(p==='/fixture-portrait.svg')return route.fulfill({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900"><rect width="600" height="900" fill="#285740"/></svg>'});
    if(p==='/fixture-image.svg')return route.fulfill({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600"><rect width="900" height="600" fill="#285740"/></svg>'});
    if(!p.startsWith('/api/v1/'))return route.continue();
    const endpoint=p.slice('/api/v1'.length);
    if(/^\/(?:community|properties|jobs|projects|drafts)(?:\/|$)/.test(endpoint)){archivedCalls.push(p);return json(route,null,undefined,404);}
    if(endpoint==='/taxonomy/bootstrap')return json(route,{categories:[category,emptyCategory,{...category,slug:'old-property',name:'Legacy',contentScope:'property'},...(hasMedia?[{...category,_id:'650000000000000000000004',slug:'anh-video',name:'Ảnh & Video'}]:[]) ,...(fullDrawer?['ha-tang','kinh-te','giao-duc','doi-song'].map((slug,i)=>({...category,_id:'65000000000000000000002'+i,slug,name:['Hạ tầng','Kinh tế','Giáo dục','Đời sống'][i]})):[])],areas:areaCalls||fullDrawer?communeFixtures:[area],tags:[tag]});
    if(endpoint==='/auth/me'&&accountUser)return json(route,accountUser);
    if(endpoint==='/users/me/profile'&&accountUser)return json(route,accountUser.profile);
    if(endpoint==='/users/me/bookmarks'&&accountUser)return json(route,[{_id:'650000000000000000000096',contentId:rows[1]}],meta(1));
    if(endpoint==='/auth/me'||endpoint==='/auth/refresh')return json(route,null,undefined,401);
    if(endpoint==='/system/branding')return json(route,{});
    if(endpoint==='/articles'){
      const limit=Number(url.searchParams.get('limit')||12),page=Number(url.searchParams.get('page')||1);
      const q=url.searchParams.get('q');
      const categorySlug=url.searchParams.get('category');
      const areaSlug=url.searchParams.get('area');
      if(areaCalls&&areaSlug)areaCalls.push({area:areaSlug,page,limit,snapshot:url.searchParams.get('publishedTo')});
      const areaSource=areaCalls&&areaSlug==='xa-yen-xuan'?[...rows,...rows.map((row,i)=>({...row,_id:(i+15).toString(16).padStart(24,'0'),slug:'nw13-area-fixture-'+i}))].map(row=>({...row,primaryAreaId:communeFixtures[0]})):rows;
      const source=portraitLead?areaSource.map((row,i)=>i===0?{...row,thumbnailMediaId:{url:origin+'/fixture-portrait.svg',width:600,height:900}}:row):areaSource;
      const feed=desktopFeed&&url.searchParams.get('sort')==='popular'?[{...rows[1],_id:'650000000000000000000098',slug:'nw13-popular-only',title:'Tin đọc nhiều riêng trong kiểm thử',viewCount:100},...source]:source;
      const matches=feed.filter(row=>(!areaSlug||row.primaryAreaId.slug===areaSlug)&&(!categorySlug||row.primaryCategoryId.slug===categorySlug)&&(!q||row.title.toLowerCase().includes(q.toLowerCase())));
      return json(route,matches.slice((page-1)*limit,page*limit),meta(matches.length,limit,page));
    }
    if(endpoint==='/articles/nw13-preview')return json(route,{...detail,slug:'nw13-preview',title:'Bản nháp thử nghiệm',status:'draft',visibility:'private',viewerAccess:{preview:true}});
    if(endpoint==='/articles/nw13-fixture-0')return json(route,detail);
    if(/^\/articles\/nw13-fixture-\d+\/related$/.test(endpoint))return json(route,rows.slice(1,5));
    if(endpoint==='/editorial-projects')return json(route,[profile],meta(1));
    if(endpoint==='/editorial-projects/nw13-project')return json(route,{profile,items:rows.slice(0,3),meta:meta(3)});
    if(endpoint.startsWith('/articles/'))return json(route,null,undefined,404);
    if(endpoint.endsWith('/comments'))return json(route,[],meta(0));
    return json(route,[]);
  });
}
async function visible(page,selector){await page.locator(selector).first().waitFor({state:'visible',timeout:15000});}
async function checkPage(page,label){
  assert.equal(await page.locator('main').count(),1,label+' main landmark');
  const dimensions=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
  assert.ok(dimensions.scroll<=dimensions.width+2,label+' horizontal overflow '+JSON.stringify(dimensions));
  const hrefs=await page.locator('a[href]').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('href')));
  assert.deepEqual(hrefs.filter(href=>href&&!href.startsWith('#')&&isArchivedInternalHref(href,origin+new URL(page.url()).pathname)),[],label+' archived links');
}
// Exercise real wrapping with long/short text without changing fixture data or CSS.
async function checkHeadlineClamp(page,selector){
  const links=page.locator(selector);
  assert.ok(await links.count()>0,'headline links exist: '+selector);
  const results=await links.evaluateAll(nodes=>nodes.map(link=>{
    const original=link.textContent;
    const long='Thông báo quy hoạch và phát triển đô thị Hòa Lạc '.repeat(40);
    try{
      link.textContent=long;
      const s=getComputedStyle(link),leading=parseFloat(s.lineHeight);
      const longHeight=link.getBoundingClientRect().height;
      const overflow=link.scrollHeight>link.clientHeight;
      const clamp=s.getPropertyValue('-webkit-line-clamp');
      const textOverflow=s.textOverflow;
      const overflowY=s.overflowY;
      const fullText=link.textContent===long;
      link.textContent='Tin mới';
      const shortHeight=link.getBoundingClientRect().height;
      return {leading,longHeight,shortHeight,overflow,clamp,textOverflow,overflowY,fullText};
    }finally{link.textContent=original;}
  }));
  for(const r of results){
    assert.equal(r.clamp,'2','native two-line clamp');
    assert.equal(r.textOverflow,'ellipsis');
    assert.equal(r.overflowY,'hidden');
    assert.ok(r.leading>0&&Math.abs(r.longHeight-2*r.shortHeight)<1.5&&r.longHeight<=2*r.leading+1.5,'long title uses exactly two rendered lines: '+JSON.stringify(r));
    assert.ok(Math.abs(r.shortHeight-r.leading)<1.5,'short title stays one line: '+JSON.stringify(r));
    assert.ok(r.overflow,'long title is actually clipped');
    assert.equal(r.fullText,true,'full source text remains in the link');
  }
}
// A carousel article is nested in its own wrapper; assert the visible line is
// on the second wrapper, not an article-level border that can be reset.
async function checkCommuneDividers(page,selector){
  const section=page.locator(selector);
  const column=section.locator('.editorial-commune__column').first();
  await column.locator('.editorial-commune__item').nth(1).waitFor({state:'attached'});
  const metrics=await column.evaluate(node=>{
    const [first,second]=node.children;
    const a=first.querySelector('.editorial-story'),b=second.querySelector('.editorial-story');
    const style=getComputedStyle(second),firstStyle=getComputedStyle(first);
    const box=second.getBoundingClientRect(),aBox=a.getBoundingClientRect(),bBox=b.getBoundingClientRect();
    return {width:style.borderTopWidth,line:style.borderTopStyle,color:style.borderTopColor,
      firstTop:firstStyle.borderTopWidth,firstBottom:getComputedStyle(a).borderBottomWidth,
      lastBottom:getComputedStyle(b).borderBottomWidth,wrapperBottom:style.borderBottomWidth,
      before:box.top-aBox.bottom,after:bBox.top-box.top,ruleWidth:box.width,cardWidth:aBox.width};
  });
  assert.equal(metrics.width,'1px','one visible divider between stories');
  assert.equal(metrics.line,'solid');
  assert.notEqual(metrics.color,'rgba(0, 0, 0, 0)');
  assert.equal(metrics.firstTop,'0px','no leading rule on first item');
  assert.equal(metrics.firstBottom,'0px','no redundant card border');
  assert.equal(metrics.lastBottom,'0px','no trailing card border');
  assert.equal(metrics.wrapperBottom,'0px','no trailing wrapper border');
  assert.ok(metrics.before>=15&&metrics.after>=16,'breathing room around divider: '+JSON.stringify(metrics));
  assert.ok(Math.abs(metrics.ruleWidth-metrics.cardWidth)<1,'divider spans full card width');
  const rules=await column.evaluate(node=>Array.from(node.children).map(child=>({top:getComputedStyle(child).borderTopWidth,bottom:getComputedStyle(child).borderBottomWidth})));
  assert.deepEqual(rules.map(rule=>rule.top),rules.map((_,index)=>index===0?'0px':'1px'),'one rule between every adjacent row');
  assert.ok(rules.every(rule=>rule.bottom==='0px'),'no trailing or double dividers');
}
// M01.11: real images keep their layout; absent or failed images reserve no space.
async function checkMobileOpening(page){
  await visible(page,'.editorial-main-section>.editorial-section-heading');
  assert.equal(await page.locator('.editorial-main-section>.editorial-section-heading h2').textContent(),'Tiêu điểm');
  const cards=await page.locator('.editorial-top-grid .editorial-story').evaluateAll(nodes=>nodes.map(node=>{
    const image=node.querySelector('.editorial-image'),box=image.getBoundingClientRect(),body=node.querySelector('.editorial-story__body'),copy=body.getBoundingClientRect(),card=node.getBoundingClientRect();
    const summary=body.querySelector('p');
    return {lead:node.classList.contains('editorial-story--lead'),fallback:!!image.querySelector('.home-media-fallback'),imageDisplay:getComputedStyle(image).display,width:box.width,height:box.height,radius:getComputedStyle(image).borderRadius,cardWidth:card.width,copyWidth:copy.width,headingFirst:body.firstElementChild.matches('h3.newsroom-card-title'),bodyRight:copy.right,imageLeft:box.left,bodyLeft:copy.left,imageRight:box.right,summaryDisplay:summary?getComputedStyle(summary).display:null,summaryClamp:summary?getComputedStyle(summary).getPropertyValue('-webkit-line-clamp'):null};
  }));
  assert.equal(cards.length,3,'one feature plus two secondary stories');
  assert.equal(cards.filter(card=>card.lead).length,1);
  assert.ok(cards.some(card=>!card.lead&&card.fallback),'missing thumbnail fixture present');
  assert.ok(cards.some(card=>!card.lead&&!card.fallback),'real thumbnail fixture present');
  for(const card of cards){
    assert.equal(card.radius,'0px');assert.equal(card.headingFirst,true);
    if(card.fallback){
      assert.equal(card.imageDisplay,'none','missing/failed image not rendered');
      assert.equal(card.width,0);
      assert.ok(Math.abs(card.copyWidth-card.cardWidth)<2,'text-only story uses full width');
    }else if(card.lead){
      assert.ok(Math.abs(card.width-card.cardWidth)<2,'lead remains full width');
      assert.ok(Math.abs(card.width/card.height-16/9)<0.04,'16:9 lead');
    }else{
      assert.ok(Math.abs(card.width/card.cardWidth-.32)<0.02,'compact thumbnail');
      assert.ok(Math.abs(card.width/card.height-4/3)<0.04,'4:3 thumbnail');
      assert.ok(card.imageRight<=card.bodyLeft-10,'thumbnail left of copy');
    }
    if(card.lead)assert.equal(card.summaryClamp,'2');
    else assert.equal(card.summaryDisplay,'none');
  }
  const timeline=page.locator('.editorial-timeline');
  assert.equal(await timeline.locator('li').count(),3,'three recent stories');
  assert.equal(await timeline.getByRole('link',{name:'Xem tất cả',exact:true}).getAttribute('href'),'/tin-tuc');
  const panel=await timeline.evaluate(node=>{
    const heading=node.querySelector('h2'),header=node.querySelector('.editorial-timeline__heading'),first=node.querySelector('li'),last=node.querySelector('li:last-child');
    const title=first.querySelector('h3 a'),time=first.querySelector('time'),t=time.getBoundingClientRect(),h=title.getBoundingClientRect(),s=getComputedStyle(title);
    return {background:getComputedStyle(node).backgroundColor,headerBorder:getComputedStyle(header).borderBottomWidth,marker:getComputedStyle(heading,'::before').width,icons:header.querySelectorAll('svg').length,weight:s.fontWeight,size:s.fontSize,clamp:s.getPropertyValue('-webkit-line-clamp'),below:t.top>=h.bottom&&t.top-h.bottom<=8,aligned:Math.abs(t.left-h.left)<1,fullWidth:Math.abs(h.width-first.clientWidth)<2,metaSize:getComputedStyle(time).fontSize,titleFirst:first.firstElementChild.matches('h3'),realDate:time.dateTime,lastBorder:getComputedStyle(last).borderBottomWidth};
  });
  assert.notEqual(panel.background,'rgba(0, 0, 0, 0)');assert.equal(panel.headerBorder,'0px');assert.equal(panel.marker,'3px');
  assert.equal(panel.icons,1,'only link arrow');assert.equal(panel.weight,'500');assert.equal(panel.size,'16px');assert.equal(panel.clamp,'2');
  assert.equal(panel.below,true,'date follows title');assert.equal(panel.aligned,true,'date and title share left edge');assert.equal(panel.fullWidth,true,'headline occupies full row');assert.equal(panel.metaSize,'12px');assert.equal(panel.titleFirst,true,'reading order title then date');assert.ok(Number.isFinite(Date.parse(panel.realDate)));assert.equal(panel.lastBorder,'0px');
  const markers=await page.locator('.editorial-commune__head h2,.editorial-topic .editorial-section-heading h2').evaluateAll(nodes=>nodes.map(node=>getComputedStyle(node,'::before').width));
  assert.ok(markers.every(width=>width==='3px'),'consistent section markers');
  await checkHeadlineClamp(page,'.editorial-timeline .newsroom-card-title__link');
}
// M01.13: PA3 mobile rail; inspect effective styles, including old !important
// palette rules, and make sure selection follows the real route.
async function checkMobileCategoryRail(page,activeHref){
  const rail=page.locator('.newsroom-mobile-rail');
  await rail.waitFor({state:'visible'});
  const active=rail.locator('[aria-current="page"]');
  await active.waitFor({state:'visible'});
  assert.equal(await active.getAttribute('href'),activeHref);
  const metrics=await rail.evaluate(node=>{
    const outer=node.parentElement,box=outer.getBoundingClientRect(),s=getComputedStyle(outer);
    const inner=getComputedStyle(node);
    const masthead=getComputedStyle(outer.closest('.dthl-header').querySelector('.dthl-header-main'));
    const links=[...node.querySelectorAll('a')].map(link=>{
      const css=getComputedStyle(link),after=getComputedStyle(link,'::after');
      return {active:link.getAttribute('aria-current')==='page',background:css.backgroundColor,shadow:css.boxShadow,
        size:css.fontSize,weight:css.fontWeight,height:link.getBoundingClientRect().height,color:css.color,
        indicator:after.content,indicatorColor:after.backgroundColor,indicatorHeight:after.height,indicatorWidth:after.width};
    });
    const home=node.querySelector('.newsroom-nav-home');
    return {links,marginLeft:box.left,marginRight:innerWidth-box.right,border:s.borderTopWidth,radius:s.borderTopLeftRadius,
      outerBorders:[s.borderTopWidth,s.borderRightWidth,s.borderBottomWidth,s.borderLeftWidth],outerShadow:s.boxShadow,
      innerBorders:[inner.borderTopWidth,inner.borderRightWidth,inner.borderBottomWidth,inner.borderLeftWidth],
      innerRadii:[inner.borderTopLeftRadius,inner.borderTopRightRadius,inner.borderBottomLeftRadius,inner.borderBottomRightRadius],
      innerShadow:inner.boxShadow,mastheadBottom:masthead.borderBottomWidth,
      overflow:getComputedStyle(node).overflowX,homeLabel:home.getAttribute('aria-label'),
      homeTextDisplay:getComputedStyle(home.querySelector('span')).display,homeIcon:home.querySelector('svg')?.getBoundingClientRect().width};
  });
  assert.equal(metrics.border,'0px','no outer rail border');assert.equal(metrics.radius,'0px');
  assert.deepEqual(metrics.outerBorders,['0px','0px','0px','0px']);assert.equal(metrics.outerShadow,'none');
  assert.deepEqual(metrics.innerBorders,['0px','0px','0px','0px'],'inner rail has no border');
  assert.deepEqual(metrics.innerRadii,['0px','0px','0px','0px'],'inner rail is not rounded');
  assert.equal(metrics.innerShadow,'none');
  assert.equal(metrics.mastheadBottom,'0px','no legacy divider directly above category rail');
  assert.ok(Math.abs(metrics.marginLeft-14)<1&&Math.abs(metrics.marginRight-14)<1,'rail aligned to story margins');
  assert.equal(metrics.overflow,'auto');assert.equal(metrics.homeLabel,'Trang chủ');assert.equal(metrics.homeTextDisplay,'none');assert.equal(metrics.homeIcon,19);
  assert.equal(metrics.links.filter(link=>link.active).length,1,'one current navigation link');
  for(const link of metrics.links){
    assert.equal(link.background,'rgba(0, 0, 0, 0)','no active or hover fill');
    assert.equal(link.shadow,'none','no legacy red inset shadow');
    assert.equal(link.size,'14px');assert.equal(link.weight,'500');assert.ok(link.height>=44);
    if(link.active){
      assert.equal(link.indicatorHeight,'2px');assert.equal(link.indicatorWidth,'26px');
      assert.equal(link.indicatorColor,link.color,'green indicator matches selected link');
    }else assert.ok(link.indicator==='none'||link.indicator==='normal','inactive link has no indicator');
  }
}
async function checkArticleMediaAndReactions(page){
  const figure=page.locator('.nr-article-body .article-body figure').first();
  await figure.waitFor({state:'visible'});
  const corners=await figure.evaluate(node=>[node,...node.querySelectorAll('img')].map(element=>{
    const css=getComputedStyle(element);
    return [css.borderTopLeftRadius,css.borderTopRightRadius,css.borderBottomRightRadius,css.borderBottomLeftRadius];
  }));
  assert.ok(corners.length>=2,'figure and inline photo present');
  for(const radii of corners)assert.deepEqual(radii,['0px','0px','0px','0px'],'square photo corners including imported radius');
  const choices=page.locator('.nr-reactions .reaction-picker__choices');
  await choices.waitFor({state:'visible'});
  const buttons=await choices.locator('button').evaluateAll(nodes=>nodes.map(button=>{
    const box=button.getBoundingClientRect(),icon=button.querySelector('svg').getBoundingClientRect(),label=button.querySelector('small').getBoundingClientRect();
    const css=getComputedStyle(button);
    const center=rect=>(rect.top+rect.bottom)/2;
    return {top:box.top,bottom:box.bottom,left:box.left,right:box.right,height:box.height,
      horizontal:icon.right<=label.left-3,centerDelta:Math.abs(center(icon)-center(label)),
      direction:css.flexDirection,pressed:button.getAttribute('aria-pressed')};
  }));
  assert.equal(buttons.length,2);
  for(const button of buttons){
    assert.equal(button.direction,'row');assert.equal(button.pressed,'false');
    assert.ok(button.height>=43.5&&button.horizontal&&button.centerDelta<1.5,'icon and label aligned on one line: '+JSON.stringify(button));
  }
  assert.ok(Math.abs(buttons[0].top-buttons[1].top)<1&&Math.abs(buttons[0].bottom-buttons[1].bottom)<1,'both reactions on one row');
  assert.ok(buttons[0].right<=buttons[1].left-4,'clear separation between buttons');
  const utilities=await page.locator('.nr-reactions .reaction-actions>button').evaluateAll(nodes=>nodes.map(button=>{
    const box=button.getBoundingClientRect(),icon=button.querySelector('svg').getBoundingClientRect();
    const text=Array.from(button.childNodes).find(node=>node.nodeType===3&&node.textContent.trim());
    const range=document.createRange();range.selectNodeContents(text);
    const label=range.getBoundingClientRect(),css=getComputedStyle(button);
    return {top:box.top,bottom:box.bottom,left:box.left,right:box.right,height:box.height,
      direction:css.flexDirection,horizontal:icon.right<=label.left-2,
      centerDelta:Math.abs((icon.top+icon.bottom-label.top-label.bottom)/2),radius:css.borderTopLeftRadius,background:css.backgroundColor};
  }));
  assert.equal(utilities.length,3);
  for(const item of utilities){
    assert.equal(item.direction,'row');
    assert.ok(item.height>=43.5&&item.horizontal&&item.centerDelta<4,'utility icon and text inline: '+JSON.stringify(item));
    assert.equal(item.radius,'999px');
    assert.ok(Math.abs(item.top-utilities[0].top)<1&&Math.abs(item.bottom-utilities[0].bottom)<1,'utility buttons same row');
  }
  assert.ok(utilities[2].right<=await page.evaluate(()=>document.documentElement.clientWidth)+1,'utility group fits viewport');
}
async function robots(page,value){await page.waitForFunction(expected=>document.querySelector('meta[name="robots"]')?.content.includes(expected),value);}
test('NW13 production-build Chromium smoke (6 widths) and WebKit phone typography, isolated fixture API', {timeout:300000}, async t=>{
  const server=createServer(async(req,res)=>{
    try{
      const pathname=decodeURIComponent(new URL(req.url,origin).pathname);
      let target=path.resolve(dist,'.'+pathname);
      if(target!==path.resolve(dist)&&!target.startsWith(path.resolve(dist)+path.sep)){res.writeHead(400);res.end();return;}
      if(!(await stat(target).catch(()=>null))?.isFile()){
        if(path.extname(pathname)){res.writeHead(404);res.end();return;}
        target=path.join(dist,'index.html');
      }
      res.writeHead(200,{'Content-Type':types[path.extname(target)]||'application/octet-stream'});
      res.end(await readFile(target));
    }catch{res.writeHead(500);res.end();}
  });
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(4173,'127.0.0.1',resolve);});
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const browser=await chromium.launch({headless:true});
  t.after(()=>browser.close());
  const assets=await readdir(path.join(dist,'assets'));
  const jsSizes=await Promise.all(assets.filter(name=>name.endsWith('.js')).map(async name=>({name,gzipBytes:gzipSync(await readFile(path.join(dist,'assets',name))).length})));
  console.log('NW13 build metrics (gzip bytes, largest chunks):',JSON.stringify(jsSizes.sort((a,b)=>b.gzipBytes-a.gzipBytes).slice(0,5)));
  for(const width of [320,360,390,768,1024,1440]){
    await t.test('viewport '+width,async()=>{
      const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',serviceWorkers:'block'});
      const errors=[],archivedCalls=[];
      await mock(context,archivedCalls,width===390);
      const page=await context.newPage();
      page.on('pageerror',error=>errors.push(error.message));
      try{
        await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
        await visible(page,'.editorial-story--lead h3');
        await page.locator('.editorial-story--lead .home-media-fallback').waitFor({state:'attached'});
        assert.equal(await page.locator('.editorial-story--lead .home-media-fallback').isVisible(),width>760,'desktop fallback remains visible, mobile text-only');
        await checkPage(page,'home '+width);
        await checkHeadlineClamp(page,'.editorial-top-grid .newsroom-card-title__link');
        const dock=page.getByRole('navigation',{name:'Điều hướng nhanh Đô Thị Hòa Lạc'});
        if(width<=760){
          await dock.waitFor({state:'visible'});
          assert.equal(await dock.getByRole('link',{name:'Trang chủ',exact:true}).getAttribute('aria-current'),'page');
          assert.equal(await dock.getByRole('link',{name:width===390?'Ảnh & Video':'Hồ sơ dự án',exact:true}).getAttribute('href'),width===390?'/tin-tuc?category=anh-video':'/ho-so-du-an');
          await checkMobileOpening(page);
          await checkMobileCategoryRail(page,'/');
          // Existing saved hide/compact preferences must not override the phone masthead.
          await page.evaluate(()=>localStorage.setItem('dthl-header-preferences-v1',JSON.stringify({mode:'manual',compactOnScroll:true})));
          await page.reload({waitUntil:'domcontentloaded'});
          await visible(page,'.editorial-story--lead h3');
          await page.evaluate(()=>window.scrollTo(0,600));
          await page.waitForFunction(()=>window.scrollY>120 && document.querySelector('.dthl-header')?.classList.contains('is-scrolled'));
          assert.equal(await page.locator('.dthl-header.is-hidden,.dthl-header.is-compact,.dthl-header-activator').count(),0);
          assert.ok(Math.abs((await page.locator('.dthl-header').boundingBox()).y)<2,'phone header stays at viewport top');
          await page.evaluate(()=>window.scrollTo(0,0));
          await page.waitForFunction(()=>window.scrollY===0);
          const headlines=await page.locator('.editorial-top-grid .editorial-story__body > .newsroom-card-title').evaluateAll(nodes=>nodes.map(node=>{
            const link=node.querySelector('a');
            const style=getComputedStyle(node),linkStyle=getComputedStyle(link);
            const typography=s=>({size:s.fontSize,weight:s.fontWeight,leading:s.lineHeight,family:s.fontFamily,spacing:s.letterSpacing,style:s.fontStyle,transform:s.textTransform});
            return {tag:node.tagName,headingClass:node.className,linkClass:link.className,heading:typography(style),link:typography(linkStyle),linkWidth:link.getBoundingClientRect().width,headingWidth:node.getBoundingClientRect().width};
          }));
          assert.ok(headlines.length>=2,'lead and secondary headings exist');
          for(const title of headlines){
            assert.equal(title.tag,'H3','lead and secondary use identical heading markup');
            assert.equal(title.headingClass,'newsroom-card-title','lead and secondary use the actual same class');
            assert.ok(Math.abs(title.linkWidth-title.headingWidth)<1,'full-width headline link');
            assert.equal(title.linkClass,'newsroom-card-title__link');
            assert.equal(title.heading.size,'16px','mobile lead and secondary share the same headline size');
            assert.equal(title.heading.weight,'500');
            assert.ok(Math.abs(parseFloat(title.heading.leading)-16*1.42)<0.1);
            assert.equal(title.heading.transform,'none','source title is not transformed');
            assert.deepEqual(title.link,title.heading,'clickable headline inherits the full typography');
            assert.deepEqual(title.heading,headlines[0].heading,'all large home headline styles are identical');
          }
          assert.equal(await page.locator('.newsroom-home h1').count(),1,'one semantic page h1');
          assert.equal(await page.locator('.newsroom-home h1').textContent(),'Đô Thị Hòa Lạc – Tin tức địa phương');
          assert.equal(await page.locator('.editorial-story--lead .newsroom-card-title__link').textContent(),rows[0].title,'preserve uppercase CMS title');
          await page.locator('.editorial-secondary img.content-image').first().waitFor({state:'visible'});
          await page.waitForFunction(()=>document.querySelector('.editorial-secondary img.content-image')?.naturalWidth>0);
          assert.equal(await page.locator('.newsroom-mobile-search-link').getAttribute('href'),'/tim-kiem');
          const bottomBox=await dock.boundingBox();
          assert.ok(bottomBox.y+bottomBox.height<=901 && bottomBox.y>=825,'bottom dock visible within viewport');
        }else{
          assert.equal(await dock.isVisible(),false,'desktop/tablet preserves existing shell');
          const desktopLead=await page.locator('.editorial-story--lead h3').evaluate(node=>getComputedStyle(node).fontSize);
          const leadSizes={768:'26px',1024:'24px',1440:'30px'};
          assert.equal(desktopLead,leadSizes[width],width<1024?'tablet lead typography is unchanged':'M02 responsive desktop lead typography');
        }
        await page.locator('.newsroom-skip-link').focus();
        assert.equal(await page.locator('.newsroom-skip-link').evaluate(node=>node===document.activeElement),true);
        await page.keyboard.press('Enter');
        assert.equal(await page.locator('#newsroom-main').evaluate(node=>node===document.activeElement),true);
        const trigger=page.locator('.dthl-mobile-menu-button');
        if(await trigger.isVisible()){
          await trigger.click();
          const drawer=page.getByRole('dialog',{name:'Chuyên mục',exact:true});
          const close=drawer.getByRole('button',{name:'Đóng menu',exact:true});
          await drawer.waitFor({state:'visible'});
          assert.equal(await trigger.getAttribute('aria-expanded'),'true');
          assert.equal(await drawer.locator('.newsroom-v4-drawer-group[aria-label="Tin tức"]').count(),1);
          assert.equal(await drawer.locator('.newsroom-v4-drawer-group[aria-label="Tin theo xã"] a[href="/khu-vuc/hoa-lac"]').count(),1);
          assert.equal(await drawer.locator('.newsroom-v4-drawer-group[aria-label="Tiện ích"] a[href="/ho-so-du-an"]').count(),1);
          assert.equal(await drawer.locator('.newsroom-v4-account-heading').textContent(),'Tài khoản');
          assert.ok(await drawer.locator('.newsroom-pa3-categories a svg').count()>0,'PA3 category icons present');
          await page.waitForFunction(()=>document.activeElement===document.querySelector('.dthl-mobile-nav__header button'));
          // The real overlay intentionally covers the original trigger. Close via its own control.
          await close.click();
          await drawer.waitFor({state:'detached'});
          assert.equal(await trigger.getAttribute('aria-expanded'),'false');
          await page.waitForFunction(()=>document.activeElement===document.querySelector('.dthl-mobile-menu-button'));
          // Keyboard reopen; ensure focus stays within the dialog in both directions.
          await page.keyboard.press('Enter');
          await drawer.waitFor({state:'visible'});
          await page.waitForFunction(()=>document.activeElement===document.querySelector('.dthl-mobile-nav__header button'));
          await page.keyboard.press('Shift+Tab');
          assert.equal(await drawer.evaluate(node=>node.contains(document.activeElement)),true,'reverse Tab stays in mobile drawer');
          assert.equal(await close.evaluate(node=>node===document.activeElement),false,'reverse Tab wraps to last control');
          await page.keyboard.press('Tab');
          assert.equal(await close.evaluate(node=>node===document.activeElement),true,'Tab wraps to close button');
          await page.keyboard.press('Escape');
          await drawer.waitFor({state:'detached'});
          assert.equal(await trigger.getAttribute('aria-expanded'),'false');
          await page.waitForFunction(()=>document.activeElement===document.querySelector('.dthl-mobile-menu-button'));
          assert.equal(await page.evaluate(()=>document.body.classList.contains('dthl-mobile-drawer-open')),false,'drawer scroll lock released');
          if(width<=760){
            const bottomTrigger=dock.getByRole('button',{name:'Chuyên mục',exact:true});
            await page.evaluate(()=>window.scrollTo(0,600));
            await bottomTrigger.click();
            await drawer.waitFor({state:'visible'});
            await close.click();
            await drawer.waitFor({state:'detached'});
            await page.waitForFunction(()=>document.activeElement===document.querySelector('.newsroom-mobile-dock button'));
            assert.equal(await bottomTrigger.getAttribute('aria-expanded'),'false');
          }
        }
        await page.goto(origin+'/tin-tuc?category=quy-hoach',{waitUntil:'domcontentloaded'});
        await visible(page,'.nr-results .nr-story-row');
        await page.waitForFunction(()=>document.querySelector('.nr-list-header h1')?.textContent==='Quy hoạch');
        if(width<=760){
          assert.equal(await page.locator('.nr-category-rail').isVisible(),false,'no duplicate mobile category rail');
          assert.equal(await page.locator('.newsroom-mobile-rail').isVisible(),true);
          await checkMobileCategoryRail(page,'/tin-tuc?category=quy-hoach');
          assert.equal(await page.locator('.nr-search-row--desktop').isVisible(),false);
          assert.equal(await page.locator('.nr-search-row--mobile').isVisible(),false,'search collapsed initially');
          assert.equal(await page.locator('.nr-filter-chips').isVisible(),false,'current category is navigation, not extra filter');
          assert.equal(await page.locator('.nr-filter-details summary').innerText(),'Tìm & lọc');
          const listingTop=await page.locator('.nr-list-header').boundingBox();
          const resultsTop=await page.locator('.nr-results-head').boundingBox();
          assert.ok(resultsTop.y-listingTop.y<160,'compact mobile listing controls');
        }else{
          assert.equal(await page.locator('.nr-category-rail').isVisible(),true,'desktop category rail retained');
          assert.equal(await page.locator('.nr-search-row--desktop').isVisible(),true);
        }
        await page.locator('.nr-filter-details summary').click();
        assert.equal(await page.locator('.nr-filter-details').getAttribute('open'),'');
        assert.equal(await page.locator('.nr-search-row--mobile').isVisible(),width<=760,'only the appropriate search row is visible');
        await checkPage(page,'listing '+width);
        await checkHeadlineClamp(page,'.nr-results .newsroom-card-title__link');
        if(width<=760){
          const geometry=await page.locator('.nr-results .nr-story-row').first().evaluate(node=>{
            const media=node.querySelector('.nr-story-media'),box=media.getBoundingClientRect();
            return {width:box.width,height:box.height,radius:getComputedStyle(media).borderRadius,hidden:getComputedStyle(node.querySelector('.nr-story-image-link')).display==='none',copyWidth:node.querySelector('.nr-story-copy').getBoundingClientRect().width,cardWidth:node.getBoundingClientRect().width};
          });
          if(geometry.hidden)assert.ok(Math.abs(geometry.copyWidth-geometry.cardWidth)<2,'missing image: full-width copy');
          else assert.ok(geometry.width>=width-32 && Math.abs(geometry.width/geometry.height-16/9)<0.04,'full-width listing lead');
          assert.equal(await page.locator('.nr-results--lead').count(),1);
          const compact=await page.locator('.nr-results .nr-story-row').evaluateAll(nodes=>nodes.slice(1).map(node=>{const image=node.querySelector('.nr-story-image-link'),copy=node.querySelector('.nr-story-copy').getBoundingClientRect(),box=image.getBoundingClientRect(),card=node.getBoundingClientRect();return {hidden:getComputedStyle(image).display==='none',left:box.right<=copy.left-10,width:box.width,cardWidth:card.width,copyWidth:copy.width};}));
          assert.ok(compact.length>0);
          for(const row of compact){if(row.hidden)assert.ok(Math.abs(row.copyWidth-row.cardWidth)<2);else{assert.ok(row.left,'listing thumbnail left');assert.ok(Math.abs(row.width/row.cardWidth-.32)<.02);}}
          assert.equal(geometry.radius,'0px');
          const listingTitle=await page.locator('.nr-results .nr-story-copy > h2').first().evaluate(node=>{
            const link=node.querySelector('a');
            return {headingClass:node.className,linkClass:link.className,size:getComputedStyle(node).fontSize,weight:getComputedStyle(node).fontWeight,linkSize:getComputedStyle(link).fontSize};
          });
          assert.deepEqual(listingTitle,{headingClass:'newsroom-card-title',linkClass:'newsroom-card-title__link',size:'16px',weight:'500',linkSize:'16px'},'listing and home share the headline class and scale');
          await page.locator('.nr-search-row--mobile input').fill('Hòa Lạc');
          await page.locator('.nr-search-row--mobile button').click();
          await page.waitForURL(url=>url.searchParams.get('category')==='quy-hoach'&&url.searchParams.get('q')==='Hòa Lạc');
          await visible(page,'.nr-results .nr-story-row');
          assert.equal(await page.locator('.nr-filter-details').getAttribute('open'),null);
          await page.locator('.nr-filter-clear--mobile').click();
          await page.waitForURL(url=>url.searchParams.get('category')==='quy-hoach'&&!url.searchParams.has('q'));
          await visible(page,'.nr-results .nr-story-row');
          await page.goto(origin+'/tin-tuc?category=du-an-dtxd',{waitUntil:'domcontentloaded'});
          await visible(page,'.nr-list-empty');
          assert.equal(await page.locator('.nr-list-empty img').isVisible(),false);
          assert.equal(await page.locator('.nr-list-empty a').getAttribute('href'),'/tin-tuc');
          await checkPage(page,'empty mobile category '+width);
          await page.goto(origin+'/tin-tuc?category=quy-hoach&q=not-found-test',{waitUntil:'domcontentloaded'});
          await visible(page,'.nr-broaden-search');
          assert.equal(await page.locator('.nr-list-sort a[aria-current="page"]').textContent(),'Phù hợp');
          const recovery=await page.locator('.nr-list-empty .empty-state a').evaluate(node=>({color:getComputedStyle(node).color,background:getComputedStyle(node).backgroundColor}));
          assert.notEqual(recovery.color,recovery.background,'empty-state action text visible');
          await page.locator('.nr-broaden-search').click();
          await page.waitForURL(url=>url.searchParams.get('q')==='not-found-test'&&!url.searchParams.has('category'));
          await checkPage(page,'broaden search '+width);
          await page.locator('.newsroom-mobile-search-link').click();
          await page.waitForURL(origin+'/tin-tuc');
          await visible(page,'.nr-search-row--mobile input');
          assert.equal(await page.locator('.nr-filter-details').getAttribute('open'),'');
          await page.locator('.nr-search-row--mobile input').fill('Hòa Lạc');
          await page.locator('.nr-search-row--mobile button').click();
          await page.waitForURL(url=>url.searchParams.get('q')==='Hòa Lạc');
          await visible(page,'.nr-results .nr-story-row');
          await checkPage(page,'mobile search '+width);
        }
        await page.goto(origin+'/tin-tuc/nw13-fixture-0',{waitUntil:'domcontentloaded'});
        await visible(page,'.nr-article-head h1');await visible(page,'.nr-longform-outline');
        assert.equal(await page.locator('.nr-article-head h1').evaluate(node=>getComputedStyle(node).getPropertyValue('-webkit-line-clamp')),'none','full article title not clamped');
        await visible(page,'.nr-editorial-records');
        assert.ok((await page.locator('.nr-editorial-records').textContent()).includes('Thông báo đính chính thử nghiệm'));
        assert.equal(await page.locator('.nr-article-body a[href="/nha-dat/old"]').count(),0);
        const spacing=await page.locator('.nr-article-body .article-body').evaluate(node=>{
          const metrics=selector=>{
            const element=node.querySelector(selector),style=getComputedStyle(element);
            return {ratio:parseFloat(style.lineHeight)/parseFloat(style.fontSize),top:parseFloat(style.marginTop),bottom:parseFloat(style.marginBottom),size:parseFloat(style.fontSize),display:style.display};
          };
          const visibleBlocks=Array.from(node.children).filter(element=>getComputedStyle(element).display!=='none');
          const gap=(a,b)=>b.getBoundingClientRect().top-a.getBoundingClientRect().bottom;
          const figure=node.querySelector('figure');
          return {body:metrics('p'),span:metrics('p span'),heading:metrics('h3'),figure:metrics('figure'),image:metrics('figure img'),caption:metrics('figcaption'),spacer:metrics('.article-paragraph-spacer'),gaps:visibleBlocks.slice(1).map((element,index)=>({before:visibleBlocks[index].tagName,after:element.tagName,px:gap(visibleBlocks[index],element)})),captionGap:gap(figure.querySelector('img'),figure.querySelector('figcaption'))};
        });
        for(const key of ['body','span','heading','caption'])assert.ok(Math.abs(spacing[key].ratio-1.5)<.015,'1.5 line spacing: '+key);
        assert.equal(spacing.body.top,6);assert.equal(spacing.body.bottom,6);
        assert.equal(spacing.heading.top,8);assert.equal(spacing.heading.bottom,8);
        assert.equal(spacing.figure.top,8);assert.equal(spacing.figure.bottom,8);
        for(const pair of spacing.gaps)assert.ok(pair.px>=5&&pair.px<=8.5,'balanced visible block gap: '+JSON.stringify(pair));
        assert.ok(Math.abs(spacing.captionGap-6)<.5,'actual image-caption gap');
        assert.equal(spacing.image.top,0);assert.equal(spacing.image.bottom,0);
        assert.equal(spacing.caption.top,6);assert.equal(spacing.caption.bottom,0);
        assert.equal(spacing.spacer.display,'none','empty Docs paragraph reserves no space');
        await checkArticleMediaAndReactions(page);
        await page.waitForFunction(()=>document.querySelector('link[rel="canonical"]')?.href==='https://dothihoalac.vn/tin-tuc/nw13-fixture-0');
        await checkPage(page,'article '+width);
        if(width===390||width===1440){
          await page.goto(origin+'/ho-so-du-an/nw13-project',{waitUntil:'domcontentloaded'});
          await visible(page,'.nr-project-timeline .nr-story-row');
          await checkPage(page,'project '+width);
          await page.goto(origin+'/tin-tuc/nw13-preview',{waitUntil:'domcontentloaded'});
          await visible(page,'.nr-preview');await robots(page,'noindex');
          assert.equal(await page.locator('script[data-dthl-seo-jsonld="true"]').count(),0,'draft has no dynamic public schema');
          assert.equal(await page.locator('.nr-related,.nr-editorial-records').count(),0);
          await page.goto(origin+'/cong-dong/old',{waitUntil:'domcontentloaded'});
          await visible(page,'.not-found-page h1');await robots(page,'noindex');
          assert.equal(await page.locator('link[rel="canonical"]').count(),0,'archived route has no canonical');
          await checkPage(page,'archived route '+width);
          assert.ok(isArchivedPath('/cong-dong/old'));
        }
        assert.deepEqual(archivedCalls,[],'no archived API calls');
        assert.deepEqual(errors,[],'no unhandled browser exceptions');
      }catch(error){
        await mkdir(out,{recursive:true});await page.screenshot({path:path.join(out,'viewport-'+width+'.png'),fullPage:true}).catch(()=>{});
        throw error;
      }finally{await context.close();}
    });
  }
  await t.test('M02 desktop editorial hierarchy, commune grid and popular column',async()=>{
    for(const width of [1024,1440]){
      const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',serviceWorkers:'block'});
      try{
        await mock(context,[],true,null,true,true,null,true);
        const page=await context.newPage();
        await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
        await visible(page,'.editorial-story--lead');await visible(page,'.editorial-secondary .editorial-story');
        await visible(page,'.nr-home-popular .nr-rail-story');await visible(page,'.editorial-commune');
        const geometry=await page.locator('.editorial-container').evaluate(node=>{
          const get=selector=>node.querySelector(selector);
          const box=selector=>{const r=get(selector).getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,right:r.right};};
          const size=selector=>parseFloat(getComputedStyle(get(selector)).fontSize);
          return {lead:box('.editorial-story--lead'),secondary:box('.editorial-secondary'),latest:box('.editorial-timeline'),feed:box('.editorial-main-feed'),popular:box('.nr-home-popular'),
            leadSize:size('.editorial-story--lead .newsroom-card-title__link'),secondarySize:size('.editorial-secondary .newsroom-card-title__link'),
            communeColumns:getComputedStyle(get('.editorial-commune-feeds')).gridTemplateColumns.split(' ').length};
        });
        assert.ok(geometry.lead.width>geometry.secondary.width*1.6&&geometry.leadSize>geometry.secondarySize,'strong lead hierarchy');
        assert.ok(geometry.lead.right<geometry.secondary.x&&geometry.secondary.right<geometry.latest.x,'three non-overlapping top columns');
        assert.ok(Math.abs(geometry.lead.y-geometry.latest.y)<2,'latest aligned beside lead');
        assert.ok(geometry.feed.right<geometry.popular.x&&Math.abs(geometry.feed.y-geometry.popular.y)<2,'real popular rail beside local news');
        assert.equal(geometry.communeColumns,width>=1180?2:1);
        await checkHeadlineClamp(page,'.editorial-top-grid .newsroom-card-title__link');
        await checkPage(page,'M02 desktop '+width);
      }finally{await context.close();}
    }
  });
  await t.test('M01.23 authenticated account overview and three equal mobile dock slots',async()=>{
    const fixture={_id:'650000000000000000000099',username:'newsroom-reader',displayName:'Bạn đọc thử nghiệm',roles:[],permissions:[],profile:{displayName:'Bạn đọc thử nghiệm',avatarMediaId:null}};
    for(const width of [320,390,1440]){
      const context=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
      try{
        await mock(context,[],false,null,false,false,fixture);
        const page=await context.newPage();
        await page.goto(origin+'/tai-khoan',{waitUntil:'domcontentloaded'});
        await visible(page,'.nr-account-hero h1');
        assert.equal(await page.locator('.nr-account-hero h1').textContent(),fixture.displayName);
        assert.equal(await page.locator('.nr-account-avatar-fallback').textContent(),'BĐ');
        assert.equal(await page.locator('.nr-account-group').count(),2);
        const links=page.locator('.nr-account-menu-item');
        assert.deepEqual(await links.evaluateAll(nodes=>nodes.map(node=>node.getAttribute('href'))),['/tai-khoan/ho-so','/tai-khoan/bao-mat','/tai-khoan/phien-dang-nhap','/tai-khoan/thong-bao','/tai-khoan/da-luu','/gui-tin','/tin-tuc']);
        assert.ok(await links.evaluateAll(nodes=>nodes.every(node=>node.querySelector('svg')&&node.getBoundingClientRect().height>=44)));
        if(width<=760){
          const dock=page.locator('.account-mobile-dock');
          await dock.waitFor({state:'visible'});
          const slots=await dock.locator('a').evaluateAll(nodes=>nodes.map(node=>({width:node.getBoundingClientRect().width,left:node.getBoundingClientRect().left,right:node.getBoundingClientRect().right})));
          assert.equal(slots.length,3);
          assert.ok(slots.every(slot=>Math.abs(slot.width-slots[0].width)<1));
          assert.ok(slots[2].right>=width-12,'no two empty dock slots');
          assert.equal(await dock.locator('a[aria-current="page"]').getAttribute('href'),'/tai-khoan');
        }
        await checkPage(page,'account overview '+width);
        for(const [path,selector] of [['ho-so','.profile-settings-form-card'],['bao-mat','.account-security-page .account-page-card'],['phien-dang-nhap','.account-sessions-page .account-page-card'],['thong-bao','.account-notifications-page .account-page-card'],['da-luu','.nr-account-saved-row']]){
          await page.goto(origin+'/tai-khoan/'+path,{waitUntil:'domcontentloaded'});
          await visible(page,selector);
          assert.equal(await page.locator('.newsroom-account-center.is-subpage').count(),1);
          assert.equal(await page.locator('.account-shell-nav a[aria-current="page"]').getAttribute('href'),'/tai-khoan/'+path);
          assert.equal(await page.locator('.account-shell-nav a[aria-current="page"] svg').count(),2);
          if(width<=760)await visible(page,'.account-mobile-header');
          const card=await page.locator(path==='ho-so'?'.profile-settings-form-card':'.account-page-card').first().evaluate(node=>({radius:getComputedStyle(node).borderTopLeftRadius,shadow:getComputedStyle(node).boxShadow}));
          assert.equal(card.radius,'10px','account '+path+' '+width+' card corners');
          assert.equal(card.shadow,'none','account '+path+' '+width+' card shadow');
          const actions=await page.locator('.account-center-content :is(.account-page-button,.profile-settings-button)').evaluateAll(nodes=>nodes.filter(node=>node.getClientRects().length).map(node=>({label:node.textContent.trim(),height:node.getBoundingClientRect().height})));
          assert.ok(actions.length>0,'account '+path+' has actions');
          assert.ok(actions.every(action=>action.height>=44),'account '+path+' '+width+' action touch targets: '+JSON.stringify(actions));
          if(path==='da-luu')assert.equal(await page.locator('.nr-account-saved-copy a').getAttribute('href'),'/tin-tuc/nw13-fixture-1');
          await checkPage(page,'account '+path+' '+width);
        }
      }finally{await context.close();}
    }
  });
  await t.test('M01.21 drawer groups compact, expand independently and preserve active route',async()=>{
    const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
    try{
      await mock(context,[],true,null,false,true);
      const page=await context.newPage();
      await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
      await page.locator('.dthl-mobile-menu-button').click();
      const drawer=page.getByRole('dialog',{name:'Chuyên mục',exact:true});
      const news=drawer.locator('.newsroom-v4-drawer-group[aria-label="Tin tức"]');
      const areas=drawer.locator('.newsroom-v4-drawer-group[aria-label="Tin theo xã"]');
      const newsMore=drawer.getByRole('button',{name:'Xem thêm chuyên mục',exact:true});
      const areaMore=drawer.getByRole('button',{name:'Xem thêm xã',exact:true});
      await newsMore.waitFor({state:'visible'});
      await areaMore.waitFor({state:'visible'});
      assert.equal(await news.locator('a').count(),6,'home/latest plus four categories');
      assert.equal(await areas.locator('a').count(),4,'four communes initially');
      assert.equal(await newsMore.getAttribute('aria-expanded'),'false');
      await newsMore.click();
      assert.equal(await news.locator('a').count(),9,'all seven real fixture categories plus home/latest');
      assert.equal(await areas.locator('a').count(),4,'other group unchanged');
      await areaMore.click();
      assert.equal(await areas.locator('a').count(),9);
      await drawer.getByRole('button',{name:'Thu gọn chuyên mục',exact:true}).click();
      assert.equal(await news.locator('a').count(),6);
      assert.equal(await areas.locator('a').count(),9);
      await drawer.getByRole('button',{name:'Thu gọn xã',exact:true}).click();
      assert.equal(await areas.locator('a').count(),4);
      await drawer.getByRole('button',{name:'Đóng menu',exact:true}).click();
      await page.goto(origin+'/tin-tuc?category=anh-video',{waitUntil:'domcontentloaded'});
      await page.locator('.dthl-mobile-menu-button').click();
      await news.locator('a[href="/tin-tuc?category=anh-video"][aria-current="page"]').waitFor({state:'visible'});
      assert.equal(await news.locator('a').count(),6,'active hidden category stays in compact group');
      assert.equal(await newsMore.getAttribute('aria-expanded'),'false');
      await checkPage(page,'compact drawer active route');
    }finally{await context.close();}
  });
  await t.test('M01.6 commune carousel: lazy area fetch and rolling five-column buffer',async()=>{
    // Keep first commune outside the 240px preload margin with a short viewport and real lead image.
    const context=await browser.newContext({viewport:{width:390,height:400},isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'});
    const areaCalls=[];
    try{
      await mock(context,[],true,areaCalls,true);
      const page=await context.newPage();
      await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
      const sections=page.locator('.editorial-commune');
      await sections.first().waitFor({state:'attached'});
      assert.deepEqual(await sections.evaluateAll(nodes=>nodes.map(n=>n.dataset.area)),['yen-xuan','hoa-lac','yen-bai','doai-phuong','thach-that','ha-bang','tay-phuong','kieu-phu','phu-cat']);
      const order=await page.locator('.editorial-container').evaluate(container=>{
        const main=container.querySelector('.editorial-main-section');
        const communes=container.querySelector('.editorial-commune-feeds');
        const topics=Array.from(container.querySelectorAll('.editorial-topic'));
        return {immediatelyAfterLead:main.nextElementSibling===communes.closest('.editorial-content-grid')&&communes.parentElement.firstElementChild===communes,topicCount:topics.length,
          topicsBelow:topics.every(topic=>Boolean(communes.compareDocumentPosition(topic)&Node.DOCUMENT_POSITION_FOLLOWING))};
      });
      assert.equal(order.immediatelyAfterLead,true,'commune feeds immediately follow featured/latest news');
      assert.ok(order.topicCount>0,'fixture includes topical news');
      assert.equal(order.topicsBelow,true,'all topical sections follow commune feeds');
      assert.ok(await sections.first().evaluate(node=>node.getBoundingClientRect().top>innerHeight+240),'first commune starts outside the preload margin');
      assert.equal(areaCalls.length,0,'no commune request outside the preload margin');
      const section=page.locator('[data-area="yen-xuan"]');
      await section.locator('h2').scrollIntoViewIfNeeded();
      await section.locator('.editorial-commune__column').nth(4).waitFor({state:'attached'});
      assert.equal(await section.locator('.editorial-commune__column').count(),5);
      assert.equal(await section.locator('.editorial-story').count(),20);
      assert.deepEqual(await section.locator('.editorial-commune__column').evaluateAll(nodes=>nodes.map(node=>node.children.length)),[4,4,4,4,4]);
      await checkCommuneDividers(page,'[data-area="yen-xuan"]');
      assert.equal(await section.getByRole('link',{name:'Xem tất cả',exact:true}).getAttribute('href'),'/khu-vuc/xa-yen-xuan');
      const track=section.locator('.editorial-commune__track');
      assert.ok(await track.evaluate(node=>Math.abs(node.firstElementChild.getBoundingClientRect().width-node.clientWidth)<1&&node.scrollWidth>node.clientWidth*4),'exactly one column visible');
      assert.deepEqual(areaCalls.filter(c=>c.area==='xa-yen-xuan').map(c=>[c.page,c.limit]),[[1,20]]);
      const next=section.getByRole('button',{name:'Cột tiếp theo'});
      await next.click();
      await section.locator('.editorial-commune__column').nth(5).waitFor({state:'attached'});
      await page.waitForFunction(()=>document.querySelector('[data-area="yen-xuan"] .editorial-commune__pager')?.dataset.current==='2');
      await next.click();
      await section.locator('.editorial-commune__column').nth(6).waitFor({state:'attached'});
      await page.waitForFunction(()=>document.querySelector('[data-area="yen-xuan"] .editorial-commune__pager')?.dataset.current==='3');
      const calls=areaCalls.filter(c=>c.area==='xa-yen-xuan');
      assert.deepEqual(calls.map(c=>[c.page,c.limit]),[[1,20],[6,4],[7,4]]);
      assert.ok(calls[0].snapshot&&calls.every(c=>c.snapshot===calls[0].snapshot),'same publication snapshot');
      assert.equal(await section.locator('.editorial-story').count(),28);
      const hrefs=await section.locator('.newsroom-card-title__link').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href')));
      assert.equal(new Set(hrefs).size,28,'no duplicates');
      await section.getByRole('button',{name:'Cột trước'}).click();
      await page.waitForFunction(()=>document.querySelector('[data-area="yen-xuan"] .editorial-commune__pager')?.dataset.current==='2');
      assert.equal(areaCalls.filter(c=>c.area==='xa-yen-xuan').length,3,'going backwards does not refetch');
      await checkPage(page,'commune carousel');
      assert.ok(!areaCalls.some(c=>c.area==='phu-cat'),'far-offscreen areas stay unloaded');
    }finally{await context.close();}
  });
  await t.test('M01.9 desktop commune story divider',async()=>{
    const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce',serviceWorkers:'block'});
    try{
      await mock(context,[],true);
      const page=await context.newPage();
      await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
      await page.locator('[data-area="hoa-lac"] h2').scrollIntoViewIfNeeded();
      await checkCommuneDividers(page,'[data-area="hoa-lac"]');
      await checkPage(page,'desktop commune divider');
    }finally{await context.close();}
  });
  await t.test('WebKit iPhone 13: same headline markup, computed styles and glyph metrics',async()=>{
    const safari=await webkit.launch({headless:true});
    try{
      const context=await safari.newContext({...devices['iPhone 13'],reducedMotion:'reduce',serviceWorkers:'block'});
      try{
        // Dedicated portrait URL in the single mock handler, not an SVG override of a .webp failure.
        await mock(context,[],true,null,true);
        const page=await context.newPage();
        await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
        await visible(page,'.editorial-story--lead .newsroom-card-title__link');
        await visible(page,'.editorial-secondary .newsroom-card-title__link');
        assert.equal(await page.locator('.editorial-story--lead .newsroom-card-title__link').textContent(),rows[0].title);
        const metrics=await page.evaluate(async()=>{
          await document.fonts.ready;
          const links=[document.querySelector('.editorial-story--lead .newsroom-card-title__link'),
            document.querySelector('.editorial-secondary .newsroom-card-title__link')];
          return links.map(link=>{
            const saved=link.textContent;
            try{
              link.textContent='Hòa Lạc 2026';
              const s=getComputedStyle(link),h=link.parentElement;
              const range=document.createRange();range.selectNodeContents(link);
              const glyph=range.getBoundingClientRect();
              return {tag:h.tagName,size:s.fontSize,weight:s.fontWeight,leading:s.lineHeight,family:s.fontFamily,
                spacing:s.letterSpacing,style:s.fontStyle,transform:s.textTransform,adjust:s.getPropertyValue('text-size-adjust')||s.getPropertyValue('-webkit-text-size-adjust'),
                display:s.display,width:link.getBoundingClientRect().width,glyphWidth:glyph.width,glyphHeight:glyph.height};
            }finally{link.textContent=saved;}
          });
        });
        assert.equal(metrics.length,2);
        for(const m of metrics){
          assert.equal(m.tag,'H3');assert.equal(m.size,'16px');assert.equal(m.weight,'500');
          // Linux WebKit may not expose the prefixed CSSOM property. Check the
          // standard alias first; when neither is exposed, glyph geometry below
          // is still mandatory and directly tests the effective rendering.
          if(m.adjust)assert.equal(m.adjust,'100%');
          assert.equal(m.display,'-webkit-box');assert.equal(m.transform,'none');
          assert.ok(Math.abs(parseFloat(m.leading)-16*1.42)<0.1);
          assert.ok(m.glyphWidth>0&&m.glyphHeight>0);
        }
        console.log('M01.4 WebKit headline metrics:',JSON.stringify(metrics));
        const [{width:w1,glyphWidth:gw1,glyphHeight:gh1,...type1},{width:w2,glyphWidth:gw2,glyphHeight:gh2,...type2}]=metrics;
        assert.deepEqual(type1,type2,'identical computed typography');
        assert.ok(w1>w2&&w2>0,'lead full-width copy and compact secondary copy intentionally differ in width');
        assert.ok(Math.abs(gw1-gw2)<0.5&&Math.abs(gh1-gh2)<0.5,'same text has the same actual glyph geometry (subpixel tolerance)');
        assert.equal(await page.locator('.newsroom-home h1').count(),1);
        await checkPage(page,'WebKit home');
        await checkMobileCategoryRail(page,'/');
        await checkMobileOpening(page);
        await page.waitForFunction(()=>{const image=document.querySelector('.editorial-story--lead img.content-image');return image?.complete&&image.naturalWidth>0&&image.naturalHeight>image.naturalWidth;});
        assert.equal(await page.locator('.editorial-story--lead img.content-image').evaluate(node=>getComputedStyle(node).objectFit),'contain','lead notice never cropped');
        await checkHeadlineClamp(page,'.editorial-top-grid .newsroom-card-title__link');
        await page.locator('[data-area="hoa-lac"] h2').scrollIntoViewIfNeeded();
        await checkCommuneDividers(page,'[data-area="hoa-lac"]');
        await page.goto(origin+'/tin-tuc',{waitUntil:'domcontentloaded'});
        await visible(page,'.nr-results .newsroom-card-title__link');
        await checkMobileCategoryRail(page,'/tin-tuc');
        await checkHeadlineClamp(page,'.nr-results .newsroom-card-title__link');
        await page.goto(origin+'/tin-tuc/nw13-fixture-0',{waitUntil:'domcontentloaded'});
        await visible(page,'.nr-article-head h1');
        await checkArticleMediaAndReactions(page);
        await checkPage(page,'WebKit article media and reactions');
      }catch(error){
        await mkdir(out,{recursive:true});
        await context.pages()[0]?.screenshot({path:path.join(out,'webkit-iphone13.png'),fullPage:true}).catch(()=>{});
        throw error;
      }finally{await context.close();}
    }finally{await safari.close();}
  });
});
