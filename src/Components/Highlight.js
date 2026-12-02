import React from 'react';

export default function Highlight({ children, query = '' }) {
    const text = String(children || '');
    const words = query.trim().split(/\s+/).filter(Boolean).map(word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (!words.length) return text;
    const pattern = new RegExp(`(${words.join('|')})`, 'gi');
    return text.split(pattern).map((part, index) => index % 2 ? <mark key={index}>{part}</mark> : part);
}
