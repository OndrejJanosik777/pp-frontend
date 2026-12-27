import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider, useSelector } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import axios from 'axios';
import dashboard from '../../../app/features/dashboardSlice';
import api from '../../../app/features/api/apiSlice';
import Milestone from '../p02-c05-project/p02-c05-c01-milestone-tag';
import ManageMilestones from './index';

jest.mock('axios', () => jest.fn());

function Editor() {
    return useSelector(state => state.dashboard.showModal_manageMilestones) && <ManageMilestones />;
}

test('Edit Milestone opens and saves the right-clicked milestone', async () => {
    const type = { id: 3, name: 'Review', short_name: 'R', color: 'blue' };
    const item = { id: 12, name: 'Second', date: '2027-02-01', comment: 'Ready', tasks: [], milestone_item_type: type };
    const project = { id: 7, milestone_items: [{ ...item, id: 11, name: 'First' }, item] };
    const store = configureStore({ reducer: { dashboard, api }, preloadedState: {
        api: { baseUrl: '/api', userProfile: { groups: [{ name: 'edit_milestone_item' }] },
            milestoneTypes: [type], projects: [project] }
    } });
    axios.mockResolvedValue({ data: {} });
    const { container } = render(<Provider store={store}>
        <Milestone project={project} milestone_item={item} taskDrag={{ target: () => ({}) }} />
        <Editor />
    </Provider>);
    fireEvent.contextMenu(container.querySelector('.p02-c05-c01-milestone-line'));
    fireEvent.click(screen.getByText('Edit Milestone'));
    expect(document.getElementById('name').value).toBe('Second');
    expect(document.getElementById('date').value).toBe(item.date);
    expect(document.getElementById('comment').value).toBe('Ready');
    expect(document.getElementById('milestone_item_type').value).toBe('R : Review');
    fireEvent.change(document.getElementById('name'), { target: { value: 'Edited' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update' }));
    expect(axios).toHaveBeenCalledWith(expect.objectContaining({
        method: 'put', url: '/api/company/milestone-items/12/',
        data: { project: 7, name: 'Edited', date: item.date, comment: 'Ready', milestone_item_type: 3 }
    }));
    await waitFor(() => expect(store.getState().api.projects[0].milestone_items[1].name).toBe('Edited'));
});
