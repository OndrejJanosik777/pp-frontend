import { FitWindowContext } from './ResizableWindow';
import FitColumns, { fittedWidths } from './FitColumns';
import React, { useRef } from 'react';
import './ColumnHeaders.scss';

// Some lists use separate tables for their group headings, headings and rows.
// Share the measured grid on their common scroll container.
export default function ColumnHeaders({ children, groups, labels = [], ready = true }) {
    const dialog = React.useContext(FitWindowContext);
    const row = useRef(null);
    const drag = useRef(null);
    const layout = useRef(null);
    const manual = useRef(new Set());

    function measure() {
        const cells = Array.from(row.current.cells);
        const tracks = getComputedStyle(row.current).getPropertyValue('grid-template-columns').split(' ');
        const widths = cells.map((cell, i) =>
            tracks.length === cells.length && tracks[i].endsWith('px')
                ? parseFloat(tracks[i]) : cell.getBoundingClientRect().width);
        return { defaults: widths, widths: [...widths] };
    }

    function fitAll(growOnly) {
        if (!layout.current) layout.current = measure();
        const fitted = fittedWidths(row.current, groups);
        if (!growOnly) manual.current.clear();
        const current = layout.current.widths;
        const widths = growOnly ? fitted.map((width, i) =>
            manual.current.has(i) ? current[i] : Math.max(width, current[i])) : fitted;
        layout.current.widths = widths;
        applyWidths();
        return widths;
    }

    function resize(index, width) {
        if (width === undefined) manual.current.delete(index);
        else manual.current.add(index);
        if (dialog) dialog.autoFitPending.current = false;
        if (!layout.current) layout.current = measure();
        const { defaults, widths } = layout.current;
        widths[index] = width === undefined ? defaults[index] : Math.max(24, Math.round(width));
        applyWidths();
    }

    function applyWidths() {
        const container = row.current.closest('table').parentElement;
        const { defaults, widths } = layout.current;
        if (widths.every((value, i) => value === defaults[i])) {
            layout.current = null;
            container.removeAttribute('data-column-widths');
            for (const name of ['--list-tracks', '--list-width', '--group-tracks']) {
                container.style.removeProperty(name);
            }
            return;
        }
        const pixels = values => values.map(value => value + 'px').join(' ');
        const sum = values => values.reduce((total, value) => total + value, 0);
        container.style.setProperty('--list-tracks', pixels(widths));
        container.style.setProperty('--list-width', sum(widths) + 'px');
        if (groups) {
            let start = 0;
            const grouped = groups.map(count => {
                const size = sum(widths.slice(start, start + count));
                start += count;
                return size;
            });
            container.style.setProperty('--group-tracks', pixels(grouped));
        }
        container.setAttribute('data-column-widths', '');
    }

    function start(event, index) {
        if (event.button !== 0 || drag.current) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { id: event.pointerId, index, x: event.clientX, width: (layout.current || measure()).widths[index] };
    }

    function move(event) {
        const active = drag.current;
        if (!active || active.id !== event.pointerId) return;
        resize(active.index, active.width + event.clientX - active.x);
    }

    function stop(event) {
        if (drag.current?.id === event.pointerId) drag.current = null;
    }

    return <tr ref={row} className="column-headers">
        {React.Children.toArray(children).map((cell, i) => {
            const content = cell.props.children;
            const name = labels[i] || (typeof content === 'string' ? content : 'column ' + (i + 1));
            return React.cloneElement(cell, {}, i === 0 && <FitColumns onFit={fitAll} ready={ready} />, content,
                <span role="separator" aria-orientation="vertical" aria-label={'Resize ' + name}
                    className="column-grip" tabIndex={0}
                    title="Drag to resize. Double-click to reset."
                    onPointerDown={event => start(event, i)} onPointerMove={move}
                    onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop}
                    onDoubleClick={() => resize(i)}
                    onKeyDown={event => {
                        if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
                        event.preventDefault();
                        const width = (layout.current || measure()).widths[i];
                        resize(i, width + (event.key === 'ArrowRight' ? 10 : -10));
                    }} />
            );
        })}
    </tr>;
}
