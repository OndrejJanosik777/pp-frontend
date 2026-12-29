import React, { useEffect, useState } from 'react';
import axios from 'axios';

export default function ProjectViews({ baseUrl, token, projects, locked, setBusy, refresh }) {
    const [views, setViews] = useState([]);
    const [selectedId, setSelectedId] = useState('');
    const [name, setName] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);
    const [reload, setReload] = useState(0);
    const url = baseUrl + '/company/project-views/';
    const selected = views.find(view => String(view.id) === selectedId);
    const visible = projects.filter(project => project.displayed);
    const matches = selected && visible.length === selected.projects.length &&
        visible.every(project => selected.projects.includes(project.id));
    const disabled = locked || loading;

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError('');
        axios({ method: 'get', url, headers: { Authorization: token } })
            .then(({ data }) => { if (!cancelled) setViews(data); })
            .catch(() => { if (!cancelled) setError('Could not load saved views.'); })
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
    }, [url, token, reload]);

    function choose(id) {
        setSelectedId(id);
        setName(views.find(view => String(view.id) === id)?.name || '');
        setError('');
    }

    async function run(action) {
        if (disabled) return;
        if (action === 'delete' && !window.confirm('Delete the saved view “' + selected.name + '”? Projects will be kept.')) return;
        if (action === 'update' && !window.confirm('Replace “' + selected.name + '” with the current Show selection?')) return;
        setError('');
        setBusy(true);
        try {
            const saving = action === 'create' || action === 'update';
            const { data } = await axios({
                method: { create: 'post', update: 'put', apply: 'post', delete: 'delete' }[action],
                url: action === 'create' ? url : url + selectedId + '/' + (action === 'apply' ? 'apply/' : ''),
                headers: { Authorization: token },
                data: saving ? { name: name.trim() } : undefined
            });
            if (action === 'delete') {
                setViews(previous => previous.filter(view => view.id !== selected.id));
                choose('');
            } else {
                setViews(previous => [...previous.filter(view => view.id !== data.id), data]
                    .sort((a, b) => a.name.localeCompare(b.name)));
                setSelectedId(String(data.id));
                setName(data.name);
                if (action === 'apply') await refresh();
            }
        } catch (failure) {
            const data = failure.response?.data;
            setError(data?.name?.[0] || data?.detail || 'Could not ' + action + ' view.');
        } finally {
            setBusy(false);
        }
    }

    return <section className="project-views" aria-label="Project views">
        <div>
            <strong>My views</strong>
            <select aria-label="Saved view" value={selectedId} disabled={disabled} onChange={event => choose(event.target.value)}>
                <option value="">{loading ? 'Loading…' : 'New view'}</option>
                {views.map(view => <option key={view.id} value={view.id}>{view.name} ({view.projects.length})</option>)}
            </select>
            <button type="button" disabled={disabled || !selected} onClick={() => run('apply')}>Apply</button>
            <span role="status">{visible.length} / {projects.length} visible{selected && !locked ? matches ? ' · Matches view' : ' · Different selection' : ''}</span>
        </div>
        <div>
            <input aria-label="View name" placeholder="View name" value={name} maxLength={80}
                disabled={disabled} onChange={event => setName(event.target.value)} />
            <button type="button" disabled={disabled || !name.trim() || name.trim() === selected?.name}
                onClick={() => run('create')}>Save as new</button>
            <button type="button" disabled={disabled || !selected || !name.trim()}
                onClick={() => run('update')}>Update view</button>
            <button type="button" disabled={disabled || !selected} onClick={() => run('delete')}>Delete view</button>
        </div>
        {error && <div role="alert">{error} <button type="button" onClick={() => setReload(reload + 1)}>Reload views</button></div>}
    </section>;
}
