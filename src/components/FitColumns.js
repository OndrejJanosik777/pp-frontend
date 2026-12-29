import React from 'react';
import './FitColumns.scss';
import { FitWindowContext } from './ResizableWindow';

// Measure the actual cells in one synchronous layout pass. This includes the
// current font, padding, icons and controls, even in horizontally scrolled rows.
export function fittedWidths(header, groups) {
    const container = header.closest('table').parentElement;
    const tables = Array.from(container.children).filter(node => node.tagName === 'TABLE');
    const rows = tables.flatMap(table => Array.from(table.rows));
    const widths = Array(header.cells.length).fill(24);
    const measure = cell => Math.ceil(cell.getBoundingClientRect().width);
    container.classList.add('measuring-columns');
    try {
        for (const row of rows) {
            if (row.cells.length !== widths.length || row.classList.contains('column-groups')) continue;
            Array.from(row.cells).forEach((cell, i) => {
                // Leave room either side of the column divider.
                widths[i] = Math.max(widths[i], measure(cell) + (row === header ? 8 : 2));
            });
        }
        const headings = rows.find(row => row.classList.contains('column-groups'));
        if (headings && groups) {
            let start = 0;
            groups.forEach((count, index) => {
                const end = start + count;
                const available = widths.slice(start, end).reduce((a, b) => a + b, 0);
                const extra = Math.max(0, measure(headings.cells[index]) - available);
                widths[end - 1] += extra;
                start = end;
            });
        }
        return widths;
    } finally {
        container.classList.remove('measuring-columns');
    }
}

export default function FitColumns({ onFit, ready = true }) {
    const dialog = React.useContext(FitWindowContext);
    const fitWindow = dialog?.fitWindow;
    const button = React.useRef(null);
    const previousRows = React.useRef(null);
    // Count all sibling tables because some dialogs split the header and body.
    React.useEffect(() => {
        if (!ready || !dialog) return;
        const container = button.current.closest('table').parentElement;
        const rows = Array.from(container.children).reduce((count, child) =>
            count + (child.tagName === 'TABLE' ? child.rows.length : 0), 0);
        const added = previousRows.current !== null && rows > previousRows.current;
        previousRows.current = rows;
        if (dialog.autoFitPending.current) fit();
        else if (added) fit(true);
    });


    function fit(growOnly = false) {
        if (dialog) dialog.autoFitPending.current = false;
        const widths = onFit(growOnly);
        if (fitWindow) fitWindow(widths.reduce((sum, width) => sum + width, 0), growOnly);
    }

    return <button ref={button} type="button" className="fit-all-columns"
        aria-label="Fit all columns" title={fitWindow ? "Double-click to fit columns and window" : "Double-click to fit all columns to their contents"}
        onDoubleClick={() => fit()}
        onKeyDown={event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                fit();
            }
        }}>
        <svg width="14" height="12" viewBox="0 0 16 12" aria-hidden="true">
            <path d="M1 1v10M15 1v10M3 6h10M6 3 3 6l3 3M10 3l3 3-3 3"
                fill="none" stroke="currentColor" strokeWidth="1.4" />
        </svg>
    </button>;
}
