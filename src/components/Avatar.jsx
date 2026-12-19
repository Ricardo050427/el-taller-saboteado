import React from 'react';
import { AVATARS } from '../data/gameData';

export function Avatar({ avatarId, size = 'md', className = '', dead = false }) {
  const item = AVATARS.find((a) => a.id === avatarId) || AVATARS[0];
  const sizes = {
    sm: 'avatar-sm',
    md: 'avatar-md',
    lg: 'avatar-lg',
    xl: 'avatar-xl',
  };

  return (
    <span className={`avatar-badge ${sizes[size] || sizes.md} ${dead ? 'avatar-dead' : ''} ${className}`}>
      {item.type === 'image' ? (
        <img src={item.value} alt={item.label} className="avatar-img" />
      ) : (
        <span role="img" aria-label={item.label}>
          {item.value}
        </span>
      )}
    </span>
  );
}
