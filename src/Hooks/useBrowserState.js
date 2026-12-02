import { useEffect, useState } from 'react';

export function readBrowserState(key, fallback, storage = 'localStorage') {
    try {
        const value = JSON.parse(window[storage].getItem(key));
        return value === null ? fallback : value;
    } catch {
        return fallback;
    }
}

export function useBrowserState(key, fallback, storage = 'localStorage') {
    const [value, setValue] = useState(() => readBrowserState(key, fallback, storage));
    useEffect(() => {
        try { window[storage].setItem(key, JSON.stringify(value)); } catch { /* Browsing still works without storage. */ }
    }, [key, value, storage]);
    return [value, setValue];
}
