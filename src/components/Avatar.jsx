import React from 'react';
import { User } from 'lucide-react';

const MONOGRAM_COLORS = [
  '#E12D44',
  '#15803D',
  '#0E4587',
  '#D97706',
  '#7C3AED',
  '#0F766E',
  '#BE123C',
  '#4D7C0F',
];

function colorFromSeed(seed = '') {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  return MONOGRAM_COLORS[Math.abs(hash) % MONOGRAM_COLORS.length];
}

export function Avatar({ avatarId, name = '', size = 'md', className = '', dead = false }) {
  const sizes = {
    sm: 'avatar-sm',
    md: 'avatar-md',
    lg: 'avatar-lg',
    xl: 'avatar-xl',
  };

  const isImage =
    typeof avatarId === 'string' &&
    (avatarId.startsWith('data:image/') ||
      avatarId.startsWith('/') ||
      avatarId.startsWith('http'));

  if (isImage) {
    return (
      <span
        className={`avatar-badge ${sizes[size] || sizes.md} ${dead ? 'avatar-dead' : ''} ${className}`}
      >
        <img src={avatarId} alt={name || 'Avatar'} className="avatar-img" />
      </span>
    );
  }

  const initial = (name || '').trim().charAt(0).toUpperCase();
  const bg = colorFromSeed(name || avatarId || 'posada');

  return (
    <span
      className={`avatar-badge avatar-monogram ${sizes[size] || sizes.md} ${dead ? 'avatar-dead' : ''} ${className}`}
      style={{ backgroundColor: bg, borderColor: 'rgba(255,255,255,0.65)', color: '#ffffff' }}
    >
      {initial || <User size={18} strokeWidth={2.3} />}
    </span>
  );
}
