import ProjectToggle from './ProjectToggle';
import { dashboardRows } from './MilestoneFilter';
import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import moment from 'moment';
import * as actions from '../../app/features/dashboardSlice';

const date = value => value ? moment(value).format('D MMM YYYY') : 'No deadline';

export default function MobileProjects({ projects, selectedTypes = [], collapsedIds = [], onToggle }) {
    const dispatch = useDispatch();
    const loading = useSelector(state => state.dashboard.spinnerFetchingProjects);
    const canEdit = useSelector(state => state.api.userProfile.groups.some(group =>
        ['edit_milestone_item', 'all_permissions'].includes(group.name)));
    const shown = dashboardRows(projects, selectedTypes);

    function open(project, action, milestone = {}, task = {}) {
        dispatch(actions.set_activeProject(project));
        dispatch(actions.set_activeMilestone(milestone));
        dispatch(actions.set_activeTask(task));
        dispatch(action(true));
    }

    return <div className="mobile-projects">
        {!shown.length && <p>{loading ? 'Loading projects…' : selectedTypes.length ? 'No matching milestones. Choose Show all in the milestone filter.' : 'Select Projects to choose which projects to display.'}</p>}
        {shown.map(({ project, milestones }) => {
            const collapsed = collapsedIds.includes(project.id);
            const tasks = project.milestone_items.flatMap(item => item.tasks);
            const done = tasks.filter(task => task.task_status_percentage === 100).length;
            return <article key={project.id} className="mobile-card">
                <div className="mobile-line"><ProjectToggle mobile project={project} collapsed={collapsed} onToggle={onToggle} /><span>{done} / {tasks.length} tasks done</span></div>
                <h2>{project.name || project.short_name}</h2>
                {!collapsed && <>
                <progress value={done} max={tasks.length || 1} aria-label="Completed tasks" />
                <div className="project-links">
                    <button onClick={() => open(project, actions.set_showModal_manageProjectTasks)}>Tasks</button>
                    <button onClick={() => open(project, actions.set_showModal_manageDocuments)}>Documents</button>
                    <button onClick={() => open(project, actions.set_showModal_manageMonuments)}>Monuments</button>
                    <button onClick={() => open(project, actions.set_showModal_manageMilestones)}>Milestones</button>
                </div>
                {milestones.map(item => <details key={item.id}>
                    <summary>
                        <span>{item.milestone_item_type.short_name} · {item.name || item.milestone_item_type.name}</span>
                        <time>{date(item.date)}</time>
                    </summary>
                    <div className="milestone-actions">
                        <button onClick={() => open(project, actions.set_showModal_manageTasks, item)}>Manage tasks ({item.tasks.length})</button>
                        {canEdit && <button onClick={() => dispatch(actions.openMilestoneEditor({
                            project, milestoneId: item.id
                        }))}>Edit milestone</button>}
                    </div>
                    {item.tasks.map(task => <div className="mobile-task" key={task.task_id}>
                        <button onClick={() => open(project, actions.set_showModal_manageTasks, item, task)}>
                            <span>{task.task_comment || task.document_name || task.task_type_name || 'Task ' + task.task_id}
                                <small>{date(task.task_deadline)} {task.task_employee_initials}</small>
                            </span>
                            <strong>{task.task_status_percentage}%</strong>
                        </button>
                        {task.document_id && <button className="mobile-document"
                            onClick={() => open(project, actions.set_showModal_manageDocuments, item, task)}>
                            {task.document_number || 'Document'} · {date(task.document_deadline)}
                        </button>}
                    </div>)}
                </details>)}
                </>}
            </article>;
        })}
    </div>;
}
