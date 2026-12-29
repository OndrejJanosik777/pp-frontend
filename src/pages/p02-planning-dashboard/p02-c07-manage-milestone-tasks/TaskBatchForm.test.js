import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import axios from 'axios';
import api from '../../../app/features/api/apiSlice';
import dashboard from '../../../app/features/dashboardSlice';
import Tasks from './index';

jest.mock('axios', () => jest.fn());

test('batch keeps task drafts on error and displays tasks for the active milestone', async () => {
    const active = { id: 2, name: 'Review', date: '2027-03-01', milestone_item_type: { short_name: 'PDR' }, tasks: [] };
    const project = { id: 1, milestone_items: [active, { ...active, id: 3, name: 'Design', date: '2027-04-01' }] };
    const store = configureStore({ reducer: { api, dashboard }, preloadedState: {
        api: { baseUrl: '', userProfile: { groups: [{ name: 'create_task' }] }, projects: [project],
            employees: [{ id: 4, employee_initials: 'AB' }], taskTypes: [{ id: 5, name: 'Check' }] },
        dashboard: { activeProject: project, activeMilestone: active }
    } });
    axios.mockResolvedValueOnce({ data: [{ id: 11, number: 'D1', revision: 'A', name: 'Plan', task: null }] });
    render(<Provider store={store}><Tasks /></Provider>);
    await screen.findByText('D1, A, Plan');
    fireEvent.click(screen.getByText('Create multiple'));
    fireEvent.click(screen.getByText('+ Add row'));
    fireEvent.click(screen.getByLabelText('Remove row 2'));
    const fill = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
    for (const i of [1, 2]) {
        fill('Type ' + i, '5');
        fill('Comment ' + i, 'Task ' + i);
    }
    fill('Employee 1', '4');
    fill('Document 1', '11');
    fill('Milestone 2', '3');
    expect(screen.getByLabelText('Deadline 2').value).toBe('2027-04-01');
    fill('Deadline 1', '2027-02-18');
    const save = screen.getByText('Create all (2)');
    axios.mockRejectedValueOnce({ response: { data: [{}, { comment: ['Invalid'] }] } });
    fireEvent.click(save);
    await screen.findByRole('alert');
    expect(screen.getByLabelText('Comment 1').value).toBe('Task 1');
    axios.mockImplementationOnce(({ data }) => Promise.resolve({ data: data.items.map((row, i) => ({ ...row, id: i + 7 })) }));
    fireEvent.click(save);
    await screen.findByText('Task 1');
    expect(screen.queryByText('Task 2')).toBeNull();
    expect(axios.mock.calls[2][0]).toMatchObject({
        method: 'post', url: '/company/tasks/batch/', data: { project: 1, items: [
            { milestone_item: 2, task_type: 5, task_deadline: '2027-02-18', employee: 4, certification_document: 11 },
            { milestone_item: 3, estimated_hours: 40, booked_hours: 0, status: 0, employee: null, certification_document: null }
        ] }
    });
    expect(store.getState().dashboard.activeMilestone.tasks[0].document_number).toBe('D1');
});
