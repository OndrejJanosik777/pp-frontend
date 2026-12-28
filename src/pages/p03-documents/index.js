import useMobile from '../../components/useMobile';
import ColumnHeaders from '../../components/ColumnHeaders';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import axios from 'axios';
import moment from 'moment';
import C01_NAVBAR from '../../components/c01-nav-bar';
import C02_SIDEBAR from '../../components/c02-side-bar';
import filterIcon from '../../components/c03-filter/assets/filter-svgrepo-com.svg';
import { set_BaseUrl } from '../../app/features/api/apiSlice';
import './index.scss';

const columns = [
    ['project_number', 'number'],
    ['project_name', 'name'],
    ['document_id', 'id'],
    ['document_name', 'name'],
    ['document_number', 'number'],
    ['document_revision', 'rev.'],
    ['document_deadline', 'deadline 1', true],
    ['document_deadline_second', 'deadline 2', true],
    ['document_sended_on', 'sended on', true],
    ['document_acceptance_status', 'status'],
    ['document_last_status_update', 'last update', true],
    ['document_comment', 'comment'],
    ['document_author_username', 'author'],
    ['document_cmit_short_name', 'type'],
    ['document_cmi_deadline', 'deadline', true],
];

const valueOfField = (row, key) => String(row[key] ?? '');
const display = (value, date) => date && value ? moment(value).format('D-MMM-YYYY') : value;

function matches(value, { search, from, to, selected }) {
    return (!search || value.toLowerCase().includes(search.toLowerCase()))
        && (!from || value >= from)
        && (!to || (value && value <= to))
        && (!selected?.length || selected.includes(value));
}

function ColumnFilter({ column, title, rows, filter, onChange, close }) {
    const [key, , date] = column;
    const values = useMemo(() => Array.from(new Set(rows.map(row => valueOfField(row, key))))
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true })), [rows, key]);
    const { selected = [], ...criteria } = filter;
    const update = changes => onChange({ ...filter, ...changes });

    return <div className="p03-filter" role="group" aria-label={title}>
        <strong>{title}</strong>
        {date ? <>
            <label>From <input autoFocus type="date" value={filter.from || ''}
                onChange={e => update({ from: e.target.value })} /></label>
            <label>To <input type="date" value={filter.to || ''}
                onChange={e => update({ to: e.target.value })} /></label>
        </> : <input autoFocus type="search" aria-label="Search" placeholder="Search..."
            value={filter.search || ''} onChange={e => update({ search: e.target.value, selected: [] })} />}
        <div className="p03-options">
            {values.filter(value => matches(value, criteria) || selected.includes(value)).map(value =>
                <label key={value}>
                    <input type="checkbox" checked={selected.includes(value)}
                        onChange={e => update({
                            selected: e.target.checked ? [...selected, value] : selected.filter(v => v !== value),
                            search: ''
                        })} />
                    {display(value, date) || '(blank)'}
                </label>)}
        </div>
        <footer>
            <button onClick={() => onChange({})}>Clear</button>
            <button onClick={close}>Done</button>
        </footer>
    </div>;
}

export default function Documents() {
    const dispatch = useDispatch();
    const mobile = useMobile();
    const baseUrl = useSelector(state => state.api.baseUrl);
    const [extendedSideBar, set_extendedSideBar] = useState(false);
    const [documents, setDocuments] = useState([]);
    const [filters, setFilters] = useState({});
    const [open, setOpen] = useState(null);
    const activeHeader = useRef(null);

    useEffect(() => {
        if (!baseUrl) {
            dispatch(set_BaseUrl());
            return;
        }
        axios({
            method: 'get',
            url: baseUrl + '/company/get-documents-for-project-dashboard/',
            headers: { Authorization: 'Bearer ' + localStorage.getItem('PP-token') }
        }).then(({ data }) => {
            setDocuments(data.filter(row => !['accepted', 'rejected'].includes(row.document_acceptance_status))
                .sort((a, b) => moment(a.document_deadline) - moment(b.document_deadline)));
        }).catch(error => alert(error.response?.data?.detail || error.message));
    }, [baseUrl, dispatch]);

    useEffect(() => {
        if (!open) return;
        const dismiss = event => {
            if (!activeHeader.current?.contains(event.target)) setOpen(null);
        };
        document.addEventListener('pointerdown', dismiss);
        return () => document.removeEventListener('pointerdown', dismiss);
    }, [open]);

    function changeFilter(key, filter) {
        const next = { ...filters };
        if (filter.search || filter.from || filter.to || filter.selected?.length) next[key] = filter;
        else delete next[key];
        setFilters(next);
    }

    const entries = Object.entries(filters);
    const visible = documents.filter(row => entries.every(([key, filter]) =>
        matches(valueOfField(row, key), filter)));

    const mobileColumn = columns.find(([key]) => key === open);
    const fieldName = ([key, label]) => {
        const group = key.startsWith('project') ? 'Project' : key.startsWith('document_cm') ? 'Milestone' : 'Document';
        return group + ' ' + label;
    };
    return <div className="p03-documents">
        <C01_NAVBAR />
        <C02_SIDEBAR extendedSideBar={extendedSideBar} set_extendedSideBar={set_extendedSideBar} />
        <div className="p03-center-section">
            <div className="p03-main-section" id="main-section">
                <div className="p03-content">
                    {mobile ? <>
                        <div className="mobile-filters" ref={activeHeader}>
                            <div className="mobile-line">
                                <strong>{visible.length} / {documents.length} documents</strong>
                                <button disabled={!entries.length} onClick={() => { setFilters({}); setOpen(null); }}>Clear filters</button>
                            </div>
                            <select aria-label="Filter by" value={open || ''} onChange={e => setOpen(e.target.value || null)}>
                                <option value="">Filter by… {entries.length ? '(' + entries.length + ' active)' : ''}</option>
                                {columns.map(column => <option key={column[0]} value={column[0]}>
                                    {fieldName(column)}{filters[column[0]] ? ' ✓' : ''}
                                </option>)}
                            </select>
                            {mobileColumn && <ColumnFilter key={open} column={mobileColumn} title={fieldName(mobileColumn)}
                                rows={documents} filter={filters[open] || {}} onChange={filter => changeFilter(open, filter)}
                                close={() => setOpen(null)} />}
                        </div>
                        {visible.map((row, i) => <article className="mobile-card" key={row.document_id + '-' + i}>
                            <div className="mobile-line"><strong>{row.project_number}</strong><span>{row.document_acceptance_status}</span></div>
                            <h2>{row.document_name || row.document_number}</h2>
                            <p>{row.document_number} · {display(row.document_deadline, true) || 'No deadline'}</p>
                            <details><summary>Document details</summary>
                                <dl>{columns.map(column => <div key={column[0]}>
                                    <dt>{fieldName(column)}</dt><dd>{display(valueOfField(row, column[0]), column[2]) || '–'}</dd>
                                </div>)}</dl>
                            </details>
                        </article>)}
                        {!visible.length && !!entries.length && <p>No matching documents</p>}
                    </> : <>
                    <table className="p03-table-01">
                        <thead>
                            <tr className="column-groups">
                                <th>Project</th>
                                <th>Certification Document</th>
                                <th>Milestone</th>
                                <th aria-live="polite">{visible.length} / {documents.length} documents</th>
                            </tr>
                        </thead>
                    </table>
                    <table className="p03-table-02">
                        <thead>
                            <ColumnHeaders groups={[2, 11, 2, 1]} labels={[...columns.map(([key]) => key.replaceAll("_", " ")), "actions"]}>{columns.map((column, index) => {
                                const [key, label] = column;
                                const group = index < 2 ? 'Project' : index < 13 ? 'Document' : 'Milestone';
                                const title = group + ' ' + label;
                                return <th key={key} ref={open === key ? activeHeader : null}
                                    onKeyDown={e => { if (e.key === 'Escape') setOpen(null); }}>
                                    <button aria-label={'Filter ' + title} aria-expanded={open === key}
                                        className={filters[key] ? 'filtered' : ''}
                                        onClick={() => setOpen(open === key ? null : key)}>
                                        {label}<img src={filterIcon} alt="" />
                                    </button>
                                    {open === key && <ColumnFilter column={column} title={title}
                                        rows={documents} filter={filters[key] || {}}
                                        onChange={filter => changeFilter(key, filter)} close={() => setOpen(null)} />}
                                </th>;
                            })}
                                <th>action<br />
                                    {!!entries.length && <button onClick={() => { setFilters({}); setOpen(null); }}>
                                        Clear all filters
                                    </button>}
                                </th>
                            </ColumnHeaders>
                        </thead>
                    </table>
                    <table className="p03-table-03">
                        <tbody>
                            {visible.map((row, index) => <tr key={row.document_id + '-' + index}>
                                {columns.map(([key, , date]) =>
                                    <td key={key}>{display(valueOfField(row, key), date && key !== "document_cmi_deadline")}</td>)}
                            </tr>)}
                            {!!entries.length && !visible.length &&
                                <tr><td className="empty">No matching documents</td></tr>}
                        </tbody>
                    </table>
                    </>}
                </div>
            </div>
        </div>
    </div>;
}
