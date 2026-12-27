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
