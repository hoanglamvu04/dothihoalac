import { Link,useOutletContext } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Seo from '../../components/common/Seo';
export default function NewsroomAccountOverview() {
  const {accountProfile} = useOutletContext();
  const {user} = useAuth();
  const name = accountProfile?.displayName || user?.displayName || user?.username || 'Bạn';
  return <section className="newsroom-account-overview"><Seo title="Tài khoản" noindex />
    <h1>Xin chào, {name}</h1>
    <nav aria-label="Quản lý tài khoản">
      {[
        ['/tai-khoan/ho-so','Thông tin cá nhân'], ['/tai-khoan/bao-mat','Bảo mật'],
        ['/tai-khoan/phien-dang-nhap','Phiên đăng nhập'], ['/tai-khoan/thong-bao','Thông báo'],
        ['/tai-khoan/da-luu','Tin đã lưu'], ['/gui-tin','Gửi tin cho ban biên tập'], ['/tin-tuc','Đọc tin mới nhất'],
      ].map(([to,label]) => <p key={to}><Link to={to}>{label}</Link></p>)}
    </nav>
  </section>;
}
