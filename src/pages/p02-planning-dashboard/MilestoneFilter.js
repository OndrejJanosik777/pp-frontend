import React, { useEffect, useRef, useState } from 'react';
import './MilestoneFilter.scss';

export function dashboardRows(projects, selected) {
    return projects.filter(project => project.displayed).map(project => ({
        project, milestones: visibleMilestones(project, selected)
    })).filter(row => !selected.length || row.milestones.length);
}

function visibleMilestones(project, selected) {
    if (!selected?.length) return project.milestone_items;
    return project.milestone_items.filter(item => selected.includes(item.milestone_item_type?.id));
}

export default function MilestoneFilter({ projects, selected, onChange }) {
    const [open, setOpen] = useState(false);
    const root = useRef(null);
    const trigger = useRef(null);
    const types = new Map();
    for (const project of projects) {
        if (!project.displayed) continue;
        for (const { milestone_item_type: type } of project.milestone_items) {
            if (type?.id != null) types.set(type.id, type);
        }
    }
    const summary = selected.length ? selected.map(id => types.get(id)?.short_name || '#' + id).join(', ') : 'All';
    const options = [...types.values()].sort((a, b) => a.short_name.localeCompare(b.short_name));
    useEffect(() => {
        if (!open) return;
        const dismiss = event => {
            if (!root.current.contains(event.target)) setOpen(false);
        };
        document.addEventListener('pointerdown', dismiss);
        document.addEventListener('focusin', dismiss);
        return () => {
            document.removeEventListener('pointerdown', dismiss);
            document.removeEventListener('focusin', dismiss);
        };
    }, [open]);

    return <div className="milestone-filter" ref={root}
        onKeyDown={event => {
            if (event.key === 'Escape') {
                setOpen(false);
                trigger.current.focus();
            }
        }}>
        <button type="button" ref={trigger} className="milestone-filter-toggle"
            aria-expanded={open} aria-label="Filter milestones" title={summary} data-active={!!selected.length}
            onClick={() => setOpen(!open)}>
            Milestones · {selected.length === 1 ? summary : selected.length || 'All'} ▾
        </button>
        {open && <div className="milestone-filter-panel" role="group" aria-label="Milestone types">
            <div className="milestone-filter-heading">
                <strong>Milestone types</strong>
                <button type="button" onClick={() => onChange([])}>Show all</button>
            </div>
            <div className="milestone-filter-options">
                {!options.length && <p>No milestones in displayed projects.</p>}
                {options.map(type => <label key={type.id}>
                    <input type="checkbox" checked={selected.includes(type.id)}
                        onChange={event => onChange(event.target.checked
                            ? [...selected, type.id] : selected.filter(id => id !== type.id))} />
                    <strong>{type.short_name}</strong>
                    <span>{type.name}</span>
                </label>)}
            </div>
        </div>}
    </div>;
}
