import { useEffect, useState } from 'react';

export default function useMobile() {
    const [query] = useState(() => window.matchMedia?.('(max-width: 760px), (max-width: 960px) and (pointer: coarse)'));
    const [mobile, setMobile] = useState(!!query?.matches);
    useEffect(() => {
        if (!query) return;
        const update = () => setMobile(query.matches);
        query.addEventListener('change', update);
        return () => query.removeEventListener('change', update);
    }, [query]);
    return mobile;
}
