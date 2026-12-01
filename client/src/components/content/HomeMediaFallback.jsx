import { Building2, BriefcaseBusiness, GraduationCap, Hammer, House, Map, Newspaper, UsersRound } from 'lucide-react';
import { homeMediaFallback } from '../../utils/homeMediaFallback.mjs';

const icons = {
  planning: Map, infrastructure: Hammer, education: GraduationCap,
  economy: BriefcaseBusiness, property: House, community: UsersRound, news: Newspaper,
};

export default function HomeMediaFallback({ item, kind = 'news', hero = false }) {
  const { theme, label } = homeMediaFallback(item, kind);
  const Icon = icons[theme] || Building2;
  return (
    <span className={`home-media-fallback home-media-fallback--${theme}${hero ? ' is-hero' : ''}`} aria-hidden="true">
      <Icon className="home-media-fallback__icon" size={42} strokeWidth={1.45} />
      {!hero ? <span className="home-media-fallback__caption"><strong>{label}</strong><small>Hình minh họa</small></span> : null}
    </span>
  );
}
