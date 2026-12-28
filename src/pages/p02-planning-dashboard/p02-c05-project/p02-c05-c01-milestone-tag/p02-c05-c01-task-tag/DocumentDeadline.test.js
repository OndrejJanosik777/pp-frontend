import { render, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import axios from 'axios';
import api from '../../../../../app/features/api/apiSlice';
import DocumentDeadline from './DocumentDeadline';

jest.mock('axios', () => ({ patch: jest.fn() }));

function setup(groups = [{ name: 'edit_document' }]) {
    const task = { document_id: 5, document_deadline: '2027-01-02', task_deadline: '2027-01-15' };
    const projects = [{ id: 1, milestone_items: [{ tasks: [task] }] }];
    const store = configureStore({ reducer: { api }, preloadedState: {
        api: { baseUrl: '/api', userProfile: { groups }, projects }
    } });
    const { container } = render(<Provider store={store}>
        <DocumentDeadline projectId={1} task={task} left={100} />
    </Provider>);
    const line = container.firstChild;
    line.setPointerCapture = jest.fn();
    function pointer(type, clientX, button = 0) {
        const event = new MouseEvent(type, { bubbles: true, clientX, button });
        Object.defineProperty(event, 'pointerId', { value: 1 });
        fireEvent(line, event);
    }
    return { line, pointer, current: () => store.getState().api.projects[0].milestone_items[0].tasks[0] };
}

afterEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
});

test('previews day steps and saves the document deadline only on release', async () => {
    const { line, pointer, current } = setup();
    axios.patch.mockResolvedValue({ data: { deadline: '2026-12-31' } });
    pointer('pointerdown', 100);
    pointer('pointermove', 116);
    expect(line.style.left).toBe('116px');
    pointer('pointermove', 68);
    expect(line.textContent).toBe('31-Dec-2026');
    expect(axios.patch).not.toHaveBeenCalled();
    pointer('pointerup', 68);
    expect(axios.patch).toHaveBeenCalledWith('/api/company/certification-documents/5/deadline/',
        { previous: '2027-01-02', deadline: '2026-12-31' }, expect.anything());
    await waitFor(() => expect(current().document_deadline).toBe('2026-12-31'));
    expect(current().task_deadline).toBe('2027-01-15');
});

test('ignores right click, small movements and cancelled drags', () => {
    const { line, pointer } = setup();
    pointer('pointerdown', 50, 2);
    expect(line.setPointerCapture).not.toHaveBeenCalled();
    pointer('pointerdown', 50);
    pointer('pointerup', 52);
    pointer('pointerdown', 50);
    pointer('pointermove', 90);
    pointer('pointercancel', 90);
    pointer('pointerup', 90);
    expect(line.style.left).toBe('100px');
    expect(axios.patch).not.toHaveBeenCalled();
});

test('task permission alone does not allow document moves', () => {
    const { pointer } = setup([{ name: 'edit_task' }]);
    pointer('pointerdown', 50);
    pointer('pointerup', 90);
    expect(axios.patch).not.toHaveBeenCalled();
});

test('reverts a rejected move', async () => {
    const { line, pointer, current } = setup();
    jest.spyOn(window, 'alert').mockImplementation(() => {});
    axios.patch.mockRejectedValue(new Error('Save failed'));
    pointer('pointerdown', 50);
    pointer('pointerup', 98);
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith('Save failed'));
    expect(line.style.left).toBe('100px');
    expect(current().document_deadline).toBe('2027-01-02');
});
