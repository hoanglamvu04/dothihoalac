const escapeXml=value=>String(value||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;');
export function sitemapArticle(row) {
  return row?.contentType==='article'&&row?.status==='published'&&row?.visibility==='public'&&typeof row.slug==='string'&&row.slug.trim()===row.slug&&/^[\p{L}\p{N}_-]{1,300}$/u.test(row.slug);
}
export function sitemapEditorialLastmod(row,now=Date.now()) {
  const dates=[row?.editorialUpdatedAt,row?.publishedAt].map(value=>Date.parse(value||'')).filter(value=>Number.isFinite(value)&&value<=now);
  return dates.length?new Date(Math.max(...dates)).toISOString():'';
}
export function renderGoogleNewsSitemap(rows,{origin,enabled=false,now=Date.now()}={}){
  const eligible=enabled?rows.filter(row=>{
    const date=Date.parse(row.publishedAt||'');
    return sitemapArticle(row)&&!row.isSponsored&&typeof row.title==='string'&&row.title.trim()&&Number.isFinite(date)&&date<=now&&date>=now-48*3600000;
  }).sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt)).slice(0,1000):[];
  const urls=eligible.map(row=>'<url><loc>'+escapeXml(origin+'/tin-tuc/'+encodeURIComponent(row.slug))+'</loc><news:news><news:publication><news:name>Đô Thị Hòa Lạc</news:name><news:language>vi</news:language></news:publication><news:publication_date>'+new Date(row.publishedAt).toISOString()+'</news:publication_date><news:title>'+escapeXml(row.title.trim())+'</news:title></news:news></url>');
  return {xml:'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n'+urls.join('\n')+'\n</urlset>\n',count:eligible.length};
}
