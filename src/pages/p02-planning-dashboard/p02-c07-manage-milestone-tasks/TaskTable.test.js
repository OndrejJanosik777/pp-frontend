import { render, screen, fireEvent } from '@testing-library/react';
import TaskTable from './TaskTable';

function pointer(handle, type, clientX, button = 0) {
    const event = new MouseEvent(type, { bubbles: true, clientX, button });
    Object.defineProperty(event, 'pointerId', { value: 1 });
    fireEvent(handle, event);
}

test('dragging resizes a column, stops on release and double click resets it', () => {
    render(<TaskTable />);
    const table = screen.getByRole('table');
    const tracks = () => table.style.getPropertyValue('--task-columns');
    const original = tracks();
    expect(screen.getAllByRole('separator')).toHaveLength(14);
    const handle = screen.getByRole('separator', { name: 'Resize task type' });
    handle.setPointerCapture = jest.fn();
    handle.parentElement.getBoundingClientRect = () => ({ width: 125 });
    pointer(handle, 'pointerdown', 100, 2);
    expect(handle.setPointerCapture).not.toHaveBeenCalled();
    pointer(handle, 'pointerdown', 100);
    pointer(handle, 'pointermove', 160);
    expect(tracks()).toMatch(/^25px 185px /);
    pointer(handle, 'pointermove', 0);
    expect(tracks()).toMatch(/^25px 40px /);
    pointer(handle, 'pointerup', 0);
    pointer(handle, 'pointermove', 200);
    expect(tracks()).toMatch(/^25px 40px /);
    fireEvent.doubleClick(handle);
    expect(tracks()).toBe(original);
});

test('resizing a document column keeps the comment width steady', () => {
    render(<TaskTable />);
    const comment = screen.getByRole('separator', { name: 'Resize task comment' });
    const handle = screen.getByRole('separator', { name: 'Resize document number' });
    comment.parentElement.getBoundingClientRect = () => ({ width: 300 });
    handle.parentElement.getBoundingClientRect = () => ({ width: 75 });
    fireEvent.keyDown(handle, { key: 'ArrowRight' });
    expect(screen.getByRole('table').style.getPropertyValue('--task-columns')).toContain('300px 85px');
    fireEvent.doubleClick(comment);
    expect(screen.getByRole('table').style.getPropertyValue('--task-columns')).toContain('1fr) 85px');
});

test('auto-fit measures task comments and leaves the action buttons accessible', () => {
    const { container } = render(<TaskTable><tr>
        {Array.from({ length: 14 }, (_, i) => <td key={i}>{i}</td>)}
    </tr></TaskTable>);
    const cells = container.querySelectorAll('td');
    cells[9].getBoundingClientRect = () => ({ width: 333 });
    cells[13].getBoundingClientRect = () => ({ width: 52 });
    fireEvent.doubleClick(screen.getByRole('button', { name: 'Fit all columns' }));
    const tracks = screen.getByRole('table').style.getPropertyValue('--task-columns').split(' ');
    expect(tracks[9]).toBe('335px');
    expect(tracks[13]).toBe('65px');
});
