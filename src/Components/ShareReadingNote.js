import React, { useState } from 'react';

export default function ShareReadingNote({ note, title, url }) {
    const [status, setStatus] = useState('');
    async function copy() {
        try {
            await navigator.clipboard.writeText(`${title}\n${new URL(url, window.location.origin)}\n\n${note}`);
            setStatus('Copied. Paste it into a message to share.');
        } catch {
            setStatus('Clipboard unavailable. You can copy the note text directly.');
        }
    }

    return <div className="reading-note-share">
        <button type="button" disabled={!note.trim()} onClick={copy}>Copy note to share</button>
        {status && <p role="status">{status}</p>}
    </div>;
}
