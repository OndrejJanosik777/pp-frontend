import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import axios from 'axios';
import api from '../../../app/features/api/apiSlice';
import dashboard from '../../../app/features/dashboardSlice';
import apiMiddleware from '../../../app/store/middleware/api_middleware';
import ManageProjects from './index';

jest.mock('axios', () => Object.assign(jest.fn(), { request: jest.fn() }));

test('saving and applying a private view reloads the dashboard and restores the checkboxes', async () => {
    const projects = [
        { id: 1, number: '001', name: 'Alpha', displayed: true },
        { id: 2, number: '002', name: 'Beta', displayed: false }
    ];
    const store = configureStore({ reducer: { api, dashboard }, preloadedState: {
        api: { projects, baseUrl: '', userProfile: { groups: [] } },
        dashboard: { spinnerFetchingProjects: false }
    }, middleware: defaults => defaults().concat(apiMiddleware) });
    const view = { id: 8, name: 'Design', projects: [1] };
    axios.mockResolvedValue({ data: [] });
    render(<Provider store={store}><ManageProjects /></Provider>);
    await screen.findByText('New view');
    const button = name => screen.getByRole('button', { name });
    const check = name => within(screen.getByText(name).closest('tr')).getByRole('checkbox');
    fireEvent.change(screen.getByLabelText('View name'), { target: { value: 'Design' } });
    axios.mockResolvedValueOnce({ data: view });
    fireEvent.click(button('Save as new'));
    await screen.findByText('Design (1)');
    expect(axios).toHaveBeenCalledWith(expect.objectContaining({
        method: 'post', url: '/company/project-views/', data: { name: 'Design' }
    }));
    const reload = ids => axios.request.mockResolvedValueOnce({ data: projects.map(project => ({
        ...project, displayed_on_dashboard: ids.includes(project.id)
    })) });
    reload([1, 2]);
    fireEvent.click(check('Beta'));
    await screen.findByText(/Different selection/);
    expect(check('Beta').checked).toBe(true);
    reload([1]);
    axios.mockResolvedValueOnce({ data: view });
    fireEvent.click(button('Apply'));
    await waitFor(() => expect(check('Beta').checked).toBe(false));
    expect(check('Alpha').checked).toBe(true);
    expect(axios).toHaveBeenCalledWith(expect.objectContaining({
        method: 'post', url: '/company/project-views/8/apply/'
    }));
    expect(store.getState().api.projects[1].displayed).toBe(false);
});
