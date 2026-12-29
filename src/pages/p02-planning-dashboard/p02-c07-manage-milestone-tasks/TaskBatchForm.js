import React, { useRef, useState } from 'react';

const labels = {
    task_type: 'Type', milestone_item: 'Milestone', task_deadline: 'Deadline', comment: 'Comment',
    employee: 'Employee', estimated_hours: 'Estimated', booked_hours: 'Booked',
    status: 'Status (%)', certification_document: 'Document'
};

export default function TaskBatchForm({ types, milestones, active, employees, documents, onSave, saving, onClose }) {
    const [rows, setRows] = useState([0, 1]);
    const nextId = useRef(2);
    const [deadlines, setDeadlines] = useState({});
    const [error, setError] = useState('');

    async function submit(event) {
        event.preventDefault();
        if (saving) return;
        const form = new FormData(event.currentTarget);
        const items = rows.map(id => Object.fromEntries(Object.keys(labels).map(key => {
            const value = form.get(id + '-' + key).trim();
            return [key, ['task_deadline', 'comment'].includes(key) ? value : value === '' ? null : Number(value)];
        })));
        setError('');
        try {
            await onSave(items);
        } catch (failure) {
            const data = failure.response?.data;
            const index = Array.isArray(data) ? data.findIndex(row => Object.keys(row).length) : -1;
            if (index < 0) {
                setError(data?.detail || 'Could not save tasks. Check your entries and try again.');
                return;
            }
            const [field, messages] = Object.entries(data[index])[0];
            setError('Row ' + (index + 1) + ' — ' + (labels[field] || field) + ' — ' + messages);
        }
    }

    return <form className="task-batch create-edit-container" onSubmit={submit}>
        <div className="task-batch-rows">
            <table>
                <thead><tr><th>#</th>{Object.values(labels).map(label => <th key={label}>{label}</th>)}
                    <th aria-label="Remove" /></tr></thead>
                <tbody>{rows.map((id, index) => {
                    const field = key => ({ name: id + '-' + key, 'aria-label': labels[key] + ' ' + (index + 1) });
                    return <tr key={id}>
                        <td>{index + 1}</td>
                        <td><select {...field('task_type')} required defaultValue="">
                            <option value="">Select type</option>
                            {types.map(type => <option key={type.id} value={type.id}>{type.name}</option>)}
                        </select></td>
                        <td><select {...field('milestone_item')} required defaultValue={active.id}
                            onChange={event => {
                                const milestone = milestones.find(item => item.id === Number(event.target.value));
                                if (!deadlines[id]?.edited) setDeadlines({ ...deadlines, [id]: { date: milestone.date } });
                            }}>
                            {milestones.map(item => <option key={item.id} value={item.id}>{item.name} ({item.date})</option>)}
                        </select></td>
                        <td><input {...field('task_deadline')} type="date" required
                            value={deadlines[id]?.date ?? active.date}
                            onChange={event => setDeadlines({ ...deadlines, [id]: { date: event.target.value, edited: true } })} /></td>
                        <td><input {...field('comment')} type="text" required pattern=".*\S.*" /></td>
                        <td><select {...field('employee')}>
                            <option value="">Unassigned</option>
                            {employees.map(item => <option key={item.id} value={item.id}>{item.employee_initials}</option>)}
                        </select></td>
                        <td><input {...field('estimated_hours')} type="number" min="0" defaultValue="40" required /></td>
                        <td><input {...field('booked_hours')} type="number" min="0" defaultValue="0" required /></td>
                        <td><input {...field('status')} type="number" min="0" max="100" defaultValue="0" required /></td>
                        <td><select {...field('certification_document')}>
                            <option value="">No document</option>
                            {documents.map(doc => <option key={doc.id} value={doc.id}>{doc.number}, {doc.revision}, {doc.name}</option>)}
                        </select></td>
                        <td><button type="button" aria-label={'Remove row ' + (index + 1)} disabled={rows.length === 1}
                            onClick={() => setRows(rows.filter(row => row !== id))}>×</button></td>
                    </tr>;
                })}</tbody>
            </table>
        </div>
        {error && <div role="alert">{error}</div>}
        <div className="task-batch-actions">
            <button type="button" onClick={() => setRows([...rows, nextId.current++])}>+ Add row</button>
            <button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Create all (' + rows.length + ')'}</button>
            <button type="button" onClick={onClose}>Cancel</button>
        </div>
    </form>;
}
