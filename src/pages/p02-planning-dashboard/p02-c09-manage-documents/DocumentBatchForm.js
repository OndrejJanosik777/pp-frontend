import React, { useRef, useState } from 'react';

const fields = [
    ['number', 'Number'], ['name', 'Name'], ['revision', 'Revision'],
    ['acceptance_status', 'Status'], ['monuments', 'Monuments'], ['comment', 'Comment'],
    ['deadline', 'Deadline 1'], ['deadline_second', 'Deadline 2'], ['sended_on', 'Sent on']
];
const statuses = ['in work', 'check loop', 'approved', 'sended', 'accepted', 'rejected'];

function failureMessage(error) {
    const data = error.response?.data;
    if (Array.isArray(data)) {
        const index = data.findIndex(row => Object.keys(row).length);
        if (index >= 0) {
            const [key, messages] = Object.entries(data[index])[0];
            const label = fields.find(([field]) => field === key)?.[1] || key;
            return 'Row ' + (index + 1) + ' — ' + label + ' — ' + messages;
        }
    }
    return data?.detail || 'Could not save documents. Check the entries and try again.';
}

export default function DocumentBatchForm({ monuments, onSave, onClose, saving }) {
    const [rows, setRows] = useState([0, 1]);
    const [error, setError] = useState('');
    const nextId = useRef(2);

    async function submit(event) {
        event.preventDefault();
        if (saving) return;
        const form = new FormData(event.currentTarget);
        const items = rows.map(id => Object.fromEntries(fields.map(([key]) => {
            const name = id + '-' + key;
            return [key, key === 'monuments' ? form.getAll(name).map(Number) : form.get(name).trim() || null];
        })));
        const missing = items.findIndex(item => !item.monuments.length);
        if (missing >= 0) {
            setError('Row ' + (missing + 1) + ' — Select at least one monument.');
            return;
        }
        setError('');
        try {
            await onSave(items);
        } catch (failure) {
            setError(failureMessage(failure));
        }
    }

    return <form className="document-batch create-edit-container" onSubmit={submit}>
        <div className="document-batch-rows">
            <table>
                <thead><tr>
                    <th>#</th>
                    {fields.map(([key, label]) => <th key={key}>{label}</th>)}
                    <th aria-label="Remove" />
                </tr></thead>
                <tbody>{rows.map((id, index) => <tr key={id}>
                    <td>{index + 1}</td>
                    {fields.map(([key, label]) => {
                        const name = id + '-' + key;
                        const props = { name, 'aria-label': label + ' ' + (index + 1) };
                        if (key === 'monuments') return <td key={key}>
                            <div className="document-batch-links">
                                {monuments.map(item => <label key={item.id}>
                                    <input type="checkbox" name={name} value={item.id} />
                                    {item.part_number} {item.name}
                                </label>)}
                            </div>
                        </td>;
                        if (key === 'acceptance_status') return <td key={key}>
                            <select {...props}>{statuses.map(status => <option key={status}>{status}</option>)}</select>
                        </td>;
                        if (['deadline', 'deadline_second', 'sended_on'].includes(key)) {
                            return <td key={key}><input {...props} type="date" /></td>;
                        }
                        return <td key={key}><input {...props} type="text" required pattern=".*\S.*"
                            size={key === 'revision' ? 5 : 16} maxLength={key === 'comment' ? 255 : 50} /></td>;
                    })}
                    <td><button type="button" aria-label={'Remove row ' + (index + 1)} disabled={rows.length === 1}
                        onClick={() => setRows(rows.filter(row => row !== id))}>×</button></td>
                </tr>)}</tbody>
            </table>
        </div>
        {error && <div role="alert">{error}</div>}
        <div className="document-batch-actions">
            <button type="button" onClick={() => setRows([...rows, nextId.current++])}>+ Add row</button>
            <span>{monuments.length ? 'Documents only. Select at least one monument per row.' : 'Create a monument first.'}</span>
            <button type="submit" disabled={saving || !monuments.length}>
                {saving ? 'Saving…' : 'Create all (' + rows.length + ')'}
            </button>
            <button type="button" onClick={onClose}>Cancel</button>
        </div>
    </form>;
}
