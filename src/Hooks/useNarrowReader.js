import { useEffect, useState } from 'react';

export default function useNarrowReader() {
    const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 62rem)').matches);
    useEffect(() => {
        const media = window.matchMedia('(max-width: 62rem)');
        const sync = () => setNarrow(media.matches);
        media.addEventListener('change', sync);
        sync();
        return () => media.removeEventListener('change', sync);
    }, []);
    return narrow;
}
