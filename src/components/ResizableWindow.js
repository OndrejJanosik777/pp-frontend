import React, { useRef, useState } from 'react';

import './ResizableWindow.scss';

export default function ResizableWindow({ className, children }) {
    const panel = useRef(null);
    const drag = useRef(null);
    const [size, setSize] = useState();

    function start(event) {
        if (event.button !== 0 || drag.current) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        const { width, height } = panel.current.getBoundingClientRect();
        drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, width, height };
    }

    function move(event) {
        const origin = drag.current;
        if (!origin || event.pointerId !== origin.id) return;
        // The dialog stays centered, so both edges move equally.
        setSize({
            width: Math.max(0, origin.width + 2 * (event.clientX - origin.x)),
            height: Math.max(0, origin.height + 2 * (event.clientY - origin.y))
        });
    }

    function stop(event) {
        if (drag.current?.id === event.pointerId) drag.current = null;
    }

    return <div role="dialog" aria-modal="true" ref={panel} className={className + ' resizable-window'} style={size}>
        {children}
        <button type="button" className="window-resizer"
            aria-label="Resize window"
            title="Drag to resize or use arrow keys. Double-click or press Enter to reset."
            onPointerDown={start} onPointerMove={move} onPointerUp={stop}
            onPointerCancel={stop} onLostPointerCapture={stop}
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
