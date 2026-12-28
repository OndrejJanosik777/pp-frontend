import { fireEvent, render, screen } from '@testing-library/react';
import ColumnHeaders from './ColumnHeaders';

function setup() {
    const filter = jest.fn();
    const { container } = render(<div>
        <table><thead><tr className="column-groups"><th>Project</th><th>Tasks</th></tr></thead></table>
        <table><thead><ColumnHeaders groups={[2, 1]} labels={['id', 'name', 'task']}>
            <th>id</th><th><button onClick={filter}>Filter</button></th><th>task</th>
        </ColumnHeaders></thead>
        <tbody><tr><td>1</td><td>Project</td><td>Task</td></tr></tbody></table>
    </div>);
    const handles = screen.getAllByRole('separator');
    handles.forEach((handle, i) => {
        handle.setPointerCapture = jest.fn();
        handle.parentElement.getBoundingClientRect = () => ({ width: [50, 100, 150][i] });
    });
    return { handles, list: container.firstChild, filter };
}

function pointer(handle, type, clientX, button = 0) {
    const event = new MouseEvent(type, { bubbles: true, clientX, button });
    Object.defineProperty(event, 'pointerId', { value: 1 });
    fireEvent(handle, event);
}

test('resizes grouped columns without triggering the filter and restores the layout', () => {
    const { handles, list, filter } = setup();
    const grip = handles[1];
    pointer(grip, 'pointerdown', 100);
    pointer(grip, 'pointermove', 140);
    pointer(grip, 'pointerup', 140);
    pointer(grip, 'pointermove', 170);
    expect(list.style.getPropertyValue('--list-tracks')).toBe('50px 140px 150px');
    expect(list.style.getPropertyValue('--group-tracks')).toBe('190px 150px');
    expect(list.style.getPropertyValue('--list-width')).toBe('340px');
    fireEvent.keyDown(handles[2], { key: 'ArrowLeft' });
    fireEvent.doubleClick(grip);
    expect(list.style.getPropertyValue('--list-tracks')).toBe('50px 100px 140px');
    fireEvent.doubleClick(handles[2]);
    expect(list.hasAttribute('data-column-widths')).toBe(false);
    expect(filter).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Filter'));
    expect(filter).toHaveBeenCalledTimes(1);
});

test('ignores right clicks, limits shrinking and stops on cancellation', () => {
    const { handles, list } = setup();
    pointer(handles[0], 'pointerdown', 100, 2);
    expect(handles[0].setPointerCapture).not.toHaveBeenCalled();
    pointer(handles[0], 'pointerdown', 100);
    pointer(handles[0], 'pointermove', 10);
    pointer(handles[0], 'pointercancel', 10);
    pointer(handles[0], 'pointermove', 130);
    expect(list.style.getPropertyValue('--list-tracks')).toBe('24px 100px 150px');
});

test('double click fits all columns to the widest cells and group headings', () => {
    const { list, handles, filter } = setup();
    const button = screen.getByRole('button', { name: 'Fit all columns' });
    const cells = list.querySelectorAll('td');
    cells[1].getBoundingClientRect = () => ({ width: 185.2 });
    list.querySelector('.column-groups').cells[1].getBoundingClientRect = () => ({ width: 190 });
    fireEvent.click(button);
    expect(list.hasAttribute('data-column-widths')).toBe(false);
    fireEvent.doubleClick(button);
    expect(list.style.getPropertyValue('--list-tracks')).toBe('58px 188px 190px');
    expect(list.style.getPropertyValue('--group-tracks')).toBe('246px 190px');
    expect(list.classList.contains('measuring-columns')).toBe(false);
    expect(filter).not.toHaveBeenCalled();
    fireEvent.doubleClick(handles[1]);
    expect(list.style.getPropertyValue('--list-tracks')).toBe('58px 100px 190px');
    cells[1].getBoundingClientRect = () => ({ width: 50 });
    fireEvent.keyDown(button, { key: 'Enter' });
    expect(list.style.getPropertyValue('--list-tracks')).toBe('58px 108px 190px');
});
