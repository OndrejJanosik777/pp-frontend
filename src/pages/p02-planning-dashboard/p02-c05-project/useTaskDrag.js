import { useRef } from 'react';
import axios from 'axios';
import { useDispatch } from 'react-redux';
import { fetch_projects } from '../../../app/features/api/apiSlice';

// Only tasks dragged from this dashboard can be dropped.
export default function useTaskDrag(baseUrl, token, groups) {
    const dispatch = useDispatch();
    const current = useRef(null);
    const saving = useRef(false);
    const allowed = groups?.some(group => ['all_permissions', 'edit_task'].includes(group.name));

    function highlight(element) {
        current.current?.target?.classList.remove('task-drop-target');
        if (current.current) current.current.target = element;
        element?.classList.add('task-drop-target');
    }

    function clear() {
        highlight(null);
        current.current = null;
    }

    function source(task, milestoneId, project) {
        const taskId = task.task_id;
        if (!allowed || !taskId) return {};
        return {
            draggable: true,
            onDragStart(event) {
                if (saving.current) {
                    event.preventDefault();
                    return;
                }
                current.current = { task, milestoneId, project };
                event.dataTransfer.effectAllowed = 'move';
                event.dataTransfer.setData('application/x-dashboard-task', String(taskId));
            },
            onDragEnd: clear
        };
    }

    function target(id, project) {
        const accepts = () => allowed && id && current.current && current.current.milestoneId !== id;
        return {
            onDragOver(event) {
                if (!accepts()) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = 'move';
                highlight(event.currentTarget);
            },
            onDragLeave(event) {
                if (current.current?.target === event.currentTarget &&
                    !event.currentTarget.contains(event.relatedTarget)) highlight(null);
            },
            async onDrop(event) {
                if (!accepts()) return;
                event.preventDefault();
                const { task, milestoneId, project: origin } = current.current;
                clear();
                const crossProject = origin.id !== project.id;
                const payload = { milestone_item: id };
                if (crossProject) {
                    if (task.document_id && !window.confirm(
                        'Move task and document ' + (task.document_number || task.document_name || task.document_id) +
                        ' from project ' + (origin.number || origin.id) + ' to ' + (project.number || project.id) +
                        '? All existing monument links for this document will be removed. The monuments will remain.'
                    )) return;
                    payload.source_milestone = milestoneId;
                    payload.source_project = origin.id;
                    payload.target_project = project.id;
                    payload.confirmed_document = task.document_id ?? null;
                }
                saving.current = true;
                try {
                    const path = '/company/tasks/' + task.task_id + '/' + (crossProject ? 'move-project/' : '');
                    await axios.patch(baseUrl + path, payload, { headers: { Authorization: token } });
                    dispatch(fetch_projects());
                } catch (error) {
                    alert(error.response?.data?.detail || error.message);
                } finally {
                    saving.current = false;
                }
            }
        };
    }

    return { source, target };
}
