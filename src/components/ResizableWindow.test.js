import ColumnHeaders from './ColumnHeaders';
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

test('auto-fit grows and shrinks the dialog with its columns without changing its height', () => {
    render(<ResizableWindow className="example-window">
        <div className="window-body"><table>
            <thead><ColumnHeaders><th>Name</th><th>Comment</th></ColumnHeaders></thead>
            <tbody><tr><td>Example</td><td>Details</td></tr></tbody>
        </table></div>
    </ResizableWindow>);
    const panel = screen.getByRole('dialog');
    const body = panel.querySelector('.window-body');
    Object.defineProperty(panel, 'offsetWidth', { value: 800 });
    Object.defineProperty(body, 'clientWidth', { value: 779 });
    panel.getBoundingClientRect = () => ({ width: 800, height: 500 });
    fireEvent.keyDown(screen.getByRole('button', { name: 'Resize window' }), { key: 'ArrowDown' });
    const fit = screen.getByRole('button', { name: 'Fit all columns' });
    screen.getByText('Example').getBoundingClientRect = () => ({ width: 200 });
    for (const width of [900, 300]) {
        screen.getByText('Details').getBoundingClientRect = () => ({ width });
        fireEvent.doubleClick(fit);
        expect(panel.style.width).toBe((202 + width + 2 + 21) + 'px');
        expect(panel.style.height).toBe('520px');
    }
});

test('waits for loaded rows, fits once per opening and preserves manual changes', () => {
    const view = (ready, key) => <ResizableWindow key={key} className="example-window">
        <div className="window-body"><table>
            <thead><ColumnHeaders ready={ready}><th>Name</th><th>Details</th></ColumnHeaders></thead>
            <tbody>{ready && <tr><td>Example</td><td>Comment</td></tr>}</tbody>
        </table></div>
    </ResizableWindow>;
    const rect = jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
        return { width: this.tagName === 'TD' ? 350 : 100, height: 500 };
    });
    try {
        const { rerender } = render(view(false, 1));
        const panel = screen.getByRole('dialog');
        expect(panel.style.width).toBe('');
        rerender(view(true, 1));
        expect(panel.style.width).toBe('704px');
        const body = panel.querySelector('.window-body');
        expect(body.style.getPropertyValue('--list-tracks')).toBe('352px 352px');
        fireEvent.keyDown(screen.getByRole('separator', { name: 'Resize Name' }), { key: 'ArrowRight' });
        fireEvent.keyDown(screen.getByRole('button', { name: 'Resize window' }), { key: 'ArrowRight' });
        rerender(view(true, 1));
        expect(panel.style.width).toBe('120px');
        expect(body.style.getPropertyValue('--list-tracks')).toBe('362px 352px');
        rerender(view(true, 2));
        expect(screen.getByRole('dialog').style.width).toBe('704px');
    } finally {
        rect.mockRestore();
    }
});

test('reserves room for hidden editors and newly mounted controls, respecting manual size', () => {
    const view = (width, hidden = true) => <ResizableWindow className="example-window">
        <div className="window-body"><table>
            <thead><ColumnHeaders><th>Name</th></ColumnHeaders></thead>
            <tbody><tr><td>A</td></tr></tbody>
        </table></div>
        <div className={hidden ? 'example-win-footer-hidden' : 'example-win-footer'} data-width={width}>
            <input id="example-input" defaultValue="Unchanged" />
        </div>
        <div className="example-win-footer-hidden" data-width="500" />
    </ResizableWindow>;
    const rect = jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
        if (this.classList.contains('window-sizing-probe') && this.classList.contains('example-win-footer')) {
            return { width: Number(this.dataset.width), height: 50 };
        }
        return { width: 100, height: 400 };
    });
    try {
        const { rerender } = render(view(750));
        const panel = screen.getByRole('dialog');
        expect(panel.style.width).toBe('750px');
        expect(panel.querySelectorAll('.example-win-footer-hidden')).toHaveLength(2);
        expect(panel.querySelector('.window-sizing-probe')).toBeNull();
        rerender(view(920, false));
        expect(panel.style.width).toBe('920px');
        fireEvent.keyDown(screen.getByRole('button', { name: 'Resize window' }), { key: 'ArrowRight' });
        rerender(view(980, false));
        expect(panel.style.width).toBe('120px');
        fireEvent.doubleClick(screen.getByRole('button', { name: 'Fit all columns' }));
        expect(panel.style.width).toBe('980px');
        expect(document.getElementById('example-input').value).toBe('Unchanged');
    } finally {
        rect.mockRestore();
    }
});

test('new rows grow columns across split tables and respect a manually sized dialog', () => {
    const view = names => <ResizableWindow className="example-window">
        <div className="window-body">
            <table><thead><ColumnHeaders><th>Name</th><th>Details</th></ColumnHeaders></thead></table>
            <table><tbody>{names.map(name =>
                <tr key={name}><td>{name}</td><td>Info</td></tr>
            )}</tbody></table>
        </div>
    </ResizableWindow>;
    const rect = jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
        return { width: this.tagName === 'TD' ? this.textContent.length * 30 : 80, height: 400 };
    });
    try {
        const { rerender } = render(view([]));
        const panel = screen.getByRole('dialog');
        const tracks = () => panel.querySelector('.window-body').style.getPropertyValue('--list-tracks');
        rerender(view(['Alpha']));
        expect(tracks()).toBe('152px 122px');
        expect(panel.style.width).toBe('274px');
        fireEvent.keyDown(screen.getByRole('separator', { name: 'Resize Details' }), { key: 'ArrowRight' });
        fireEvent.keyDown(screen.getByRole('button', { name: 'Resize window' }), { key: 'ArrowRight' });
        const manualWidth = panel.style.width;
        const details = screen.getByRole('separator', { name: 'Resize Details' });
        fireEvent.keyDown(details, { key: 'ArrowLeft' });
        fireEvent.keyDown(details, { key: 'ArrowLeft' });
        rerender(view(['Alpha', 'Longer name', 'Beta']));
        expect(tracks()).toBe('332px 112px');
        expect(panel.style.width).toBe(manualWidth);
    } finally {
        rect.mockRestore();
    }
});
