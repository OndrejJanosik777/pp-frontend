import useMobile from './useMobile';
import React, { useLayoutEffect, useRef, useState } from 'react';
import './ResizableWindow.scss';

export const FitWindowContext = React.createContext(null);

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

// Measure copies so opening a hidden editor for sizing cannot disturb focus,
// form values or the scroll position of the real editor.
function controlsWidth(panel) {
    const sections = panel.querySelectorAll([
        ':scope > [class$="-nav-bar"]',
        ':scope > [class$="-win-footer"]',
        ':scope > [class$="-win-footer-hidden"]',
        ':scope > .create-edit-container',
        ':scope > .window-body > div'
    ].join(', '));
    const probes = Array.from(sections, section => {
        const copy = section.cloneNode(true);
        copy.className = copy.className.replace(/-win-footer-hidden$/, '-win-footer');
        copy.classList.add('window-sizing-probe');
        copy.setAttribute('inert', '');
        copy.setAttribute('aria-hidden', 'true');
        copy.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
        copy.querySelectorAll('[name]').forEach(node => node.removeAttribute('name'));
        // Keep selectors that depend on the original parent (employee rows).
        section.parentElement.appendChild(copy);
        return copy;
    });
    try {
        if (!probes.length) return 0;
        const frame = panel.offsetWidth - panel.clientWidth;
        return frame + Math.max(0, ...probes.map(copy =>
            Math.max(copy.scrollWidth, copy.getBoundingClientRect().width)));
    } finally {
        probes.forEach(copy => copy.remove());
    }
}

export default function ResizableWindow({ className, children }) {
    const mobile = useMobile();
    const panel = useRef(null);
    const drag = useRef(null);
    const autoFitPending = useRef(true);
    const autoWidth = useRef(false);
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

    // A mode switch can mount additional controls that had no DOM on open.
    useLayoutEffect(() => {
        if (!autoWidth.current) return;
        const element = panel.current;
        const width = Math.ceil(controlsWidth(element));
        setSize(previous => width > previous.width ? { ...previous, width } : previous);
    }, [children]);

    function fitWindow(tableWidth, growOnly = false) {
        if (growOnly && !autoWidth.current) return;
        const element = panel.current;
        const body = element.querySelector(':scope > .window-body');
        if (!body) return;
        // Include the dialog borders and the table's vertical scrollbar.
        const frame = element.offsetWidth - body.clientWidth;
        const controls = controlsWidth(element);
        autoWidth.current = true;
        const width = Math.ceil(Math.max(tableWidth + frame, controls));
        setSize(previous => growOnly && previous?.width >= width ? previous : { ...previous, width });
    }

    function start(event) {
        if (mobile || event.button !== 0 || drag.current) return;
        const moving = isTitleBar(event);
        if (!moving && !event.target.classList.contains('window-resizer')) return;
        if (!moving) {
            autoFitPending.current = false;
            autoWidth.current = false;
        }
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
        <FitWindowContext.Provider value={{ fitWindow, autoFitPending }}>
            {children}
        </FitWindowContext.Provider>
        <button type="button" className="window-resizer"
            aria-label="Resize window"
            title="Drag to resize or use arrow keys. Double-click or press Enter to reset."
            onDoubleClick={() => setSize(undefined)}
            onKeyDown={event => {
                const { width, height } = panel.current.getBoundingClientRect();
                autoFitPending.current = false;
                autoWidth.current = false;
                const steps = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] };
                if (event.key === 'Enter' || event.key === ' ') setSize(undefined);
                const step = steps[event.key];
                if (!step) return;
                event.preventDefault();
                setSize({ width: width + step[0], height: height + step[1] });
            }} />
    </div>;
}
