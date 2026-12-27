import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import axios from 'axios';
import useTaskDrag from './useTaskDrag';
import { fetch_projects } from '../../../app/features/api/apiSlice';

jest.mock('axios', () => ({ patch: jest.fn() }));

function Dashboard({ documentId, groups }) {
    const drag = useTaskDrag('/api', 'Bearer test', groups);
    const a = { id: 10 }, b = { id: 20 };
    return <>
        <div {...drag.source({ task_id: 12, document_id: documentId }, 1, a)}>task</div>
        <div {...drag.target(1, a)}>origin</div>
        <div {...drag.target(2, a)}>same project</div>
        <div {...drag.target(3, b)}>other project</div>
    </>;
}

function setup(documentId, groups = [{ name: 'edit_task' }]) {
    const store = configureStore({ reducer: (state = {}) => state });
    jest.spyOn(store, 'dispatch');
    axios.patch.mockResolvedValue({});
    render(<Provider store={store}><Dashboard documentId={documentId} groups={groups} /></Provider>);
    return store;
}

afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
});

function move(name) {
    const source = screen.getByText('task');
    const target = screen.getByText(name);
    const event = { dataTransfer: { setData: jest.fn() } };
    fireEvent.dragStart(source, event);
    fireEvent.dragOver(target, event);
    fireEvent.drop(target, event);
    fireEvent.dragEnd(source);
    expect(target.classList.contains('task-drop-target')).toBe(false);
}

test('requires edit permission and an internal drag', () => {
    setup(null, []);
    expect(screen.getByText('task').draggable).toBe(false);
    move('other project');
    expect(axios.patch).not.toHaveBeenCalled();
});

test('same project keeps document links and ignores the origin', async () => {
    const store = setup(55);
    move('origin');
    expect(axios.patch).not.toHaveBeenCalled();
    move('same project');
    expect(axios.patch).toHaveBeenCalledWith('/api/company/tasks/12/',
        { milestone_item: 2 }, { headers: { Authorization: 'Bearer test' } });
    await waitFor(() => expect(store.dispatch).toHaveBeenCalledWith(fetch_projects()));
});

test.each([null, 55])('moves across projects with document %s', async documentId => {
    const store = setup(documentId);
    const confirm = jest.spyOn(window, 'confirm').mockReturnValue(false);
    if (documentId) {
        move('other project');
        expect(confirm).toHaveBeenCalledWith(expect.stringContaining('monument links'));
        expect(axios.patch).not.toHaveBeenCalled();
        confirm.mockReturnValue(true);
    }
    move('other project');
    if (!documentId) expect(confirm).not.toHaveBeenCalled();
    expect(axios.patch).toHaveBeenCalledWith('/api/company/tasks/12/move-project/', {
        source_milestone: 1, milestone_item: 3, source_project: 10, target_project: 20,
        confirmed_document: documentId
    }, expect.anything());
    await waitFor(() => expect(store.dispatch).toHaveBeenCalledWith(fetch_projects()));
});
