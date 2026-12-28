import React, { useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import moment from 'moment';
import axios from 'axios';
import { documentDeadlineChanged } from '../../../../../app/features/api/apiSlice';

const dayWidth = 16;

export default function DocumentDeadline({ projectId, task, left, disabled }) {
    const dispatch = useDispatch();
    const baseUrl = useSelector(state => state.api.baseUrl);
    const groups = useSelector(state => state.api.userProfile.groups);
    const drag = useRef(null);
    const [days, setDays] = useState(null);
    const [saving, setSaving] = useState(false);
    const editable = !disabled && !saving && task.document_id &&
        groups.some(group => ['all_permissions', 'edit_document'].includes(group.name));
    const preview = moment(task.document_deadline).add(days || 0, 'days');

    function start(event) {
        if (!editable || event.button !== 0 || drag.current) return;
        event.stopPropagation();
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { pointer: event.pointerId, x: event.clientX, date: task.document_deadline };
        setDays(0);
    }

    function shift(event) {
        return Math.round((event.clientX - drag.current.x) / dayWidth);
    }

    function cancel() {
        drag.current = null;
        setDays(null);
    }

    async function finish(event) {
        if (!drag.current || event.pointerId !== drag.current.pointer) return;
        const delta = shift(event);
        const previous = drag.current.date;
        if (!editable || !delta || previous !== task.document_deadline) return cancel();
        drag.current = null;
        setDays(delta);
        setSaving(true);
        const deadline = moment(previous).add(delta, 'days').format('YYYY-MM-DD');
        try {
            const { data } = await axios.patch(
                baseUrl + '/company/certification-documents/' + task.document_id + '/deadline/',
                { previous, deadline },
                { headers: { Authorization: 'Bearer ' + localStorage.getItem('PP-token') } }
            );
            dispatch(documentDeadlineChanged({ projectId, documentId: task.document_id, deadline: data.deadline }));
        } catch (error) {
            alert(error.response?.data?.detail || error.message);
        } finally {
            setSaving(false);
            setDays(null);
        }
    }

    return <div className="p02-c05-c01-document-deadline"
        style={{ pointerEvents: disabled ? 'none' : 'auto', left: left + (days || 0) * dayWidth, cursor: saving ? 'wait' : editable ? 'ew-resize' : 'default' }}
        title={'Document deadline: ' + preview.format('DD-MMM-YYYY')}
        onPointerDown={start}
        onPointerMove={event => {
            if (drag.current && drag.current.pointer === event.pointerId) setDays(shift(event));
        }}
        onPointerUp={finish}
        onPointerCancel={cancel}
        onLostPointerCapture={() => { if (drag.current) cancel(); }}>
        {days !== null && <span>{preview.format('DD-MMM-YYYY')}</span>}
    </div>;
}
