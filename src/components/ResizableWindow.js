import React, { useLayoutEffect, useRef, useState } from 'react';
import './ResizableWindow.scss';

const controls = 'button, input, label, select, textarea, a, img, [role="button"], [contenteditable]';

function isTitleBar(event) {
    const bar = event.target.closest('[class$="-nav-bar"]');
    return bar?.parentElement === event.currentTarget && !event.target.closest(controls);
}

// Offsets are relative to the dialog's centered position in its overlay.
function withinOverlay(element, left, top) {
    const parent = element.parentElement.getBoundingClientRect();
    const bounds = element.getBoundingClientRect();
    const x = Math.max(0, (parent.width - bounds.width) / 2);
    const y = Math.max(0, (parent.height - bounds.height) / 2);
    return {
        left: Math.max(-x, Math.min(left, x)),
        top: Math.max(-y, Math.min(top, y))
    };
}

export default function ResizableWindow({ className, children }) {
    const panel = useRef(null);
    const drag = useRef(null);
    const [size, setSize] = useState();
    const [position, setPosition] = useState({ left: 0, top: 0 });

    useLayoutEffect(() => {
        const element = panel.current;
        const constrain = () => {
            setPosition(previous => {
                const next = withinOverlay(element, previous.left, previous.top);
                return next.left === previous.left && next.top === previous.top ? previous : next;
            });
        };
        if (typeof ResizeObserver === 'undefined') {
            window.addEventListener('resize', constrain);
            return () => window.removeEventListener('resize', constrain);
        }
        const observer = new ResizeObserver(constrain);
        observer.observe(element);
        observer.observe(element.parentElement);
        return () => observer.disconnect();
    }, []);

    function start(event) {
        if (event.button !== 0 || drag.current) return;
        const moving = isTitleBar(event);
        if (!moving && !event.target.classList.contains('window-resizer')) return;
        const handle = moving ? event.target.closest('[class$="-nav-bar"]') : event.target;
        handle.setPointerCapture(event.pointerId);
        const { width, height } = panel.current.getBoundingClientRect();
        drag.current = {
            id: event.pointerId, moving, x: event.clientX, y: event.clientY,
            width, height, ...position
        };
    }

    function move(event) {
        const origin = drag.current;
        if (!origin || event.pointerId !== origin.id) return;
        const dx = event.clientX - origin.x;
        const dy = event.clientY - origin.y;
        if (origin.moving) {
            setPosition(withinOverlay(panel.current, origin.left + dx, origin.top + dy));
            return;
        }
        setSize({
            width: Math.max(0, origin.width + 2 * dx),
            height: Math.max(0, origin.height + 2 * dy)
        });
    }

    function stop(event) {
        if (drag.current?.id === event.pointerId) drag.current = null;
    }

    return <div role="dialog" aria-modal="true" ref={panel} className={className + ' resizable-window'}
        style={{ ...size, ...position }}
        onPointerDown={start} onPointerMove={move} onPointerUp={stop}
        onPointerCancel={stop} onLostPointerCapture={stop}
        onDoubleClick={event => {
            if (isTitleBar(event)) setPosition({ left: 0, top: 0 });
        }}>
        {children}
        <button type="button" className="window-resizer"
            aria-label="Resize window"
            title="Drag to resize or use arrow keys. Double-click or press Enter to reset."
            onDoubleClick={() => setSize(undefined)}
            onKeyDown={event => {
                const { width, height } = panel.current.getBoundingClientRect();
                const steps = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] };
                if (event.key === 'Enter' || event.key === ' ') setSize(undefined);
                const step = steps[event.key];
                if (!step) return;
                event.preventDefault();
                setSize({ width: width + step[0], height: height + step[1] });
            }} />
    </div>;
}
