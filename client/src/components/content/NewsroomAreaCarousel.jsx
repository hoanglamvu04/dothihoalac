import {useEffect,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowRight,ChevronLeft,ChevronRight} from 'lucide-react';
import {articleApi} from '../../api/content.api';
import {AREA_INITIAL_COLUMNS,AREA_STORIES_PER_COLUMN,newsroomAreaRequest,newsroomAreaNeedsPage,newsroomAreaColumns,uniqueNewsroomStories} from '../../utils/newsroomEditorial.mjs';

const initial=()=>({items:[],nextPage:0,total:0,snapshot:'',error:false});

export default function NewsroomAreaCarousel({area,renderStory}) {
  const sectionRef=useRef(null);
  const trackRef=useRef(null);
  const [enabled,setEnabled]=useState(false);
  const [state,setState]=useState(initial);
  const [active,setActive]=useState(0);
  const [target,setTarget]=useState(AREA_INITIAL_COLUMNS);
  const slug=area.slug;
  useEffect(()=>{
    if(!slug||enabled)return undefined;
    if(typeof IntersectionObserver==='undefined'){setEnabled(true);return undefined;}
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)){setEnabled(true);observer.disconnect();}
    },{rootMargin:'240px 0px'});
    if(sectionRef.current)observer.observe(sectionRef.current);
    return()=>observer.disconnect();
  },[slug,enabled]);
  const wanted=Boolean(enabled&&slug&&!state.error&&newsroomAreaNeedsPage(state.nextPage,state.total,target));
  useEffect(()=>{
    if(!wanted)return undefined;
    const controller=new AbortController();
    let alive=true;
    const page=state.nextPage;
    const snapshot=state.snapshot||new Date().toISOString();
    articleApi.list(newsroomAreaRequest(slug,page,snapshot),{signal:controller.signal,cache:false}).then(response=>{
      if(!alive)return;
      const total=Number(response?.meta?.total);
      if(!Array.isArray(response?.items)||!Number.isFinite(total)||total<0){setState(previous=>({...previous,error:true}));return;}
      setState(previous=>({items:uniqueNewsroomStories([...previous.items,...response.items]),nextPage:page?page+1:AREA_INITIAL_COLUMNS+1,total,snapshot,error:false}));
    },()=>{if(alive)setState(previous=>({...previous,error:true}));});
    return()=>{alive=false;controller.abort();};
  },[wanted,slug,state.nextPage,state.snapshot]);
  const columns=newsroomAreaColumns(state.items);
  const totalColumns=Math.max(columns.length,Math.ceil(state.total/AREA_STORIES_PER_COLUMN));
  const current=Math.min(active,Math.max(0,columns.length-1));
  function syncScroll(){
    const track=trackRef.current;
    if(!track||!track.children.length)return;
    const gap=parseFloat(getComputedStyle(track).columnGap)||0;
    const index=Math.max(0,Math.min(track.children.length-1,Math.round(track.scrollLeft/(track.clientWidth+gap))));
    setActive(index);
    setTarget(previous=>Math.max(previous,index+AREA_INITIAL_COLUMNS));
  }
  function go(delta){
    const track=trackRef.current;
    if(!track)return;
    const next=Math.max(0,Math.min(columns.length-1,current+delta));
    const child=track.children[next];
    if(child)track.scrollTo({left:child.offsetLeft,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  }
  return <section ref={sectionRef} className="editorial-commune" data-area={area.key} aria-label={'Tin tức '+area.name}>
    <header className="editorial-commune__head">
      <h2>Tin tức {area.name}</h2>
      {slug?<Link to={'/khu-vuc/'+encodeURIComponent(slug)}>Xem tất cả <ArrowRight size={15} aria-hidden="true"/></Link>:null}
    </header>
    {!slug?<p className="editorial-commune__status">Chưa cấu hình địa bàn.</p>:!enabled||(!columns.length&&wanted)?<p className="editorial-commune__status" role="status">Đang tải tin…</p>:null}
    {slug&&enabled&&!columns.length&&!wanted&&!state.error?<p className="editorial-commune__status">Chưa có tin được xuất bản.</p>:null}
    {columns.length>0?<>
      <div className="editorial-commune__track" ref={trackRef} tabIndex={0} aria-label={'Vuốt ngang để xem tin '+area.name} onScroll={syncScroll} onKeyDown={event=>{
        if(event.target!==event.currentTarget)return;
        if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();go(event.key==='ArrowRight'?1:-1);}
      }}>
        {columns.map((items,index)=><div className="editorial-commune__column" role="group" aria-label={'Cột '+(index+1)} key={index}>
          {items.map(item=><div className="editorial-commune__item" key={item._id||item.id||item.slug}>{renderStory(item)}</div>)}
        </div>)}
      </div>
      <nav className="editorial-commune__pager" aria-label={'Chuyển cột tin '+area.name} data-current={current+1}>
        <button type="button" aria-label="Cột trước" disabled={current===0} onClick={()=>go(-1)}><ChevronLeft size={18} aria-hidden="true"/></button>
        <span aria-live="polite">{current+1} / {totalColumns}</span>
        <button type="button" aria-label="Cột tiếp theo" disabled={current>=columns.length-1} onClick={()=>go(1)}><ChevronRight size={18} aria-hidden="true"/></button>
      </nav>
      {wanted?<p className="editorial-commune__status" role="status">Đang tải thêm tin…</p>:null}
    </>:null}
    {state.error?<div className="editorial-commune__status" role="alert">Chưa thể tải tin. <button type="button" onClick={()=>setState(previous=>({...previous,error:false}))}>Thử lại</button></div>:null}
  </section>;
}
