import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import ManageProjects from './index';

jest.mock('axios', () => () => new Promise(() => {}));

test('editing loads the selected project after switching projects or cancelling a draft', () => {
    const projects = [
        { id: 1, name: 'Alpha', number: '001', short_name: 'A' },
        { id: 2, name: 'Beta', number: '002', short_name: 'B' },
    ];
    const api = { projects, userProfile: { groups: [{ name: 'edit_project' }] } };
    const store = configureStore({ reducer: { api: () => api } });
    const { container } = render(<Provider store={store}><ManageProjects /></Provider>);
    const edit = name => fireEvent.click(screen.getByText(name).closest('tr').querySelector('img.p02-c02-icons'));
    const fields = () => Array.from(container.querySelectorAll('.create-edit-container input[type=text]'));
    const values = () => fields().map(field => field.value);

    edit('Alpha');
    expect(values()).toEqual(['Alpha', '001', 'A']);
    fields().forEach(field => fireEvent.change(field, { target: { value: '' } }));
    edit('Beta');
    expect(values()).toEqual(['Beta', '002', 'B']);
    fireEvent.change(fields()[0], { target: { value: 'Draft' } });
    fireEvent.click(screen.getByDisplayValue('Cancel'));
    edit('Beta');
    expect(values()).toEqual(['Beta', '002', 'B']);
});

test('creating a project previews the selected logo and clears it on close', () => {
    const api = { projects: [], userProfile: { groups: [{ name: 'create_project' }] } };
    const store = configureStore({ reducer: { api: () => api } });
    const { container } = render(<Provider store={store}><ManageProjects /></Provider>);
    const originalCreate = URL.createObjectURL;
    const originalRevoke = URL.revokeObjectURL;
    URL.createObjectURL = jest.fn(() => 'blob:preview');
    URL.revokeObjectURL = jest.fn();
    try {
        const open = () => fireEvent.click(container.querySelector('.p02-c02-nav-bar img'));
        open();
        const file = new File(['image'], 'logo.png', { type: 'image/png' });
        fireEvent.change(container.querySelector('#logo'), { target: { files: [file] } });
        expect(URL.createObjectURL).toHaveBeenCalledWith(file);
        expect(screen.getByAltText('Project logo').src).toBe('blob:preview');
        fireEvent.click(screen.getByDisplayValue('Close'));
        expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview');
        open();
        expect(screen.queryByAltText('Project logo')).toBeNull();
    } finally {
        URL.createObjectURL = originalCreate;
        URL.revokeObjectURL = originalRevoke;
    }
});
