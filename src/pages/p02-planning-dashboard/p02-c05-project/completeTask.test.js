import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider, useSelector } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import moment from 'moment';
import axios from 'axios';
import Project from './index';
import api from '../../../app/features/api/apiSlice';
import dashboard from '../../../app/features/dashboardSlice';

jest.mock('axios', () => ({ patch: jest.fn() }));

function Row() {
    const project = useSelector(state => state.api.projects[0]);
    return <Project project={project} taskDrag={{ target: () => ({}), source: () => ({}) }} />;
}

function setup(groups = [{ name: 'edit_task' }]) {
    const date = moment().format('YYYY-MM-DD');
    const project = {
        id: 1, monuments: [], cve_lead: null, stress_lead: null, enviromental_lead: null,
        milestone_items: [{
            id: 2, date, milestone_item_type: { short_name: 'M' },
            tasks: [{ task_id: 3, task_deadline: date, task_estimated_hours: 8, task_status_percentage: 40,
                document_number: null, task_comment: 'Review', document_deadline: null, task_employee_initials: null }]
        }]
    };
    const store = configureStore({ reducer: { dashboard, api }, preloadedState: {
        api: { userProfile: { groups }, projects: [project], baseUrl: '/api' }
    } });
    const { container } = render(<Provider store={store}><Row /></Provider>);
    fireEvent.contextMenu(screen.getByText('Review'));
    return container.querySelector('.p02-c05-c01-bar-progress');
}

afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
});

test('complete task saves only status and updates the progress and project counter', async () => {
    axios.patch.mockResolvedValue({ data: { task_status_percentage: 100 } });
    const progress = setup();
    fireEvent.click(screen.getByRole('button', { name: 'complete task' }));
    expect(axios.patch).toHaveBeenCalledWith('/api/company/tasks/3/', { status: 100 }, expect.anything());
    await screen.findByText('1/1');
    expect(progress.style.width).toBe('100%');
    expect(progress.style.backgroundColor).toBe('lightgreen');
    fireEvent.contextMenu(screen.getByText('Review'));
    expect(screen.getByRole('button', { name: 'complete task' }).disabled).toBe(true);
});

test('failure preserves the original progress', async () => {
    jest.spyOn(window, 'alert').mockImplementation(() => {});
    axios.patch.mockRejectedValue(new Error('Save failed'));
    const progress = setup();
    fireEvent.click(screen.getByText('complete task'));
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith('Save failed'));
    expect(progress.style.width).toBe('40%');
});

test('read-only users cannot complete tasks', () => {
    setup([]);
    expect(screen.queryByText('complete task')).toBeNull();
    expect(screen.queryByText('In Work')).toBeNull();
    expect(screen.queryByText('Under Review')).toBeNull();
});

test.each([
    ['In Work', 50, 'lightskyblue'],
    ['Under Review', 75, 'yellow'],
])('%s reopens a completed task and updates the project counter', async (label, status, color) => {
    axios.patch.mockResolvedValueOnce({ data: { task_status_percentage: 100 } })
        .mockResolvedValueOnce({ data: { task_status_percentage: status } });
    const progress = setup();
    fireEvent.click(screen.getByText('complete task'));
    await screen.findByText('1/1');
    fireEvent.contextMenu(screen.getByText('Review'));
    fireEvent.click(screen.getByText(label));
    expect(axios.patch).toHaveBeenLastCalledWith('/api/company/tasks/3/', { status }, expect.anything());
    await waitFor(() => expect(screen.getByText('Tasks:').nextElementSibling.textContent).toBe('0/1'));
    expect(progress.style.width).toBe(status + '%');
    expect(progress.style.backgroundColor).toBe(color);
    fireEvent.contextMenu(screen.getByText('Review'));
    expect(screen.getByRole('button', { name: label }).disabled).toBe(true);
    expect(screen.getByText('complete task').disabled).toBe(false);
});
