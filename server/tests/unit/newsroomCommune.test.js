import test from 'node:test';
import assert from 'node:assert/strict';
import {planNewsroomCommunes} from '../../src/modules/taxonomy/newsroomCommune.service.js';

const area=(id,name,slug,extra={})=>({_id:id,name,slug,areaType:'commune',isActive:true,...extra});
test('nine fixed communes, preserve existing slug and distinguish legacy zone/district',()=>{
  const result=planNewsroomCommunes([
    area('1','Xã Yên Xuân','yen-xuan-2025'),
    area('2','Hòa Lạc','hoa-lac',{areaType:'functional_zone'}),
    area('3','Thạch Thất','thach-that',{areaType:'district'}),
    area('4','Hạ Bằng','ha-bang'),
  ]);
  assert.deepEqual(result.items.map(x=>x.key),['yen-xuan','hoa-lac','yen-bai','doai-phuong','thach-that','ha-bang','tay-phuong','kieu-phu','phu-cat']);
  assert.equal(result.ready,2);assert.equal(result.missing,7);assert.equal(result.blocked,0);
  assert.equal(result.items[0].area.id,'1');assert.equal(result.items[0].area.slug,'yen-xuan-2025');
  assert.equal(result.items[1].proposedSlug,'xa-hoa-lac');assert.equal(result.items[4].proposedSlug,'xa-thach-that');
  assert.equal(result.items[1].legacy[0].id,'2');
});
test('inactive, hidden hierarchy, duplicates, occupied slugs and cycles are blocked, not overwritten',()=>{
  const rows=[
    area('1','Yên Xuân','yen-xuan',{isActive:false}),
    area('2','Hòa Lạc','hoa-lac',{parentId:'missing'}),
    area('3','Yên Bài','yen-bai'),area('4','Xã Yên Bài','xa-yen-bai'),
    area('5','Đoài Phương','doai-phuong',{areaType:'district'}),
    area('6','Đoài Phương','xa-doai-phuong',{areaType:'urban_area'}),
    area('7','Thạch Thất','thach-that',{parentId:'8'}),area('8','Huyện cũ','huyen-cu',{parentId:'7',areaType:'district'}),
  ];
  const result=planNewsroomCommunes(rows);
  assert.deepEqual(result.items.slice(0,5).map(x=>x.status),['inactive','hidden','ambiguous','conflict','hidden']);
  assert.equal(result.blocked,5);assert.equal(result.missing,4);
  assert.ok(result.items.slice(0,5).every(x=>x.proposedSlug===null));
});

test('one malformed area cannot silently satisfy two distinct communes',()=>{
  const result=planNewsroomCommunes([area('1','Yên Xuân','hoa-lac')]);
  assert.equal(result.items[0].status,'conflict');
  assert.equal(result.items[1].status,'conflict');
  assert.equal(result.ready,0);
  assert.equal(result.missing,7);
});
