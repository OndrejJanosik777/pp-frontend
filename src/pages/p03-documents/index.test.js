import { fireEvent, render, screen } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import axios from 'axios';
import api from '../../app/features/api/apiSlice';
import documents from '../../app/features/documentsSlice';
import Documents from './index';

jest.mock('axios', () => jest.fn());
jest.mock('../../components/c01-nav-bar', () => () => null);
jest.mock('../../components/c02-side-bar', () => () => null);

test('direct navigation loads open documents using the configured API', async () => {
    const store = configureStore({ reducer: { api, documents } });
    axios.mockResolvedValue({ data: [
        { document_name: 'Draft', document_acceptance_status: 'in work' },
        { document_name: 'Done', document_acceptance_status: 'accepted' },
    ] });
    render(<Provider store={store}><Documents /></Provider>);
    await screen.findByText('Draft');
    expect(screen.queryByText('Done')).toBeNull();
    const { baseUrl } = store.getState().api;
    expect(baseUrl).toBeTruthy();
    expect(axios.mock.calls[0][0].url).toBe(baseUrl + '/company/get-documents-for-project-dashboard/');
});

test('combines column filters and clears them', async () => {
    const store = configureStore({ reducer: { api, documents } });
    axios.mockResolvedValue({ data: [
        { document_name: 'Plan A', project_number: 1, document_deadline: '2026-01-01' },
        { document_name: 'Plan B', project_number: 2, document_deadline: '2026-01-02' },
        { document_name: 'Report', project_number: 3, document_deadline: null },
    ] });
    render(<Provider store={store}><Documents /></Provider>);
    await screen.findByText('Report');
    expect(screen.getAllByRole('button', { name: /^Filter / })).toHaveLength(15);
    const click = name => fireEvent.click(screen.getByRole('button', { name }));
    click('Filter Document name');
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'PLAN' } });
    click('Done');
    expect(screen.queryByText('Report')).toBeNull();
    click('Filter Project number');
    fireEvent.click(screen.getByLabelText('1'));
    expect(screen.queryByText('Plan B')).toBeNull();
    fireEvent.click(screen.getByLabelText('2'));
    expect(screen.getByText('Plan B')).toBeTruthy();
    click('Filter Document deadline 1');
    fireEvent.change(screen.getByLabelText('From'), { target: { value: '2026-01-02' } });
    expect(screen.queryByText('Plan A')).toBeNull();
    expect(screen.getByText('Plan B')).toBeTruthy();
    click('Clear all filters');
    expect(screen.getByText('3 / 3 documents')).toBeTruthy();
    click('Filter Document deadline 1');
    fireEvent.click(screen.getByLabelText('(blank)'));
    expect(screen.getByText('1 / 3 documents')).toBeTruthy();
    expect(screen.getByText('Report')).toBeTruthy();
});
