import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import axios from 'axios';
import api from '../../../app/features/api/apiSlice';
import dashboard from '../../../app/features/dashboardSlice';
import ManageMonuments from './index';

jest.mock('axios', () => jest.fn());

test('adds multiple monuments to the active project and keeps drafts on validation errors', async () => {
    const project = { id: 9, monuments: [{ id: 1, name: 'Existing', part_number: 'A' }] };
    const store = configureStore({ reducer: { api, dashboard }, preloadedState: {
        api: { projects: [project], baseUrl: '', userProfile: { groups: [{ name: 'create_monument' }] } },
        dashboard: { activeProject: project }
    } });
    render(<Provider store={store}><ManageMonuments /></Provider>);
    fireEvent.click(screen.getByAltText('New monuments'));
    const fill = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
    fill('P/N 1', '001');
    fill('Name 1', 'Galley');
    fill('SW 1', '4');
    fireEvent.click(screen.getByText('+ Add row'));
    fireEvent.click(screen.getByText('+ Add row'));
    fireEvent.click(screen.getByLabelText('Remove row 2'));
    fill('P/N 2', '002');
    fill('Name 2', 'Cabinet');
    fill('Substantiation 2', 'comparison');
    axios.mockRejectedValueOnce({ response: { data: { items: [{}, { name: ['Invalid name'] }] } } });
    fireEvent.click(screen.getByText('Create all (2)'));
    await screen.findByRole('alert');
    expect(screen.getByLabelText('Name 2').value).toBe('Cabinet');
    expect(store.getState().api.projects[0].monuments).toHaveLength(1);
    const { data, url } = axios.mock.calls[0][0];
    expect(url).toBe('/company/monuments/batch/');
    expect(data).toMatchObject({ project: 9, items: [
        { part_number: '001', hours_D: 4, name: 'Galley' },
        { part_number: '002', hours_D: 0, substantiation: 'comparison' }
    ] });
    fill('Name 2', 'Locker');
    axios.mockImplementationOnce(({ data }) => Promise.resolve({ data: data.items.map((item, i) => ({ ...item, id: i + 2 })) }));
    fireEvent.click(screen.getByText('Create all (2)'));
    await screen.findByText('Locker');
    expect(store.getState().api.projects[0].monuments).toHaveLength(3);
    expect(store.getState().dashboard.activeProject.monuments).toHaveLength(3);
});
