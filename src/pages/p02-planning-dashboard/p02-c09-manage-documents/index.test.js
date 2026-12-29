import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import axios from 'axios';
import api from '../../../app/features/api/apiSlice';
import dashboard from '../../../app/features/dashboardSlice';
import Documents from './index';

jest.mock('axios', () => jest.fn());

function setup(canCreate = false) {
    const doc = {
        document_id: 7, document_name: 'Drawing', document_number: 'D7', document_revision: 'A',
        document_deadline: null, document_deadline_second: null, document_sended_on: null,
        document_acceptance_status: 'in work', document_comment: 'Review', document_monuments: [3]
    };
    const project = {
        id: 1, monuments: [{ id: 3, name: 'Cabin' }], documents: [{ id: 7 }, { id: 8 }],
        milestone_items: [{ tasks: [{ ...doc, task_id: 2, task_status_percentage: 50 }] }]
    };
    const store = configureStore({ reducer: { api, dashboard }, preloadedState: {
        api: { baseUrl: '/api', projects: [project], userProfile: { groups: [{ name: 'edit_document' }, ...(canCreate ? [{ name: 'create_document' }] : [])] } },
        dashboard: { activeProject: project, activeTask: { document_id: 7 } }
    } });
    axios.mockResolvedValueOnce({ data: {
        documents: [doc, { ...doc, document_id: 8, document_name: 'Other', document_deadline: '2027-03-10' }],
        milestone_items: [], employees: [], task_types: []
    } });
    render(<Provider store={store}><Documents /></Provider>);
    return () => store.getState().api.projects[0].milestone_items[0].tasks[0];
}

afterEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
});

test('saving deadlines updates the correct sorted row and dashboard without a refresh', async () => {
    const current = setup();
    await screen.findByText('Other');
    for (const [first, second] of [['2027-03-15', '2027-03-20'], ['2027-03-01', ''], ['', '']]) {
        axios.mockImplementationOnce(({ data }) => Promise.resolve({ data: {
            ...data, id: 7, task: { status: 50 }, last_status_update: '2027-01-01'
        } }));
        fireEvent.change(document.getElementById('deadline'), { target: { value: first } });
        fireEvent.change(document.getElementById('deadline_second'), { target: { value: second } });
        fireEvent.click(screen.getByRole('button', { name: 'Update' }));
        await waitFor(() => expect(current().document_deadline).toBe(first || null));
        await screen.findByRole('button', { name: 'Update' });
        const cells = screen.getByText('Drawing').closest('tr').cells;
        expect(cells[4].textContent).toBe(first ? first.slice(-2) + '-Mar-2027' : '');
        expect(cells[5].textContent).toBe(second ? '20-Mar-2027' : '');
        expect(screen.getByText('Other').closest('tr').cells[4].textContent).toBe('10-Mar-2027');
    }
    expect(axios.mock.calls.filter(([request]) => request.method === 'get')).toHaveLength(1);
});

test('a failed save leaves the displayed deadline unchanged', async () => {
    jest.spyOn(window, 'alert').mockImplementation(() => {});
    const current = setup();
    await screen.findByText('Other');
    axios.mockRejectedValueOnce(new Error('Save failed'));
    fireEvent.change(document.getElementById('deadline'), { target: { value: '2027-03-15' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update' }));
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith('Save failed'));
    expect(current().document_deadline).toBeNull();
    expect(screen.getByText('Drawing').closest('tr').cells[4].textContent).toBe('');
});

test('multiple documents require links per row and appear together after one save', async () => {
    setup(true);
    await screen.findByText('Other');
    fireEvent.click(screen.getByText('Create multiple'));
    fireEvent.click(screen.getByText('+ Add row'));
    fireEvent.click(screen.getByLabelText('Remove row 2'));
    for (const index of [1, 2]) {
        for (const label of ['Number', 'Name', 'Revision', 'Comment']) {
            fireEvent.change(screen.getByLabelText(label + ' ' + index), { target: { value: label + index } });
        }
    }
    const links = screen.getAllByRole('checkbox', { name: 'Cabin' });
    fireEvent.click(links[0]);
    const save = screen.getByText('Create all (2)');
    fireEvent.click(save);
    await screen.findByRole('alert');
    expect(axios).toHaveBeenCalledTimes(1);
    fireEvent.click(links[1]);
    axios.mockRejectedValueOnce({ response: { data: [{}, { name: ['Invalid'] }] } });
    fireEvent.click(save);
    await screen.findByText('Row 2 — Name — Invalid');
    expect(screen.getByLabelText('Number 1').value).toBe('Number1');
    axios.mockImplementationOnce(({ data }) => Promise.resolve({
        data: data.items.map((row, index) => ({ ...row, id: 20 + index }))
    }));
    fireEvent.click(save);
    await screen.findByText('Number2');
    expect(screen.getByText('Number1')).toBeTruthy();
    expect(axios.mock.calls[2][0]).toMatchObject({
        method: 'post', url: '/api/company/certification-documents/batch/',
        data: { project: 1, items: [
            { number: 'Number1', monuments: [3], deadline: null },
            { number: 'Number2', monuments: [3], acceptance_status: 'in work' }
        ] }
    });
});
