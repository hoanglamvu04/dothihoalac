import { Link } from 'react-router-dom';
import { ArrowUpRight, Facebook, Mail, MapPin, Phone, Youtube } from 'lucide-react';
import XHubConsentControls from './XHubConsentControls';
import { trackXHubEvent } from '../../utils/xhubAnalytics.mjs';
import logoMark from '../../assets/logo-mark.svg';
import './SiteFooter.css';
import { useTaxonomy } from '../../context/TaxonomyContext';
import { isArchivedInternalHref } from '../../utils/newsroomScope.mjs';

const navigationLinks = [
  { to: '/tin-tuc', label: 'Tin tức' },
  { to: '/ho-so-du-an', label: 'Hồ sơ dự án' },
  { to: '/gui-tin', label: 'Gửi thông tin' },
];
function socialUrl(value,hosts){try{const url=new URL(String(value||'').trim());return url.protocol==='https:'&&!url.username&&!url.password&&hosts.includes(url.hostname.toLowerCase())&&!isArchivedInternalHref(url.href)?url.href:'';}catch{return '';}}
const facebookUrl = socialUrl(import.meta.env.VITE_FACEBOOK_URL,['facebook.com','www.facebook.com','m.facebook.com','fb.com','www.fb.com']);
const youtubeUrl = socialUrl(import.meta.env.VITE_YOUTUBE_URL,['youtube.com','www.youtube.com','m.youtube.com','youtu.be']);
const xspaceUrl = 'https://www.xspace.vn/';

export default function SiteFooter() {
  const {categories}=useTaxonomy();
  const planning=categories.find(item=>item.slug==='quy-hoach'&&item.isActive!==false&&['article','all'].includes(item.contentScope));
  return (
    <footer className="urban-footer">
      <div className="urban-footer-inner">
        <div className="urban-footer-grid">
          <section className="urban-footer-brand">
            <Link to="/" className="urban-footer-logo" aria-label="Đô Thị Hòa Lạc - Trang chủ">
              <img src={logoMark} alt="" width="48" height="48" />
              <span><strong>Đô Thị Hòa Lạc</strong><small>Thông tin · Kết nối · Phát triển</small></span>
            </Link>
            <p>Nền tảng tin tức địa phương về quy hoạch, hạ tầng, đời sống và phát triển Hòa Lạc.</p>
            <p>Vận hành bởi <a href={xspaceUrl} target="_blank" rel="noopener noreferrer">Công ty Cổ phần XSpace Việt Nam</a>.</p>
            <div className="urban-footer-social" aria-label="Kênh cộng đồng">
              {facebookUrl ? <a href={facebookUrl} target="_blank" rel="noopener noreferrer" aria-label="Facebook Đô Thị Hòa Lạc"><Facebook size={19} /></a> : null}
              {youtubeUrl ? <a href={youtubeUrl} target="_blank" rel="noopener noreferrer" aria-label="YouTube Đô Thị Hòa Lạc"><Youtube size={19} /></a> : null}
            </div>
          </section>
          <nav aria-label="Khám phá Đô Thị Hòa Lạc">
            <h2>Khám phá</h2>
            {navigationLinks.map(({ to, label }) => <Link key={to} to={to}>{label}</Link>)}
            {planning?<Link to="/tin-tuc?category=quy-hoach">{planning.name}</Link>:null}
          </nav>
          <nav aria-label="Thông tin trang tin">
            <h2>Thông tin</h2>
            <Link to="/gioi-thieu">Giới thiệu</Link>
            <Link to="/lien-he">Liên hệ</Link>
            <Link to="/gui-tin">Gửi tin cho ban biên tập</Link>
          </nav>
          <section className="urban-footer-contact">
            <h2>Liên hệ</h2>
            <p><MapPin size={17} aria-hidden="true" /> Hòa Lạc, Hà Nội</p>
            <a href="tel:0966709790" onClick={() => trackXHubEvent('contact_click')}><Phone size={17} aria-hidden="true" /> 0966 709 790</a>
            <a href="mailto:admin@xspace.vn"><Mail size={17} aria-hidden="true" /> admin@xspace.vn</a>
            <Link to="/lien-he">Thông tin liên hệ <ArrowUpRight size={14} aria-hidden="true" /></Link>
          </section>
        </div>
        <div className="urban-footer-bottom">
          <nav aria-label="Thông tin và chính sách">
            <Link to="/gioi-thieu">Giới thiệu</Link>
            <Link to="/dieu-khoan">Điều khoản</Link>
            <Link to="/chinh-sach-quyen-rieng">Quyền riêng tư</Link>
            <Link to="/quy-dinh-dang-bai">Quy định đăng bài</Link>
          </nav>
          <XHubConsentControls />
        </div>
      </div>
    </footer>
  );
}
