import { Link } from 'react-router-dom';
import { ArrowUpRight, Facebook, Mail, MapPin, Phone, Youtube } from 'lucide-react';
import XHubConsentControls from './XHubConsentControls';
import { trackXHubEvent } from '../../utils/xhubAnalytics.mjs';
import { PORTAL_LINKS } from '../../utils/portalNavigation.mjs';
import logoMark from '../../assets/logo-mark.svg';
import './SiteFooter.css';

const navigationLinks = [
  { to: '/tin-tuc', label: 'Tin tức' },
  { to: '/tin-tuc?category=quy-hoach', label: 'Quy hoạch & hạ tầng' },
  { to: '/bat-dong-san', label: 'Bất động sản' },
  { to: '/viec-lam', label: 'Việc làm' },
  { to: '/cong-dong', label: 'Cộng đồng' },
  { to: '/gui-tin', label: 'Gửi thông tin' },
];
const facebookUrl = String(import.meta.env.VITE_FACEBOOK_URL || '').trim();
const youtubeUrl = String(import.meta.env.VITE_YOUTUBE_URL || '').trim();
const xspaceUrl = 'https://www.xspace.vn/';

export default function SiteFooter() {
  return (
    <footer className="urban-footer">
      <div className="urban-footer-inner">
        <div className="urban-footer-grid">
          <section className="urban-footer-brand">
            <Link to="/" className="urban-footer-logo" aria-label="Đô Thị Hòa Lạc - Trang chủ">
              <img src={logoMark} alt="" width="48" height="48" />
              <span><strong>Đô Thị Hòa Lạc</strong><small>Thông tin · Kết nối · Phát triển</small></span>
            </Link>
            <p>Nền tảng tổng hợp thông tin, cộng đồng và dữ liệu địa phương dành cho người sống, làm việc và đầu tư tại Hòa Lạc.</p>
            <p>Vận hành bởi <a href={xspaceUrl} target="_blank" rel="noopener noreferrer">Công ty Cổ phần XSpace Việt Nam</a>.</p>
            <div className="urban-footer-social" aria-label="Kênh cộng đồng">
              {facebookUrl ? <a href={facebookUrl} target="_blank" rel="noopener noreferrer" aria-label="Facebook Đô Thị Hòa Lạc"><Facebook size={19} /></a> : null}
              {youtubeUrl ? <a href={youtubeUrl} target="_blank" rel="noopener noreferrer" aria-label="YouTube Đô Thị Hòa Lạc"><Youtube size={19} /></a> : null}
            </div>
          </section>
          <nav aria-label="Khám phá Đô Thị Hòa Lạc">
            <h2>Khám phá</h2>
            {navigationLinks.map(({ to, label }) => <Link key={to} to={to}>{label}</Link>)}
          </nav>
          <nav aria-label="Hệ sinh thái và dịch vụ">
            <h2>Hệ sinh thái</h2>
            <a href={PORTAL_LINKS.maps} target="_blank" rel="noopener noreferrer">HOLA Maps <ArrowUpRight size={14} aria-hidden="true" /></a>
            <a href={PORTAL_LINKS.architecture} target="_blank" rel="noopener noreferrer">Kiến trúc Hòa Lạc <ArrowUpRight size={14} aria-hidden="true" /></a>
            <Link to="/tim-homestay">Tìm homestay</Link>
            <Link to="/dat-villa">Đặt villa</Link>
            <Link to="/uoc-tinh-chi-phi-xay-dung">Ước tính chi phí xây dựng</Link>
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
