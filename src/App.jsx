import React, { useState } from 'react';
import { Tv, Smartphone, Sparkles } from 'lucide-react';
import { HostView } from './views/HostView';
import { PlayerView } from './views/PlayerView';

function getRoomFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return (params.get('room') || '').trim().toUpperCase();
}

export default function App() {
  const initialRoom = getRoomFromUrl();
  const [mode, setMode] = useState(initialRoom ? 'PLAYER' : 'HOME');

  const goHome = () => {
    if (window.location.search) {
      window.history.replaceState({}, '', window.location.pathname);
    }
    setMode('HOME');
  };

  if (mode === 'HOST') {
    return <HostView onBack={goHome} />;
  }

  if (mode === 'PLAYER') {
    return <PlayerView initialRoom={initialRoom} onBack={goHome} />;
  }

  return (
    <div className="home-shell">
      <div className="snow-layer" aria-hidden="true" />
      <div className="home-container">
        <div className="home-badge">
          <Sparkles size={16} /> Juego interactivo de Posada
        </div>
        <h1 className="home-title">
          🎄 El Taller <span>Saboteado</span>
        </h1>
        <p className="home-subtitle">
          Santa contra el Grinch en vivo. Conecta la pantalla principal a la TV y que todos entren
          desde su celular.
        </p>

        <div className="mode-grid">
          <button className="mode-card mode-tv glass-card" onClick={() => setMode('HOST')}>
            <div className="mode-icon">
              <Tv size={38} />
            </div>
            <h2>Pantalla Principal (TV)</h2>
            <p>Crea una sala, muestra el código QR y proyecta el juego para toda la posada.</p>
            <span className="mode-cta">Crear sala →</span>
          </button>

          <button className="mode-card mode-phone glass-card" onClick={() => setMode('PLAYER')}>
            <div className="mode-icon">
              <Smartphone size={38} />
            </div>
            <h2>Entrar desde Celular</h2>
            <p>Ingresa el código de 4 letras, recibe tu rol secreto y juega desde tu teléfono.</p>
            <span className="mode-cta">Unirme a una sala →</span>
          </button>
        </div>

        <div className="rules-strip glass-card">
          <div>
            <strong>1. Escriban regalos</strong>
            <span>Todos proponen un regalo gracioso. El Grinch puede esconder carbón.</span>
          </div>
          <div>
            <strong>2. Santa elige 3</strong>
            <span>El Santa de Turno sube 3 respuestas al trineo y salen en la TV.</span>
          </div>
          <div>
            <strong>3. ¡Reunión de emergencia!</strong>
            <span>Si explota el trineo, cualquiera puede convocar reunión para sacar al Grinch.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
