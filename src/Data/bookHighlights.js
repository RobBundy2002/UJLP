// Offsets count rendered characters, including the digits of inline citations.
export function readingText(tokens) {
    return tokens.map(token => token.text ?? String(token.note ?? '')).join('');
}

export function selectedPassages(spread) {
    const selection = window.getSelection();
    if (!selection?.rangeCount || selection.isCollapsed) return [];
    const range = selection.getRangeAt(0);
    if (!spread.contains(range.commonAncestorContainer)) return [];

    const segments = [];
    for (const paragraph of spread.querySelectorAll('[data-page-index] [data-paragraph] > p')) {
        if (!range.intersectsNode(paragraph)) continue;
        const prefix = document.createRange();
        prefix.selectNodeContents(paragraph);
        const length = paragraph.textContent.length;
        let start = 0;
        let end = length;
        if (paragraph.contains(range.startContainer)) {
            prefix.setEnd(range.startContainer, range.startOffset);
            start = prefix.toString().length;
        }
        if (paragraph.contains(range.endContainer)) {
            prefix.setEnd(range.endContainer, range.endOffset);
            end = prefix.toString().length;
        }
        if (end <= start) continue;
        const { paragraph: id, offset } = paragraph.parentElement.dataset;
        segments.push({ id, start: Number(offset) + start, end: Number(offset) + end });
    }
    return segments;
}

export function mergeHighlights(ranges) {
    const merged = [];
    for (const range of [...ranges].sort((a, b) => a.start - b.start)) {
        const last = merged.at(-1);
        if (last && range.start <= last.end) last.end = Math.max(last.end, range.end);
        else merged.push({ ...range });
    }
    return merged;
}

export function highlightedPieces(text, offset, ranges = []) {
    const pieces = [];
    let cursor = 0;
    for (const range of ranges) {
        const start = Math.max(cursor, range.start - offset);
        const end = Math.min(text.length, range.end - offset);
        if (start >= end) continue;
        if (cursor < start) pieces.push({ text: text.slice(cursor, start) });
        pieces.push({ text: text.slice(start, end), highlighted: true });
        cursor = end;
    }
    if (cursor < text.length) pieces.push({ text: text.slice(cursor) });
    return pieces;
}
