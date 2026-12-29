import React, { useRef, useState } from 'react';
import moment from 'moment';

export default function MilestoneBatchForm({ types, onSave, saving, onClose }) {
    const [rows, setRows] = useState([0, 1]);
    const nextId = useRef(2);
    const [error, setError] = useState('');

    async function submit(event) {
        event.preventDefault();
        if (saving) return;
        const form = new FormData(event.currentTarget);
        const items = rows.map(id => ({
            milestone_item_type: Number(form.get(id + '-type')),
            name: form.get(id + '-name').trim(),
            date: form.get(id + '-date'),
            comment: form.get(id + '-comment').trim()
        }));
        setError('');
        try {
            await onSave(items);
        } catch (failure) {
            const data = failure.response?.data;
            const index = Array.isArray(data) ? data.findIndex(row => Object.keys(row).length) : -1;
            if (index < 0) {
                setError(data?.detail || 'Could not save milestones. Check your entries and try again.');
                return;
            }
            const [field, messages] = Object.entries(data[index])[0];
            setError('Row ' + (index + 1) + ' — ' + (field === 'milestone_item_type' ? 'type' : field) + ' — ' + messages);
        }
    }

    return <form className="milestone-batch create-edit-container" onSubmit={submit}>
        <div className="milestone-batch-rows">
            <table>
                <thead><tr>
                    <th>#</th><th>Type</th><th>Name</th><th>Date</th><th>Comment</th><th aria-label="Remove" />
                </tr></thead>
                <tbody>{rows.map((id, index) => {
                    const field = label => ({
                        name: id + '-' + label.toLowerCase(), 'aria-label': label + ' ' + (index + 1), required: true
                    });
                    return <tr key={id}>
                        <td>{index + 1}</td>
                        <td><select {...field('Type')} defaultValue="">
                            <option value="">Select type</option>
                            {types.map(type => <option key={type.id} value={type.id}>
                                {type.short_name} : {type.name}
                            </option>)}
                        </select></td>
                        <td><input {...field('Name')} maxLength={50} pattern=".*\S.*" /></td>
                        <td><input {...field('Date')} type="date" defaultValue={moment().format('YYYY-MM-DD')} /></td>
                        <td><input {...field('Comment')} maxLength={255} pattern=".*\S.*" /></td>
                        <td><button type="button" aria-label={'Remove row ' + (index + 1)} disabled={rows.length === 1}
                            onClick={() => setRows(rows.filter(row => row !== id))}>×</button></td>
                    </tr>;
                })}</tbody>
            </table>
        </div>
        {error && <div role="alert">{error}</div>}
        <div className="milestone-batch-actions">
            <button type="button" onClick={() => setRows([...rows, nextId.current++])}>+ Add row</button>
            <button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Create all (' + rows.length + ')'}</button>
            <button type="button" onClick={onClose}>Cancel</button>
        </div>
    </form>;
}
