import { fireEvent, render, screen, within } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import moment from 'moment';
import Dashboard from './index';
import dashboard from '../../app/features/dashboardSlice';
import api from '../../app/features/api/apiSlice';
import useMobile from '../../components/useMobile';

jest.mock('axios', () => jest.fn());
jest.mock('../../components/c01-nav-bar', () => () => null);
jest.mock('../../components/c02-side-bar', () => () => null);
jest.mock('../../components/useMobile', () => jest.fn());

function setup(mobile) {
    useMobile.mockReturnValue(mobile);
    const milestone = (id, code) => ({
        id, name: code + ' review', date: moment().format('YYYY-MM-DD'),
        milestone_item_type: { id, short_name: code, name: code + ' type' }, tasks: []
    });
    const first = {
        id: 1, number: '001', name: 'Alpha', displayed: true, monuments: [],
        cve_lead: null, stress_lead: null, enviromental_lead: null,
        milestone_items: [milestone(1, 'PDR'), milestone(2, 'CDR')]
    };
    const projects = [first, { ...first, id: 2, number: '002', name: 'Beta', milestone_items: [milestone(3, 'FAI')] }];
    const store = configureStore({ reducer: { api, dashboard }, preloadedState: {
        api: { projects, userProfile: { groups: [] } }
    } });
    render(<Provider store={store}><Dashboard /></Provider>);
    fireEvent.click(screen.getByRole('button', { name: 'Filter milestones' }));
    fireEvent.click(screen.getByRole('checkbox', { name: /PDR/ }));
    return store;
}

test('timeline filters by multiple types and restores the full view', () => {
    const store = setup(false);
    const main = within(screen.getByRole('main'));
    expect(main.getByText('PDR')).toBeTruthy();
    expect(main.queryByText('CDR')).toBeNull();
    expect(main.queryByText('Beta')).toBeNull();
    expect(store.getState().api.projects[1].displayed).toBe(true);
    fireEvent.click(screen.getByRole('checkbox', { name: /FAI/ }));
    expect(main.getByText('Beta')).toBeTruthy();
    expect(store.getState().api.projects[0].milestone_items).toHaveLength(2);
    fireEvent.click(screen.getByText('Show all'));
    expect(main.getByText('CDR')).toBeTruthy();
    fireEvent.keyDown(screen.getByText('Show all'), { key: 'Escape' });
    expect(screen.queryByRole('checkbox')).toBeNull();
});

test('mobile overview shares the filter with the timeline', () => {
    setup(true);
    expect(screen.getByText('PDR · PDR review')).toBeTruthy();
    expect(screen.queryByText('CDR · CDR review')).toBeNull();
    fireEvent.click(screen.getByText('Timeline'));
    expect(within(screen.getByRole('main')).queryByText('CDR')).toBeNull();
});

test('collapsing one project keeps other projects and the milestone filter intact', () => {
    const store = setup(false);
    fireEvent.click(screen.getByRole('checkbox', { name: /FAI/ }));
    fireEvent.keyDown(screen.getByText('Show all'), { key: 'Escape' });
    const main = within(screen.getByRole('main'));
    fireEvent.click(main.getByRole('button', { name: 'Collapse project 001' }));
    expect(main.getByText('Alpha')).toBeTruthy();
    expect(main.queryByText('PDR')).toBeNull();
    expect(main.getByText('FAI')).toBeTruthy();
    expect(store.getState().api.projects[0].displayed).toBe(true);
    fireEvent.click(main.getByRole('button', { name: 'Expand project 001' }));
    expect(main.getByText('PDR')).toBeTruthy();
    expect(main.queryByText('CDR')).toBeNull();
});

test('a collapsed project stays collapsed when switching mobile views', () => {
    setup(true);
    fireEvent.keyDown(screen.getByText('Show all'), { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'Collapse project 001' }));
    expect(screen.queryByText('PDR · PDR review')).toBeNull();
    fireEvent.click(screen.getByText('Timeline'));
    const main = within(screen.getByRole('main'));
    expect(main.queryByText('PDR')).toBeNull();
    fireEvent.click(main.getByRole('button', { name: 'Expand project 001' }));
    expect(main.getByText('PDR')).toBeTruthy();
});
