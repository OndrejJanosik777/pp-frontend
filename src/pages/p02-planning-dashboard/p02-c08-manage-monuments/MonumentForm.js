import React, { useRef, useState } from 'react';

const hours = { hours_D: 'SW', hours_K: 'RW', hours_S: 'CW', hours_Z: 'AW' };

export default function MonumentForm({ onSave, onClose, saving }) {
    const [rows, setRows] = useState([0]);
    const nextId = useRef(1);
    const [error, setError] = useState('');

    async function submit(event) {
        event.preventDefault();
        if (saving) return;
        const form = new FormData(event.currentTarget);
        const items = rows.map(id => {
            const value = key => form.get(id + '-' + key).trim();
            return {
                part_number: value('part_number'), name: value('name'),
                substantiation: value('substantiation') || null,
                ...Object.fromEntries(Object.keys(hours).map(key => [key, Number(value(key))]))
            };
        });
        setError('');
        try {
            await onSave(items);
        } catch (failure) {
            const data = failure.response?.data;
            const index = Array.isArray(data?.items) ? data.items.findIndex(row => Object.keys(row).length) : -1;
            setError(index < 0 ? data?.detail || 'Could not save monuments. Please check your entries.' :
                'Row ' + (index + 1) + ' — ' + Object.values(data.items[index]).flat().join(' '));
        }
    }

    return <form className="monument-batch create-edit-container" onSubmit={submit}>
        <div className="monument-rows">
            <table>
                <thead><tr>
                    <th>P/N</th><th>Name</th><th>Substantiation</th>
                    {Object.values(hours).map(label => <th key={label}>{label}</th>)}
                    <th aria-label="Remove" />
                </tr></thead>
                <tbody>{rows.map((id, index) => {
                    const field = (key, label) => ({ name: id + '-' + key, 'aria-label': label + ' ' + (index + 1) });
                    return <tr key={id}>
                        <td><input {...field('part_number', 'P/N')} required maxLength={50} pattern=".*\S.*" /></td>
                        <td><input {...field('name', 'Name')} required maxLength={50} pattern=".*\S.*" /></td>
                        <td><select {...field('substantiation', 'Substantiation')}>
                            <option value="">—</option>
                            <option>static test</option><option>comparison</option><option>similarity</option>
                        </select></td>
                        {Object.entries(hours).map(([key, label]) => <td key={key}>
                            <input {...field(key, label)} type="number" defaultValue="0" required min="0" max="32767" />
                        </td>)}
                        <td><button type="button" aria-label={'Remove row ' + (index + 1)}
                            disabled={rows.length === 1 || saving}
                            onClick={() => setRows(rows.filter(row => row !== id))}>×</button></td>
                    </tr>;
                })}</tbody>
            </table>
        </div>
        {error && <div role="alert">{error}</div>}
        <div className="monument-actions">
            <button type="button" disabled={saving} onClick={() => setRows([...rows, nextId.current++])}>+ Add row</button>
            <button type="submit" disabled={saving}>{saving ? 'Saving…' : rows.length === 1 ? 'Create' : 'Create all (' + rows.length + ')'}</button>
            <button type="button" disabled={saving} onClick={onClose}>Cancel</button>
        </div>
    </form>;
}
