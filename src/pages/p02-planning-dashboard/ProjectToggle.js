import React from 'react';
import './ProjectToggle.scss';

export default function ProjectToggle({ project, collapsed, onToggle, mobile }) {
    const name = project.name || project.short_name || project.number;
    const action = (collapsed ? 'Expand' : 'Collapse') + ' project ' + (project.number || project.id);
    return <button type="button" className="project-toggle" aria-expanded={!collapsed}
        aria-label={action} title={action} onClick={() => onToggle(project.id)}>
        <span aria-hidden="true" className="project-chevron" />
        <strong>{mobile ? project.number : '#' + project.id + ' : ' + project.number}</strong>
        {collapsed && !mobile && <span className="project-summary-name">{name}</span>}
    </button>;
}
