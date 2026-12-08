import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function Modal({ open, onClose, title, children, size = 'md' }) {
  const dialogRef=useRef(null);
  const closeRef=useRef(onClose);
  useEffect(()=>{closeRef.current=onClose;},[onClose]);
  useEffect(() => {
    if (!open) return undefined;
    const dialog=dialogRef.current;
    if(!dialog)return undefined;
    const previous=document.activeElement;
    const hadBodyLock=document.body.classList.contains('modal-open');
    const focusable=()=>Array.from(dialog.querySelectorAll('a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"])')).filter(node=>!node.disabled&&node.tabIndex>=0&&node.getClientRects().length>0&&!node.closest('[inert],[aria-hidden="true"]'));
    (focusable()[0]||dialog).focus();
    const handler = event => {
      if(event.key==='Escape'){event.preventDefault();closeRef.current?.();return;}
      if(event.key!=='Tab')return;
      const nodes=focusable(),first=nodes[0],last=nodes.at(-1);
      if(!first){event.preventDefault();dialog.focus();return;}
      if(event.shiftKey&&(!dialog.contains(document.activeElement)||document.activeElement===first||document.activeElement===dialog)){event.preventDefault();last.focus();}
      else if(!event.shiftKey&&(!dialog.contains(document.activeElement)||document.activeElement===last)){event.preventDefault();first.focus();}
    };
    document.body.classList.add('modal-open');
    window.addEventListener('keydown', handler);
    return () => {
      if(!hadBodyLock)document.body.classList.remove('modal-open');
      window.removeEventListener('keydown', handler);
      if(previous?.isConnected&&typeof previous.focus==='function')previous.focus({preventScroll:true});
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className={`modal modal--${size}`}
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="modal__header">
          <h2>{title}</h2>
          <button type="button" onClick={onClose} aria-label="Đóng">
            <X size={22} />
          </button>
        </header>
        <div className="modal__body">{children}</div>
      </section>
    </div>
  );
}
