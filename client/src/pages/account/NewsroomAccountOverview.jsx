import { Link,useOutletContext } from 'react-router-dom';
import { Bell,Bookmark,ChevronRight,MonitorSmartphone,Newspaper,Send,ShieldCheck,UserRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Seo from '../../components/common/Seo';
import ContentImage from '../../components/content/ContentImage';

const GROUPS=[
  {key:'profile',title:'Quản lý tài khoản',items:[
    {to:'/tai-khoan/ho-so',label:'Thông tin cá nhân',description:'Ảnh đại diện, tên hiển thị và hồ sơ',Icon:UserRound},
    {to:'/tai-khoan/bao-mat',label:'Bảo mật',description:'Mật khẩu và bảo vệ tài khoản',Icon:ShieldCheck},
    {to:'/tai-khoan/phien-dang-nhap',label:'Phiên đăng nhập',description:'Quản lý thiết bị đang đăng nhập',Icon:MonitorSmartphone},
    {to:'/tai-khoan/thong-bao',label:'Thông báo',description:'Theo dõi thông báo của bạn',Icon:Bell},
  ]},
  {key:'news',title:'Tin tức & tiện ích',items:[
    {to:'/tai-khoan/da-luu',label:'Tin đã lưu',description:'Đọc lại những bài viết yêu thích',Icon:Bookmark},
    {to:'/gui-tin',label:'Gửi tin cho ban biên tập',description:'Chia sẻ thông tin từ địa phương',Icon:Send},
    {to:'/tin-tuc',label:'Đọc tin mới nhất',description:'Cập nhật tin tức Hòa Lạc',Icon:Newspaper},
  ]},
];

export default function NewsroomAccountOverview() {
  const {accountProfile} = useOutletContext();
  const {user} = useAuth();
  const name=accountProfile?.displayName||user?.displayName||user?.username||'Bạn';
  const avatar=accountProfile?.avatarMediaId||user?.profile?.avatarMediaId;
  const initials=String(name).trim().split(/\s+/).filter(Boolean).slice(0,2).map(word=>Array.from(word)[0]).join('').toLocaleUpperCase('vi-VN')||'HL';
  const fallback=<span className="nr-account-avatar-fallback" aria-hidden="true">{initials}</span>;
  return <section className="newsroom-account-overview">
    <Seo title="Tài khoản" noindex/>
    <header className="nr-account-hero">
      <div className="nr-account-avatar"><ContentImage media={avatar} alt="" loading="eager" fallback={fallback}/></div>
      <div className="nr-account-identity">
        <p className="nr-account-greeting">Xin chào,</p>
        <h1>{name}</h1>
        <p className="nr-account-subtitle">Tài khoản Đô Thị Hòa Lạc</p>
        <Link className="nr-account-edit" to="/tai-khoan/ho-so">Chỉnh sửa hồ sơ <ChevronRight size={15} aria-hidden="true"/></Link>
      </div>
    </header>
    <nav className="nr-account-groups" aria-label="Quản lý tài khoản">
      {GROUPS.map(group=><section className="nr-account-group" key={group.key} aria-labelledby={'nr-account-group-'+group.key}>
        <h2 id={'nr-account-group-'+group.key}>{group.title}</h2>
        <div className="nr-account-menu">
          {group.items.map(({to,label,description,Icon})=><Link className="nr-account-menu-item" key={to} to={to}>
            <span className="nr-account-menu-icon"><Icon size={20} strokeWidth={1.7} aria-hidden="true"/></span>
            <span className="nr-account-menu-copy"><strong>{label}</strong><small>{description}</small></span>
            <ChevronRight className="nr-account-chevron" size={17} aria-hidden="true"/>
          </Link>)}
        </div>
      </section>)}
    </nav>
  </section>;
}
