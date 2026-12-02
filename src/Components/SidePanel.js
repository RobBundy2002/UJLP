import React, { useEffect, useRef } from 'react';

export default function SidePanel({ title, children, onClose }) {
    const dialog = useRef(null);
    const returnFocus = useRef(document.activeElement);
    useEffect(() => {
        const previous = returnFocus.current;
        const bodyOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        dialog.current.showModal();
        return () => {
            document.body.style.overflow = bodyOverflow;
            previous?.focus({ preventScroll: true });
        };
    }, []);
    return <dialog ref={dialog} className="browse-panel" aria-labelledby="browse-panel-title" onClose={onClose} onClick={event => { if (event.target === dialog.current) onClose(); }}>
        <header><h2 id="browse-panel-title">{title}</h2><button type="button" autoFocus onClick={onClose} aria-label="Close details">Close ×</button></header>
        {children}
    </dialog>;
}
