import { fireEvent, render, screen } from '@testing-library/react';
import ResizableWindow from './ResizableWindow';

test('resizes the centered window without losing edits, stops on release and resets', () => {
    render(<ResizableWindow className="example-window"><input defaultValue="Original" /></ResizableWindow>);
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'Unsaved' } });
    const grip = screen.getByRole('button', { name: 'Resize window' });
    const panel = screen.getByRole('dialog');
    expect(panel.classList.contains('example-window')).toBe(true);
    panel.getBoundingClientRect = () => ({ width: 1000, height: 600 });
    grip.setPointerCapture = jest.fn();
    function pointer(type, clientX, clientY, button = 0) {
        const event = new MouseEvent(type, { bubbles: true, clientX, clientY, button });
        Object.defineProperty(event, 'pointerId', { value: 1 });
        fireEvent(grip, event);
    }
    pointer('pointerdown', 500, 300, 2);
    expect(grip.setPointerCapture).not.toHaveBeenCalled();
    pointer('pointerdown', 500, 300);
    pointer('pointermove', 550, 275);
    expect(panel.style.width).toBe('1100px');
    expect(panel.style.height).toBe('550px');
    pointer('pointerup', 550, 275);
    pointer('pointermove', 560, 320);
    expect(panel.style.width).toBe('1100px');
    fireEvent.doubleClick(grip);
    expect(panel.style.width).toBe('');
    expect(panel.style.height).toBe('');
    expect(screen.getByRole('textbox').value).toBe('Unsaved');
});

test('moves only from the title bar, stays inside the overlay and recenters on double click', () => {
    render(<ResizableWindow className="example-window">
        <div className="example-nav-bar">
            <span>Title</span><input defaultValue="Search" /><button>Close</button>
        </div>
        <div>Table</div>
    </ResizableWindow>);
    const panel = screen.getByRole('dialog');
    const title = screen.getByText('Title');
    const bar = title.parentElement;
    bar.setPointerCapture = jest.fn();
    panel.getBoundingClientRect = () => ({ width: 600, height: 400 });
    panel.parentElement.getBoundingClientRect = () => ({ width: 1000, height: 700 });
    function pointer(element, type, clientX, clientY, button = 0) {
        const event = new MouseEvent(type, { bubbles: true, clientX, clientY, button });
        Object.defineProperty(event, 'pointerId', { value: 5 });
        fireEvent(element, event);
    }
    pointer(title, 'pointerdown', 50, 50, 2);
    for (const control of [screen.getByRole('textbox'), screen.getByText('Close'), screen.getByText('Table')]) {
        pointer(control, 'pointerdown', 50, 50);
    }
    expect(bar.setPointerCapture).not.toHaveBeenCalled();
    pointer(title, 'pointerdown', 50, 50);
    expect(bar.setPointerCapture).toHaveBeenCalledWith(5);
    pointer(bar, 'pointermove', 110, 85);
    expect(panel.style.left).toBe('60px');
    expect(panel.style.top).toBe('35px');
    pointer(bar, 'pointermove', -500, 800);
    expect(panel.style.left).toBe('-200px');
    expect(panel.style.top).toBe('150px');
    pointer(bar, 'pointerup', -500, 800);
    pointer(bar, 'pointermove', 50, 50);
    expect(panel.style.left).toBe('-200px');
    fireEvent.doubleClick(bar);
    expect(panel.style.left).toBe('0px');
    expect(panel.style.top).toBe('0px');
});
