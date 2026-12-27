import { useRef } from 'react';
import { useDispatch } from 'react-redux';
import { set_dateOffset } from '../../../app/features/dashboardSlice';

// The timeline grid uses one rem per day. Keep the partial day until release.
export default function useTimelinePan() {
    const dispatch = useDispatch();
    const drag = useRef(null);

    function start(event) {
        if (event.button !== 0 || drag.current ||
            event.target.closest('button, input, select, a, .p02-c05-c01-task-tag, .p02-c05-c01-context-task-container, .p02-c05-c01-context-container')) return;
        const area = event.currentTarget;
        area.setPointerCapture(event.pointerId);
        drag.current = {
            id: event.pointerId,
            x: event.clientX,
            dayWidth: parseFloat(getComputedStyle(document.documentElement).fontSize) || 16,
            days: 0
        };
        area.classList.add('p02-panning');
    }

    function move(event) {
        const pan = drag.current;
        if (!pan || pan.id !== event.pointerId) return;
        const days = Math.round((pan.x - event.clientX) / pan.dayWidth);
        if (days !== pan.days) {
            dispatch(set_dateOffset(days - pan.days));
            pan.days = days;
        }
    }

    function stop(event) {
        if (drag.current?.id !== event.pointerId) return;
        drag.current = null;
        event.currentTarget.classList.remove('p02-panning');
    }

    return {
        onPointerDown: start,
        onPointerMove: move,
        onPointerUp: stop,
        onPointerCancel: stop,
        onLostPointerCapture: stop
    };
}
