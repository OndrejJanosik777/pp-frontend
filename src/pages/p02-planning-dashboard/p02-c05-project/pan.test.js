import { act, render } from '@testing-library/react';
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
        <Project project={project} taskDrag={{ target: () => ({}), source: () => ({}) }} />
    </Provider>);
    const milestone = container.querySelector('button');
    const task = container.querySelector('.p02-c05-c01-task-tag');
    const before = parseFloat(task.style.marginLeft);
    const start = parseFloat(milestone.parentElement.style.paddingLeft);
    for (const shift of [1, -1]) {
        act(() => { store.dispatch(set_dateOffset(shift)); });
        expect(container.querySelector('button')).toBe(milestone);
        expect(container.querySelector('.p02-c05-c01-task-tag')).toBe(task);
        const delta = shift === 1 ? 16 : 0;
        expect(parseFloat(task.style.marginLeft)).toBe(before - delta);
        expect(parseFloat(milestone.parentElement.style.paddingLeft)).toBe(start - delta);
    }
    expect(axios).not.toHaveBeenCalled();
});
