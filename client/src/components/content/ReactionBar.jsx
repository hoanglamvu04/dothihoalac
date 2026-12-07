import { useState } from 'react';
import {
  Bookmark,
  Flag,
  Navigation,
  Share2,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { bookmarkApi, reactionApi } from '../../api/interaction.api';
import ReportModal from './ReportModal';

const SIMPLE_REACTIONS = [
  { value: 'like', label: 'Thích', Icon: ThumbsUp },
  { value: 'disagree', label: 'Không thích', Icon: ThumbsDown },
];

function propertyDirectionsUrl(content) {
  if (content?.contentType !== 'property') return '';

  const property = content?.property || {};
  const coordinates = property?.location?.coordinates;
  const hasCoordinates =
    Array.isArray(coordinates) &&
    coordinates.length >= 2 &&
    Number.isFinite(Number(coordinates[0])) &&
    Number.isFinite(Number(coordinates[1]));

  const destination = hasCoordinates
    ? `${Number(coordinates[1])},${Number(coordinates[0])}`
    : String(property.addressText || content?.primaryAreaId?.name || 'Hòa Lạc, Hà Nội').trim();

  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}

export default function ReactionBar({ content, showReactions = true }) {
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const [reaction, setReaction] = useState(null);
  const [bookmarked, setBookmarked] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const directionsUrl = propertyDirectionsUrl(content);
  const isPreview = Boolean(content?.viewerAccess?.preview);

  const requireLogin = () => {
    if (!isAuthenticated) {
      toast.info('Bạn cần đăng nhập để sử dụng tính năng này.');
      return false;
    }
    return true;
  };

  const react = async (type) => {
    if (!requireLogin()) return;
    try {
      if (reaction === type) {
        await reactionApi.remove('content', content._id);
        setReaction(null);
      } else {
        await reactionApi.put('content', content._id, type);
        setReaction(type);
      }
    } catch {
      toast.error('Không thể cập nhật cảm xúc.');
    }
  };

  const bookmark = async () => {
    if (!requireLogin()) return;
    try {
      if (bookmarked) await bookmarkApi.remove(content._id);
      else await bookmarkApi.put(content._id);
      setBookmarked((value) => !value);
      toast.success(bookmarked ? 'Đã bỏ lưu nội dung.' : 'Đã lưu nội dung.');
    } catch {
      toast.error('Không thể cập nhật nội dung đã lưu.');
    }
  };

  const share = async () => {
    const url = !isPreview && content.contentType === 'article' && content.slug
      ? new URL('/tin-tuc/' + encodeURIComponent(content.slug), window.location.origin).href
      : window.location.href;
    const shareData = { title: content.title, url };
    try {
      if (navigator.share) await navigator.share(shareData);
      else {
        await navigator.clipboard.writeText(url);
        toast.success('Đã sao chép liên kết.');
      }
    } catch {
      // Người dùng có thể chủ động đóng hộp chia sẻ.
    }
  };

  if (isPreview) {
    return (
      <div className="reaction-bar reaction-bar--preview">
        <div className="reaction-picker">
          <span className="reaction-picker__summary">
            <ShieldCheck size={17} />
            Bản xem trước · chỉ tác giả và quản trị viên truy cập được
          </span>
        </div>
        <div className="reaction-actions">
          {directionsUrl ? (
            <button
              type="button"
              onClick={() => window.open(directionsUrl, '_blank', 'noopener,noreferrer')}
            >
              <Navigation size={18} /> Xem đường đi
            </button>
          ) : null}
          <button type="button" onClick={share}>
            <Share2 size={18} /> Sao chép/chia sẻ liên kết xem trước
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className={`reaction-bar${showReactions ? '' : ' reaction-bar--actions-only'}`}>
        {showReactions ? (
          <div className="reaction-picker">
            <div className="reaction-picker__choices" aria-label="Cảm xúc về bài viết">
              {SIMPLE_REACTIONS.map(({ value, label, Icon }) => (
                <button
                  key={value}
                  type="button"
                  className={reaction === value ? 'is-active' : ''}
                  onClick={() => react(value)}
                  title={label}
                  aria-pressed={reaction === value}
                >
                  <Icon size={16} strokeWidth={1.9} aria-hidden="true" />
                  <small>{label}</small>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="reaction-actions">
          <button type="button" className={bookmarked ? 'is-active' : ''} onClick={bookmark}>
            <Bookmark size={18} /> {bookmarked ? 'Đã lưu' : 'Lưu'}
          </button>
          <button type="button" onClick={share}>
            <Share2 size={18} /> Chia sẻ
          </button>
          <button type="button" onClick={() => (requireLogin() ? setReportOpen(true) : null)}>
            <Flag size={18} /> Báo cáo
          </button>
        </div>
      </div>

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType={
          content.contentType === 'property'
            ? 'property'
            : content.contentType === 'job'
              ? 'job'
              : 'content'
        }
        targetId={content._id}
      />
    </>
  );
}
