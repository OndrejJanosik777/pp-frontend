import FitColumns, { fittedWidths } from '../../../components/FitColumns';
import React, { useRef, useState } from 'react';

const groups = [
    ['task', [['id', 25], ['type', 125], ['status (%)', 75], ['deadline', 75]]],
    ['milestone', [['deadline', 75], ['name', 50]]],
    ['hours', [['estimated', 75], ['booked', 75]]],
    ['employee', [['initials', 75]]],
    ['task', [['comment', null]]],
    ['document', [['number', 75], ['status', 100], ['status updated', 100]]],
    ['possible', [['actions', 75]]],
];

const columns = groups.flatMap(([group, fields]) =>
    fields.map(([name, width]) => ({
        name, width, label: group + ' ' + name,
        min: name === 'id' ? 25 : name === 'actions' ? 65 : 40
    }))
);

const flexible = columns.findIndex(column => column.width === null);

export default function TaskTable({ children }) {
    const [widths, setWidths] = useState(() => columns.map(column => column.width));
    const drag = useRef(null);
    const commentHeader = useRef(null);
    const manual = useRef(new Set());

    function fitAll(growOnly) {
        const header = commentHeader.current.parentElement;
        const measured = fittedWidths(header, groups.map(([, fields]) => fields.length));
        if (!growOnly) manual.current.clear();
        const fitted = measured.map((width, i) => manual.current.has(i)
            ? widths[i] : Math.max(width, columns[i].min, growOnly ? widths[i] ?? 0 : 0));
        setWidths(fitted);
        return fitted;
    }

    function resize(index, width) {
        manual.current.add(index);
        // Keep the divider under the pointer when a later column grows.
        const freezeComment = index > flexible && widths[flexible] === null && width !== columns[index].width;
        const commentWidth = freezeComment ? commentHeader.current.getBoundingClientRect().width : null;
        setWidths(previous => {
            const next = [...previous];
            if (commentWidth) next[flexible] = Math.max(columns[flexible].min, commentWidth);
            next[index] = width === null ? null : Math.max(columns[index].min, Math.round(width));
            return next;
        });
    }

    function start(event, index) {
        if (event.button !== 0 || drag.current) return;
        const handle = event.currentTarget;
        handle.setPointerCapture(event.pointerId);
        drag.current = {
            pointer: event.pointerId, index, startX: event.clientX,
            width: handle.parentElement.getBoundingClientRect().width
        };
    }

    function move(event) {
        const active = drag.current;
        if (!active || event.pointerId !== active.pointer) return;
        resize(active.index, active.width + event.clientX - active.startX);
    }

    function stop(event) {
        if (drag.current?.pointer === event.pointerId) drag.current = null;
    }

    const tracks = widths.map((width, i) =>
        width === null ? 'minmax(' + columns[i].min + 'px, 1fr)' : width + 'px'
    );
    const minWidth = widths.reduce((sum, width, i) => sum + (width ?? columns[i].min), 0);

    return <table style={{ '--task-columns': tracks.join(' '), minWidth }}>
        <thead>
            <tr className="column-groups">{groups.map(([name, fields], i) =>
                <th key={i} colSpan={fields.length} style={{ gridColumn: 'span ' + fields.length }}>{name}</th>
            )}</tr>
            <tr>{columns.map((column, i) =>
                <th key={column.label} scope="col" ref={i === flexible ? commentHeader : null}>
                    {i === 0 && <FitColumns onFit={fitAll} />}
                    {column.name}
                    <span className="task-column-resizer" role="separator" aria-orientation="vertical"
                        aria-label={'Resize ' + column.label} tabIndex={0}
                        title="Drag to resize. Double-click to reset."
                        onPointerDown={event => start(event, i)} onPointerMove={move}
                        onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop}
                        onDoubleClick={() => {
                            resize(i, column.width);
                            manual.current.delete(i);
                        }}
                        onKeyDown={event => {
                            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                            event.preventDefault();
                            const width = event.currentTarget.parentElement.getBoundingClientRect().width;
                            resize(i, width + (event.key === 'ArrowRight' ? 10 : -10));
                        }}
                    />
                </th>
            )}</tr>
        </thead>
        <tbody>{children}</tbody>
    </table>;
}
