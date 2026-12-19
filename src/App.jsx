import React, { useState } from 'react';
import { Tv, Smartphone, ArrowRight, Gift, Vote, Bell } from 'lucide-react';
import { HostView } from './views/HostView';
import { PlayerView } from './views/PlayerView';
import {
  HangingOrnaments,
  FestiveBells,
  WinterLandscape,
  SantaCharacter,
  GrinchCharacter,
} from './components/FestiveArt';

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
      <HangingOrnaments />
      <WinterLandscape />

      <div className="home-container phase-enter">
        <FestiveBells />
        <div className="home-hero-row">
          <SantaCharacter size={126} className="home-mascot-left" />
          <div className="home-hero-center">
            <div className="home-script">Posada en Vivo</div>
            <h1 className="home-title">
              El Taller{' '}
              <span className="ribbon-banner">
                <span>Saboteado</span>
              </span>
            </h1>
          </div>
          <GrinchCharacter size={126} className="home-mascot-right" />
        </div>
        <p className="home-subtitle">
          Santa contra el Grinch en la misma sala. Proyecta la pantalla principal en la TV y que
          todos jueguen desde su celular.
        </p>

        <div className="mode-grid">
          <button className="mode-card mode-tv snow-card" onClick={() => setMode('HOST')}>
            <div className="mode-icon">
              <Tv size={30} strokeWidth={2.2} />
            </div>
            <h2>Pantalla Principal (TV)</h2>
            <p>Crea una sala, muestra el código QR y proyecta el juego para toda la posada.</p>
            <span className="mode-cta">
              Crear sala <ArrowRight size={17} strokeWidth={2.4} />
            </span>
          </button>

          <button className="mode-card mode-phone snow-card" onClick={() => setMode('PLAYER')}>
            <div className="mode-icon">
              <Smartphone size={30} strokeWidth={2.2} />
            </div>
            <h2>Entrar desde Celular</h2>
            <p>Ingresa el código de 4 letras, recibe tu rol secreto y participa desde tu teléfono.</p>
            <span className="mode-cta">
              Unirme ahora <ArrowRight size={17} strokeWidth={2.4} />
            </span>
          </button>
        </div>

        <div className="rules-strip snow-card">
          <div className="rule-step">
            <div className="rule-icon">
              <Gift size={18} strokeWidth={2.2} />
            </div>
            <div>
              <strong>Escriban regalos</strong>
              <span>Todos proponen un regalo gracioso. El Grinch decide si esconde carbón.</span>
            </div>
          </div>
          <div className="rule-step">
            <div className="rule-icon">
              <Vote size={18} strokeWidth={2.2} />
            </div>
            <div>
              <strong>Voten por Santa</strong>
              <span>Eligen en secreto al Santa de Turno, quien sube 3 regalos a la pantalla.</span>
            </div>
          </div>
          <div className="rule-step">
            <div className="rule-icon">
              <Bell size={18} strokeWidth={2.2} />
            </div>
            <div>
              <strong>Reunión de emergencia</strong>
              <span>Si explota el trineo, cualquiera puede convocar votación para sacar al Grinch.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
