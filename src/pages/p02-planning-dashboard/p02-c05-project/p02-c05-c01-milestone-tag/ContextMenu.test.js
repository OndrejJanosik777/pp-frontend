import React, { useState } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import ContextMenu from './ContextMenu';

function Example() {
    const [position, setPosition] = useState(null);
    return <div onContextMenu={e => setPosition({ x: e.clientX, y: e.clientY })}>
        Target
        {position && <ContextMenu position={position} setPosition={setPosition}>
            <li>Action</li>
        </ContextMenu>}
    </div>;
}

test('positions at the pointer, stays visible near edges and dismisses on scroll or Escape', () => {
    const width = jest.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(800);
    const height = jest.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(600);
    const rect = jest.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 100, height: 70 });
    try {
        render(<Example />);
        const open = (clientX, clientY) => {
            fireEvent.contextMenu(screen.getByText('Target'), { clientX, clientY });
            return screen.getByRole('list').style;
        };
        expect(open(321, 234)).toMatchObject({ position: 'fixed', left: '321px', top: '234px' });
        expect(open(799, 599)).toMatchObject({ left: '700px', top: '530px' });
        fireEvent.scroll(document);
        expect(screen.queryByRole('list')).toBeNull();
        open(12, 10);
        fireEvent.keyDown(document, { key: 'Escape' });
        expect(screen.queryByRole('list')).toBeNull();
    } finally {
        width.mockRestore();
        height.mockRestore();
        rect.mockRestore();
    }
});
