import { useCallback,useEffect,useState } from 'react';
import { articleApi } from '../api/content.api';

// Only public article lists. No authenticated detail/preview can enter this cache.
export default function useNewsroomFeed({category='',area='',sort='',limit=24,enabled=true}={}) {
  const key=JSON.stringify([category,area,sort,limit,enabled]);
  const [revision,setRevision]=useState(0);
  const [state,setState]=useState({key:'',items:[],loading:true,error:null});
  const reload=useCallback(()=>setRevision(value=>value+1),[]);
  useEffect(()=>{
    const changed=()=>reload();
    window.addEventListener('dthl:content-changed',changed);
    return()=>window.removeEventListener('dthl:content-changed',changed);
  },[reload]);
  useEffect(()=>{
    if(!enabled)return undefined;
    const controller=new AbortController();let active=true;
    setState({key,items:[],loading:true,error:null});
    const params={limit,...(category?{category}:{}),...(area?{area}:{}),...(sort?{sort}:{})};
    articleApi.list(params,{signal:controller.signal,cache:revision===0}).then(result=>{
      if(active)setState({key,items:Array.isArray(result?.items)?result.items:[],loading:false,error:null});
    },error=>{if(active)setState({key,items:[],loading:false,error});});
    return()=>{active=false;controller.abort();};
  },[key,category,area,sort,limit,enabled,revision]);
  return {...(enabled&&state.key===key?state:{items:[],loading:enabled,error:null}),reload};
}
