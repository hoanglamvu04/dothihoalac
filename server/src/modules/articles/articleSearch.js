import { foldVietnamese, vietnameseSearchRegex } from '../../utils/vietnameseSearch.js';

// Bounded, deterministic Vietnamese intent parser. Never interpolate raw input into regex.
const DAY=86400000, OFFSET=7*3600000;
const FIELDS=['title','summary','bodyText'];
const ALIASES=[
  ['dai hoc quoc gia','dhqg'],['bat dong san','nha dat','bds'],
  ['khu cong nghiep','kcn'],['khu do thi','kdt'],
  ['uy ban nhan dan','ubnd'],['hoi dong nhan dan','hdnd'],
  ['quoc lo 21','ql 21','ql21'],['quy hoach','qhoach'],
];
const DATE_INTENTS=[
  ['7 ngay qua','last7'],['bay ngay qua','last7'],['tuan nay','week'],
  ['hom nay','today'],['hom qua','yesterday'],
];
const GENERIC=new Set(['','tin','tin tuc','tin moi','tin moi nhat','moi nhat','co tin gi','tin gi moi','tin tuc moi','tin moi nao']);
const SEP='[\\s,./:;()_–—-]+';
// Use actual Unicode ranges: Mongo PCRE and JS share the same pattern bytes.
const LETTER='a-z0-9À-ɏḀ-ỿ';
function bounded(pattern){return new RegExp('(?:^|[^'+LETTER+'])(?:'+pattern+')(?!['+LETTER+'])','i');}
function patternFor(term){return vietnameseSearchRegex(term).source.replaceAll('\\s+',SEP);}
function stripPhrase(value,phrase){
  if(value===phrase)return '';
  if(value.startsWith(phrase+' '))return value.slice(phrase.length+1);
  if(value.endsWith(' '+phrase))return value.slice(0,-phrase.length-1);
  return null;
}
function vnMidnight(now){
  const local=new Date(now.getTime()+OFFSET);
  return Date.UTC(local.getUTCFullYear(),local.getUTCMonth(),local.getUTCDate())-OFFSET;
}
function relativeRange(intent,now){
  const midnight=vnMidnight(now);
  if(intent==='yesterday')return {from:new Date(midnight-DAY),to:new Date(midnight-1)};
  if(intent==='today')return {from:new Date(midnight),to:now};
  if(intent==='last7')return {from:new Date(midnight-6*DAY),to:now};
  if(intent==='week'){
    const day=new Date(midnight+OFFSET).getUTCDay();
    return {from:new Date(midnight-((day+6)%7)*DAY),to:now};
  }
  return null;
}
function groupsFor(value){
  const tokens=value.split(' ').filter(Boolean);
  if(tokens.length>16||tokens.some(token=>token.length>100))return null;
  const groups=[];
  for(let i=0;i<tokens.length;){
    const rest=tokens.slice(i).join(' ');
    const hit=ALIASES.flatMap(variants=>variants.map(alias=>({alias,variants})))
      .sort((a,b)=>b.alias.length-a.alias.length)
      .find(({alias})=>rest===alias||rest.startsWith(alias+' '));
    if(hit){
      groups.push({key:hit.variants[0],pattern:'(?:'+hit.variants.map(patternFor).join('|')+')'});
      i+=hit.alias.split(' ').length;
    }else{
      groups.push({key:tokens[i],pattern:patternFor(tokens[i])});
      i++;
    }
  }
  return groups;
}
export function planArticleSearch(input,now=new Date()){
  const raw=typeof input==='string'?input.trim():'';
  if(!raw)return {invalid:false,terms:[],phrase:null,range:null,latest:false};
  let query=foldVietnamese(raw);
  if(!query||raw.length>200)return {invalid:true,terms:[],phrase:null,range:null,latest:false};
  let range=null;
  for(const [phrase,intent] of DATE_INTENTS){
    const stripped=stripPhrase(query,phrase);
    if(stripped!==null){query=stripped;range=relativeRange(intent,now);break;}
  }
  const latestText=stripPhrase(query,'moi nhat');
  const latest=latestText!==null||GENERIC.has(query);
  if(latestText!==null)query=latestText;
  if(GENERIC.has(query))query='';
  else query=query.replace(/^(?:tim kiem|tim tin ve|tin moi ve|tin tuc ve|tin ve|tin tuc) /,'');
  if(!query)return {invalid:false,terms:[],phrase:null,range:range||(latest?{from:null,to:now}:null),latest:true};
  const groups=groupsFor(query);
  if(!groups||!groups.length||groups.length>12)return {invalid:true,terms:[],phrase:null,range:null,latest:false};
  const unique=[...new Map(groups.map(group=>[group.key,group])).values()];
  return {invalid:false,terms:unique.map(group=>bounded(group.pattern)),phrase:bounded(groups.map(group=>group.pattern).join(SEP)),range,latest};
}
export function articleKeywordClauses(plan){
  return plan.terms.map(expression=>({$or:FIELDS.map(field=>({[field]:expression}))}));
}
export function articleRelevanceExpression(plan){
  // Phrase first; then every distinct term in headline, summary and body.
  // Input is bounded; score inside Mongo before pagination, not on a sample.
  const score=(regex,field,weight)=>({$cond:[{$regexMatch:{input:{$ifNull:['$'+field,'']},regex:regex.source,options:'i'}},weight,0]});
  const phrase=plan.phrase?FIELDS.map((field,i)=>score(plan.phrase,field,[100,40,10][i])):[];
  const terms=plan.terms.flatMap(regex=>FIELDS.map((field,i)=>score(regex,field,[8,3,1][i])));
  return {$add:[...phrase,...terms]};
}
