import React, { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

export default function ContextMenu({ position, setPosition, className, children }) {
    const menu = useRef(null);

    useLayoutEffect(() => {
        if (!position) return;
        const element = menu.current;
        const { width, height } = element.getBoundingClientRect();
        const { clientWidth, clientHeight } = document.documentElement;
        element.style.left = Math.max(0, Math.min(position.x, clientWidth - width)) + 'px';
        element.style.top = Math.max(0, Math.min(position.y, clientHeight - height)) + 'px';

        const close = () => setPosition(null);
        const outside = event => {
            if (!element.contains(event.target)) close();
        };
        const keyDown = event => {
            if (event.key === 'Escape') close();
        };
        document.addEventListener('pointerdown', outside, true);
        document.addEventListener('scroll', outside, true);
        document.addEventListener('keydown', keyDown);
        window.addEventListener('resize', close);
        return () => {
            document.removeEventListener('pointerdown', outside, true);
            document.removeEventListener('scroll', outside, true);
            document.removeEventListener('keydown', keyDown);
            window.removeEventListener('resize', close);
        };
    }, [position, setPosition]);

    if (!position) return null;
    return createPortal(
        <ul ref={menu} className={className}
            style={{
                position: 'fixed', margin: 0, zIndex: 2000, boxSizing: 'border-box',
                maxWidth: '100vw', maxHeight: '100vh', overflow: 'auto'
            }}
            onContextMenu={event => { event.preventDefault(); event.stopPropagation(); }}
            onMouseLeave={() => setPosition(null)}
            onClick={() => setPosition(null)}>
            {children}
        </ul>,
        document.body
    );
}
