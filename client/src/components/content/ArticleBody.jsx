import {
  memo,
  useMemo,
} from 'react';
import DOMPurify from 'dompurify';
import { isArchivedInternalHref } from '../../utils/newsroomScope.mjs';
import { headingOutline } from '../../utils/newsroomPresentation.mjs';

function removeLegacyAutoCaptions(html = '') {
  return String(html).replace(
    /<figcaption\b[^>]*>\s*(?:Hình|Ảnh)\s+minh\s+họa\s+cho[\s\S]*?<\/figcaption>/giu,
    '',
  );
}

function isExplicitCaptionText(text = '') {
  return /^(?:ảnh|hình|chú\s*thích|caption)\s*[:：-]\s*\S/iu.test(
    String(text || '').trim(),
  );
}

function isManualCaptionParagraph(paragraph) {
  if (!paragraph || paragraph.tagName !== 'P') return false;

  const text = String(paragraph.textContent || '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!text || text.length > 500) return false;

  /*
   * Quy ước biên tập Google Docs:
   * - dòng ngay sau ảnh và in nghiêng toàn bộ => chú thích ảnh;
   * - hoặc bắt đầu bằng "Ảnh:", "Hình:", "Chú thích:" / "Caption:".
   *
   * Kiểu chữ nghiêng chỉ là dấu hiệu biên tập. CSS public sẽ render
   * figcaption theo một chuẩn duy nhất, không phụ thuộc style trong Docs.
   */
  if (isExplicitCaptionText(text)) return true;

  const meaningfulNodes = Array.from(paragraph.childNodes).filter((node) => {
    if (node.nodeType === 3) return Boolean(String(node.textContent || '').trim());
    return node.nodeType === 1;
  });

  if (!meaningfulNodes.length) return false;

  return meaningfulNodes.every((node) => {
    if (node.nodeType === 3) return false;
    return ['EM', 'I'].includes(node.tagName);
  });
}

function normalizeArticleMarkup(html = '', withOutline = false) {
  if (typeof DOMParser === 'undefined') return {html,outline:[]};

  const document = new DOMParser().parseFromString(
    `<div data-article-root="true">${html}</div>`,
    'text/html',
  );
  const root = document.querySelector('[data-article-root="true"]');

  if (!root) return {html,outline:[]};

  const base = typeof window === 'undefined' ? '/' : window.location.href;
  root.querySelectorAll('a[href]').forEach(anchor => {
    if (isArchivedInternalHref(anchor.getAttribute('href'), base)) {
      anchor.removeAttribute('href');
      anchor.removeAttribute('target');
      anchor.removeAttribute('rel');
    }
  });

  /*
   * URL importer dùng marker figure không có <img> để ghi nhận rằng
   * thumbnail đã được lấy từ ảnh đầu tiên của Google Docs. Marker này giúp
   * ArticleDetailPage không tự chèn thumbnail lên đầu bài, nhưng tuyệt đối
   * không được tạo khoảng trắng hoặc phần tử nhìn thấy trong thân bài.
   */
  root
    .querySelectorAll('figure.article-cover-only-marker')
    .forEach((marker) => marker.remove());

  root.querySelectorAll('figure').forEach((figure) => {
    figure.classList.add('article-figure');

    const image = figure.querySelector('img');
    if (image) image.classList.add('article-figure__image');

    let caption = figure.querySelector('figcaption');
    const next = figure.nextElementSibling;

    if (!caption && isManualCaptionParagraph(next)) {
      caption = document.createElement('figcaption');
      caption.innerHTML = next.innerHTML;
      figure.appendChild(caption);
      next.remove();
    }

    if (caption) caption.classList.add('article-figure__caption');
  });

  root.querySelectorAll('p').forEach((paragraph) => {
    if (!String(paragraph.textContent || '').trim() && !paragraph.querySelector('img, video, iframe')) {
      paragraph.classList.add('article-paragraph-spacer');
    }
  });

  const headingNodes = withOutline ? Array.from(root.querySelectorAll('h2,h3')) : [];
  const outline=headingOutline(headingNodes.map(node=>({label:node.textContent,level:node.tagName==='H3'?3:2})));
  outline.forEach(entry=>headingNodes[entry.index].id=entry.id);
  return {html:root.innerHTML,outline};
}

function ArticleBody({ html, withOutline = false, readerMode = false }) {
  const sanitizedHtml = useMemo(() => {
    const normalizedHtml = removeLegacyAutoCaptions(
      String(html || '').normalize('NFC'),
    );

    const sanitized = DOMPurify.sanitize(normalizedHtml, {
      ADD_ATTR: [
        'class',
        'style',
        'data-media-id',
        'data-caption-optional',
        'data-job-description',
        'data-job-requirements',
        'data-job-benefits',
      ],
    });

    return normalizeArticleMarkup(sanitized,withOutline);
  }, [html,withOutline]);
  const showMissingImage=event=>{
    const image=event.target;
    if(!readerMode||image?.tagName!=='IMG'||image.dataset.nrFailed)return;
    image.dataset.nrFailed='true';image.hidden=true;
    const fallback=image.ownerDocument.createElement('span');
    fallback.className='nr-inline-image-fallback';fallback.textContent='Ảnh hiện không tải được';
    image.insertAdjacentElement('afterend',fallback);
  };

  return (
    <>
      {withOutline&&sanitizedHtml.outline.length>1?<nav className="nr-longform-outline" aria-label="Mục lục bài viết"><strong>Nội dung chính</strong><ol>{sanitizedHtml.outline.map(entry=><li key={entry.id} className={entry.level===3?'nr-outline-sub':''}><a href={'#'+entry.id}>{entry.label}</a></li>)}</ol></nav>:null}
      <div className="article-body article-body--editor-fidelity" onErrorCapture={readerMode?showMissingImage:undefined} dangerouslySetInnerHTML={{__html:sanitizedHtml.html}}/>
    </>
  );
}

export default memo(ArticleBody);
