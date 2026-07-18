import { useState, useRef } from 'react';

export default function useDraggable() {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const hasDragged = useRef(false);

  const handlePointerDown = (e, dragHandleSelector) => {
    // Check if the target is within the allowed drag handles
    if (e.target.closest(dragHandleSelector)) {
      setIsDragging(true);
      hasDragged.current = false;
      dragStart.current = {
        x: e.clientX - position.x,
        y: e.clientY - position.y
      };
      
      if (e.target.setPointerCapture) {
        e.target.setPointerCapture(e.pointerId);
      }
    }
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    const newX = e.clientX - dragStart.current.x;
    const newY = e.clientY - dragStart.current.y;
    
    if (Math.abs(newX - position.x) > 3 || Math.abs(newY - position.y) > 3) {
      hasDragged.current = true;
    }
    setPosition({ x: newX, y: newY });
  };

  const handlePointerUp = (e) => {
    if (isDragging) {
      setIsDragging(false);
      if (e.target.releasePointerCapture) {
        try {
          e.target.releasePointerCapture(e.pointerId);
        } catch (err) {
          // Ignore if pointer capture was already released
        }
      }
    }
  };

  return {
    position,
    isDragging,
    hasDragged,
    handlers: {
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
      onPointerCancel: handlePointerUp,
    },
    onPointerDown: handlePointerDown
  };
}
