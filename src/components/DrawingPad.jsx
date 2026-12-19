import React, { useRef, useState, useEffect } from 'react';
import { Undo2, Trash2 } from 'lucide-react';

const COLORS = [
  { id: 'ink', hex: '#0F294A', label: 'Azul oscuro' },
  { id: 'red', hex: '#E12D44', label: 'Rojo' },
  { id: 'green', hex: '#15803D', label: 'Verde pino' },
  { id: 'gold', hex: '#F59E0B', label: 'Dorado' },
  { id: 'sky', hex: '#0284C7', label: 'Celeste' },
  { id: 'brown', hex: '#78350F', label: 'Café' },
];

export function DrawingPad({ onChange }) {
  const canvasRef = useRef(null);
  const strokesRef = useRef([]); // [{ color, width, points: [{x,y}] }]
  const currentStrokeRef = useRef(null);
  const [color, setColor] = useState(COLORS[0].hex);
  const [brushSize, setBrushSize] = useState(8);
  const [hasInk, setHasInk] = useState(false);

  const redraw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    strokesRef.current.forEach((stroke) => {
      if (stroke.points.length === 0) return;
      ctx.strokeStyle = stroke.color;
      ctx.fillStyle = stroke.color;
      ctx.lineWidth = stroke.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (stroke.points.length === 1) {
        ctx.beginPath();
        ctx.arc(stroke.points[0].x, stroke.points[0].y, stroke.width / 2, 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
      }
      ctx.stroke();
    });
  };

  useEffect(() => {
    redraw();
  }, []);

  const exportImage = () => {
    const canvas = canvasRef.current;
    if (!canvas || strokesRef.current.length === 0) {
      onChange?.('');
      return;
    }
    // Exportar a JPEG nítido de 640x480 (~16-24 KB) para verse grande en la TV
    onChange?.(canvas.toDataURL('image/jpeg', 0.82));
  };

  const getPoint = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    const stroke = { color, width: brushSize, points: [pt] };
    currentStrokeRef.current = stroke;
    strokesRef.current.push(stroke);
    setHasInk(true);
    redraw();
  };

  const handlePointerMove = (e) => {
    if (!currentStrokeRef.current) return;
    e.preventDefault();
    currentStrokeRef.current.points.push(getPoint(e));
    redraw();
  };

  const handlePointerUp = () => {
    if (!currentStrokeRef.current) return;
    currentStrokeRef.current = null;
    exportImage();
  };

  const handleUndo = () => {
    strokesRef.current.pop();
    setHasInk(strokesRef.current.length > 0);
    redraw();
    exportImage();
  };

  const handleClear = () => {
    strokesRef.current = [];
    setHasInk(false);
    redraw();
    onChange?.('');
  };

  return (
    <div className="draw-pad">
      <div className="draw-canvas-wrap">
        <canvas
          ref={canvasRef}
          width={640}
          height={480}
          className="draw-canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />
        {!hasInk && <span className="draw-placeholder">Dibuja aquí con tu dedo</span>}
      </div>

      <div className="draw-toolbar">
        <div className="draw-colors">
          {COLORS.map((c) => (
            <button
              type="button"
              key={c.id}
              aria-label={c.label}
              className={`color-swatch ${color === c.hex ? 'color-swatch-active' : ''}`}
              style={{ backgroundColor: c.hex }}
              onClick={() => setColor(c.hex)}
            />
          ))}
        </div>

        <div className="draw-tools-right">
          <button
            type="button"
            className={`brush-btn ${brushSize === 8 ? 'brush-active' : ''}`}
            onClick={() => setBrushSize(8)}
            title="Pincel fino"
          >
            <span className="brush-dot brush-sm" />
          </button>
          <button
            type="button"
            className={`brush-btn ${brushSize === 16 ? 'brush-active' : ''}`}
            onClick={() => setBrushSize(16)}
            title="Pincel grueso"
          >
            <span className="brush-dot brush-lg" />
          </button>
          <button
            type="button"
            className="btn-light-ghost btn-sm"
            onClick={handleUndo}
            disabled={!hasInk}
            title="Deshacer"
          >
            <Undo2 size={16} strokeWidth={2.3} />
          </button>
          <button
            type="button"
            className="btn-light-ghost btn-sm"
            onClick={handleClear}
            disabled={!hasInk}
            title="Limpiar"
          >
            <Trash2 size={16} strokeWidth={2.3} />
          </button>
        </div>
      </div>
    </div>
  );
}
