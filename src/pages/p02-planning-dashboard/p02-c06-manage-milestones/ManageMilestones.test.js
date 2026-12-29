import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import moment from 'moment';
import axios from 'axios';
import api from '../../../app/features/api/apiSlice';
import dashboard from '../../../app/features/dashboardSlice';
import ManageMilestones from './index';

jest.mock('axios', () => jest.fn());

test('toolbar adds missing milestones to the active project', async () => {
    const date = moment().format('YYYY-MM-DD');
    const data = ['ITCM', 'PDR', 'CDR', 'CAD', 'DOCS', 'FAI', 'ODD'].map((code, id) => ({
        id: id + 1, name: code + ' milestone', date, tasks: [], milestone_item_type: { short_name: code }
    }));
    const project = { id: 42, milestone_items: [data[0]] };
    const store = configureStore({ reducer: { api, dashboard }, preloadedState: {
        api: { projects: [project], baseUrl: '', milestoneTypes: [], userProfile: { groups: [{ name: 'create_milestone_item' }] } },
        dashboard: { activeProject: project }
    } });
    axios.mockResolvedValue({ data });
    render(<Provider store={store}><ManageMilestones /></Provider>);
    fireEvent.click(screen.getByAltText('Add standard milestones'));
    expect(axios).toHaveBeenCalledWith(expect.objectContaining({
        method: 'post', url: '/company/milestone-items/standard/', data: { project: 42, date }
    }));
    await screen.findByText('ODD milestone');
    expect(screen.getAllByText('ITCM milestone')).toHaveLength(1);
    expect(store.getState().api.projects[0].milestone_items).toHaveLength(7);
    expect(store.getState().dashboard.activeProject.milestone_items).toHaveLength(7);
});

test('multiple milestones preserve drafts after errors and merge in date order', async () => {
    const project = { id: 42, milestone_items: [] };
    const type = { id: 5, short_name: 'PDR', name: 'Review', color: '#34536d' };
    const store = configureStore({ reducer: { api, dashboard }, preloadedState: {
        api: { projects: [project], baseUrl: '', milestoneTypes: [type], userProfile: { groups: [{ name: 'create_milestone_item' }] } },
        dashboard: { activeProject: project }
    } });
    render(<Provider store={store}><ManageMilestones /></Provider>);
    fireEvent.click(screen.getByText('Create multiple'));
    fireEvent.click(screen.getByText('+ Add row'));
    fireEvent.click(screen.getByLabelText('Remove row 2'));
    const fill = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
    for (const i of [1, 2]) {
        fill('Type ' + i, '5');
        fill('Name ' + i, 'Review ' + i);
        fill('Comment ' + i, 'Internal');
        fill('Date ' + i, i === 1 ? '2027-04-01' : '2027-03-01');
    }
    axios.mockRejectedValueOnce({ response: { data: [{}, { date: ['Invalid date'] }] } });
    fireEvent.click(screen.getByText('Create all (2)'));
    await screen.findByRole('alert');
    expect(screen.getByLabelText('Name 2').value).toBe('Review 2');
    expect(store.getState().api.projects[0].milestone_items).toHaveLength(0);
    axios.mockImplementationOnce(({ data }) => Promise.resolve({ data: data.items.map((item, index) => ({
        ...item, id: index + 1, milestone_item_type: type, tasks: []
    })) }));
    fireEvent.click(screen.getByText('Create all (2)'));
    await screen.findByText('Review 2');
    expect(axios).toHaveBeenLastCalledWith(expect.objectContaining({
        method: 'post', url: '/company/milestone-items/batch/',
        data: { project: 42, items: [
            { milestone_item_type: 5, name: 'Review 1', date: '2027-04-01', comment: 'Internal' },
            { milestone_item_type: 5, name: 'Review 2', date: '2027-03-01', comment: 'Internal' }
        ] }
    }));
    const items = store.getState().api.projects[0].milestone_items;
    expect(items.map(item => item.name)).toEqual(['Review 2', 'Review 1']);
    expect(store.getState().dashboard.activeProject.milestone_items).toEqual(items);
});
