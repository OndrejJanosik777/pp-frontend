import { act, fireEvent, render, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import moment from 'moment';
import axios from 'axios';
import Project from './index';
import dashboard, { set_dateOffset } from '../../../app/features/dashboardSlice';

jest.mock('axios', () => jest.fn());

test('panning keeps the same milestone and task elements and shifts both by one day', () => {
    const store = configureStore({ reducer: { dashboard, api: () => ({ userProfile: { groups: [] } }) } });
    const date = moment().format('YYYY-MM-DD');
    const project = {
        id: 1, monuments: [], cve_lead: null, stress_lead: null, enviromental_lead: null,
        milestone_items: [{
            id: 2, date, milestone_item_type: { short_name: 'M' },
            tasks: [{ task_id: 3, task_deadline: date, task_estimated_hours: 8, document_number: null,
                task_comment: 'Review', document_deadline: null, task_employee_initials: null }]
        }]
    };
    const { container } = render(<Provider store={store}>
        <Project project={project} taskDrag={{ target: () => ({}), source: () => ({ draggable: true }) }} />
    </Provider>);
    const milestone = container.querySelector('.p02-timeline-pan button');
    const task = container.querySelector('.p02-c05-c01-task-tag');
    const label = task.querySelector('.p02-c05-c01-task-label');
    expect(label.draggable).toBe(false);
    expect(task.querySelector('.p02-c05-c01-task-bar').draggable).toBe(true);
    const selection = window.getSelection();
    selection.selectAllChildren(label);
    expect(selection.toString()).toContain('Review');
    expect(fireEvent.contextMenu(label)).toBe(true);
    selection.removeAllRanges();
    const before = parseFloat(task.style.marginLeft);
    const start = parseFloat(milestone.parentElement.style.paddingLeft);
    for (const shift of [1, -1]) {
        act(() => { store.dispatch(set_dateOffset(shift)); });
        expect(container.querySelector('.p02-timeline-pan button')).toBe(milestone);
        expect(container.querySelector('.p02-c05-c01-task-tag')).toBe(task);
        const delta = shift === 1 ? 16 : 0;
        expect(parseFloat(task.style.marginLeft)).toBe(before - delta);
        expect(parseFloat(milestone.parentElement.style.paddingLeft)).toBe(start - delta);
    }
    expect(axios).not.toHaveBeenCalled();
});

test('moving a task keeps its document line on the same calendar day', async () => {
    const api = { baseUrl: '/api', userProfile: { groups: [{ name: 'edit_task' }] } };
    const store = configureStore({ reducer: { dashboard, api: () => api } });
    const date = moment().format('YYYY-MM-DD');
    const documentDate = moment().add(2, 'days').format('YYYY-MM-DD');
    const task = { task_id: 3, task_deadline: date, task_estimated_hours: 8,
        document_id: 4, document_deadline: documentDate, document_number: 'DOC' };
    function view(item) {
        const project = {
            id: 1, monuments: [], cve_lead: null, stress_lead: null, enviromental_lead: null,
            milestone_items: [{ id: 2, date, milestone_item_type: { short_name: 'M' }, tasks: [item] }]
        };
        return <Provider store={store}>
            <Project project={project} taskDrag={{ target: () => ({}), source: () => ({}) }} />
        </Provider>;
    }
    axios.mockResolvedValue({ data: {} });
    const { container, rerender } = render(view(task));
    const bar = container.querySelector('.p02-c05-c01-task-bar');
    const tag = container.querySelector('.p02-c05-c01-task-tag');
    const line = container.querySelector('.p02-c05-c01-document-deadline');
    const taskX = () => parseFloat(tag.style.marginLeft);
    const lineX = () => taskX() + parseFloat(line.style.left);
    const start = taskX();
    const original = lineX();
    expect(original).toBe((2 - store.getState().dashboard.dateOffset) * 16 + 5);
    fireEvent.click(bar);
    for (const dx of [-32, 19, 48]) {
        fireEvent.mouseMove(window, { clientX: 188 + start + dx });
        expect(taskX()).toBe(start + dx);
        expect(lineX()).toBe(original);
    }
    expect(axios).not.toHaveBeenCalled();
    fireEvent.click(bar);
    const newDate = moment().add(3, 'days').format('YYYY-MM-DD');
    await waitFor(() => expect(axios).toHaveBeenCalledWith(expect.objectContaining({
        url: '/api/company/tasks/3/', data: { task_deadline: newDate }
    })));
    expect(axios).toHaveBeenCalledTimes(1);
    rerender(view({ ...task, task_deadline: newDate }));
    expect(lineX()).toBe(original);
    act(() => { store.dispatch(set_dateOffset(1)); });
    expect(lineX()).toBe(original - 16);
});
