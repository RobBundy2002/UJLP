import React, { useLayoutEffect, useRef, useState } from 'react';

export function pageElements(node) {
    return React.Children.toArray(node).flatMap(child => child.type === React.Fragment ? pageElements(child.props.children) : [child]);
}

export function mergeParagraphs(elements) {
    const merged = [];
    elements.forEach(element => {
        const previous = merged.at(-1);
        const id = element.props?.['data-paragraph'];
        if (element.props?.['data-note'] && previous?.props?.['data-note'] === element.props['data-note']) {
            merged[merged.length - 1] = React.cloneElement(previous, {}, React.cloneElement(previous.props.children, {}, previous.props.children.props.children + element.props.children.props.children));
        } else if (id && previous?.props?.['data-paragraph'] === id) {
            const [heading, paragraph] = previous.props.children;
            const next = element.props.children[1];
            merged[merged.length - 1] = React.cloneElement(previous, {}, heading,
                React.cloneElement(paragraph, {}, [...paragraph.props.children, ...next.props.children]));
        } else merged.push(element);
    });
    return merged;
}

// Measure the actual rendered type, buttons and images instead of guessing a word count.
export default function useBookPagination({ sourcePages, frame, dialog, mobile, revision, onReflow }) {
    const measure = useRef(null);
    const [size, setSize] = useState({ width: 0, height: 0 });
    const [sheets, setSheets] = useState([]);
    const reflow = useRef(onReflow);
    reflow.current = onReflow;
    useLayoutEffect(() => {
        const resize = () => {
            const leaf = frame.current?.querySelector('[data-page-index] .book-leaf-scroll');
            if (!leaf?.clientWidth || !dialog.current?.open) return;
            const root = dialog.current;
            const outer = getComputedStyle(root);
            const extent = element => {
                if (!element || getComputedStyle(element).position === 'absolute') return 0;
                const style = getComputedStyle(element);
                return element.offsetHeight + parseFloat(style.marginTop) + parseFloat(style.marginBottom);
            };
            const top = frame.current.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop;
            const footer = extent(root.querySelector('.book-navigation')) + extent(root.querySelector('.book-progress')) + extent(root.querySelector('.book-chapter-tabs'));
            const reserve = leaf.parentElement.offsetHeight - leaf.offsetHeight + 12;
            const available = Math.max(320, Math.floor(root.clientHeight - top - footer - reserve - parseFloat(outer.paddingBottom)));
            root.style.setProperty('--book-page-height', `${available}px`);
            const width = leaf.clientWidth;
            const height = leaf.clientHeight;
            measure.current?.style.setProperty('--book-measure-width', `${width}px`);
            setSize(value => value.width === width && value.height === height ? value : { width, height });
        };
        const observer = new ResizeObserver(resize);
        if (frame.current) observer.observe(frame.current);
        if (dialog.current) {
            observer.observe(dialog.current);
            dialog.current.querySelectorAll('.book-navigation, .book-chapter-tabs').forEach(element => observer.observe(element));
        }
        document.fonts.ready.then(resize);
        resize();
        return () => observer.disconnect();
    }, [frame, dialog]);
    useLayoutEffect(() => {
        if (!size.width || !measure.current) return;
        const next = [];
        const container = measure.current;
        const entries = [...container.children].flatMap((probe, source) =>
            [...probe.children].map((element, index) => ({ element, source, index }))
        );
        const box = container.firstElementChild.cloneNode(false);
        // Keep a small clearance for the live page's interactive controls and inline highlights.
        const textHeight = size.height - 16;
        box.style.height = `${textHeight}px`;
        box.style.overflow = 'hidden';
        container.appendChild(box);

        let start = 0;
        while (start < entries.length) {
            box.replaceChildren();
            let end = start;
            while (end < entries.length) {
                const { element, source, index } = entries[end];
                if (end > start && index === 0 && sourcePages[source].startsPage) break;
                const clone = element.cloneNode(true);
                const previous = box.lastElementChild;
                const sameParagraph = clone.dataset.paragraph && previous?.dataset.paragraph === clone.dataset.paragraph;
                const sameNote = clone.dataset.note && previous?.dataset.note === clone.dataset.note;
                let undo;
                if (sameParagraph) {
                    const paragraph = previous.querySelector('p');
                    const nodes = [...clone.querySelector('p').childNodes];
                    paragraph.append(...nodes);
                    undo = () => nodes.forEach(node => node.remove());
                } else if (sameNote) {
                    const note = previous.querySelector('li');
                    const text = note.textContent;
                    note.textContent += clone.querySelector('li').textContent;
                    undo = () => { note.textContent = text; };
                } else {
                    box.appendChild(clone);
                    undo = () => clone.remove();
                }
                if (box.scrollHeight > textHeight && end > start) {
                    undo();
                    break;
                }
                end += 1;
            }

            // Keep consecutive headings with the first text that follows them.
            if (end < entries.length) {
                let breakAt = end;
                while (breakAt > start && entries[breakAt - 1].element.hasAttribute('data-keep-next')) breakAt -= 1;
                if (breakAt > start) end = breakAt;
            }

            const ranges = [];
            for (const { source, index } of entries.slice(start, end)) {
                const last = ranges.at(-1);
                if (last?.source === source) last.end = index + 1;
                else ranges.push({ source, start: index, end: index + 1 });
            }
            const first = ranges[0];
            next.push({ ranges, key: `${first.source}:${first.start}` });
            start = end;
        }
        box.remove();
        setSheets(previous => {
            if (JSON.stringify(previous) === JSON.stringify(next)) return previous;
            reflow.current(previous, next);
            return next;
        });
    }, [sourcePages, size, mobile, revision]);
    return { sheets, measure };
}
