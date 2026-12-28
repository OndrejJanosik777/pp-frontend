import { fireEvent, render } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import dashboard from '../../../app/features/dashboardSlice';
import Timeline from './index';

function pointer(target, type, clientX, button = 0) {
    const event = new MouseEvent(type, { bubbles: true, clientX, button });
    Object.defineProperty(event, 'pointerId', { value: 1 });
    fireEvent(target, event);
}

function setup() {
    const store = configureStore({ reducer: { dashboard } });
    const { container } = render(<Provider store={store}><Timeline /></Provider>);
    const area = container.querySelector('.p02-timeline-pan');
    area.setPointerCapture = jest.fn();
    const initial = store.getState().dashboard.dateOffset;
    return { area, shift: () => store.getState().dashboard.dateOffset - initial };
}

test('pans in both directions without accumulating rounding errors and stops on release', () => {
    const { area, shift } = setup();
    pointer(area.firstChild, 'pointerdown', 100);
    expect(area.setPointerCapture).toHaveBeenCalledWith(1);
    pointer(area, 'pointermove', 97);
    expect(shift()).toBe(0);
    pointer(area, 'pointermove', 68);
    expect(shift()).toBe(2);
    pointer(area, 'pointermove', 52);
    expect(shift()).toBe(3);
    pointer(area, 'pointermove', 116);
    expect(shift()).toBe(-1);
    pointer(area, 'pointerup', 116);
    pointer(area, 'pointermove', 200);
    expect(shift()).toBe(-1);
});

test('ignores right clicks, milestone buttons and task drags, and stops on cancellation', () => {
    const { area, shift } = setup();
    pointer(area, 'pointerdown', 100, 2);
    for (const tag of ['button', 'div']) {
        const child = document.createElement(tag);
        if (tag === 'div') child.className = 'p02-c05-c01-task-tag';
        area.appendChild(child);
        pointer(child, 'pointerdown', 100);
    }
    expect(area.setPointerCapture).not.toHaveBeenCalled();
    pointer(area, 'pointerdown', 100);
    pointer(area, 'pointercancel', 100);
    pointer(area, 'pointermove', 200);
    expect(shift()).toBe(0);
});

test('the compact timeline shows the available days and pans by a day', () => {
    const store = configureStore({ reducer: { dashboard } });
    store.dispatch({ type: 'dashboard/set_displayedDays', payload: 16 });
    const { container } = render(<Provider store={store}><Timeline mobile /></Provider>);
    const grid = container.querySelector('.mobile-calendar');
    expect(grid.querySelectorAll('span')).toHaveLength(16);
    const before = grid.querySelector('strong').textContent;
    grid.setPointerCapture = jest.fn();
    pointer(grid, 'pointerdown', 100);
    pointer(grid, 'pointermove', 84);
    pointer(grid, 'pointerup', 84);
    expect(grid.querySelector('strong').textContent).not.toBe(before);
});
