import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import MobileProjects from './MobileProjects';
import dashboard from '../../app/features/dashboardSlice';

const task = { task_id: 4, task_comment: 'Check drawing', task_status_percentage: 100, document_id: 6, document_number: 'DOC-6' };
const item = { id: 2, name: 'Delivery', milestone_item_type: { short_name: 'D' }, tasks: [task] };
const project = { id: 1, number: 'P100', name: 'Interior', displayed: true, milestone_items: [item] };

function setup() {
    const store = configureStore({ reducer: {
        dashboard, api: () => ({ userProfile: { groups: [{ name: 'edit_milestone_item' }] } })
    } });
    render(<Provider store={store}>
        <MobileProjects projects={[project, { ...project, id: 7, displayed: false, name: 'Hidden' }]} />
    </Provider>);
    expect(screen.queryByText('Hidden')).toBeNull();
    expect(screen.getByText('1 / 1 tasks done')).toBeTruthy();
    fireEvent.click(screen.getByText('D · Delivery'));
    return () => store.getState().dashboard;
}

test('the mobile task opens its editor with the correct project and milestone', () => {
    const state = setup();
    fireEvent.click(screen.getByText('Check drawing'));
    expect(state()).toMatchObject({ activeTask: task, activeMilestone: item, activeProject: project, showModal_manageTasks: true });
});

test('the mobile document opens the document editor for its task', () => {
    const state = setup();
    fireEvent.click(screen.getByText(/DOC-6/));
    expect(state()).toMatchObject({ activeTask: task, activeProject: project, showModal_manageDocuments: true });
});

test('the mobile milestone opens in edit mode', () => {
    const state = setup();
    fireEvent.click(screen.getByText('Edit milestone'));
    expect(state()).toMatchObject({ editingMilestoneId: 2, activeProject: project, showModal_manageMilestones: true });
});
