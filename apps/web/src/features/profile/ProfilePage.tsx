import { useState } from 'react';
import backpack from '../../../../../assets/sprites/fresher-backpack.png';
import coin from '../../../../../assets/sprites/xp-coin.png';
import CampusBanner from '../../components/CampusBanner';
import type { UserRole } from '../../components/Navbar';
import RetroCard from '../../components/RetroCard';
import AvatarPicker from './AvatarPicker';
import { getAvatarById, getStoredAvatarId, saveAvatarId } from './avatars';

interface ProfilePageProps {
  role: UserRole;
}

export default function ProfilePage({ role }: ProfilePageProps) {
  const [selectedAvatarId, setSelectedAvatarId] = useState<string>(() => getStoredAvatarId());
  const activeAvatar = getAvatarById(selectedAvatarId);

  const handleSelectAvatar = (nextAvatarId: string) => {
    setSelectedAvatarId(nextAvatarId);
    saveAvatarId(nextAvatarId);
  };

  return (
    <section>
      <CampusBanner icon={backpack} title="Explorer Profile">
        Keep track of the places you discover and the food spots you want to revisit.
      </CampusBanner>

      <RetroCard
        variant="primary"
        className="mb-6 flex flex-wrap items-center gap-4 sm:gap-6"
        aria-label="Active player profile badge"
      >
        <div className="flex h-20 w-20 shrink-0 items-center justify-center border-3 border-[var(--pixel)] bg-[var(--surface)] shadow-[3px_3px_var(--shadow)]">
          <img
            src={activeAvatar.src}
            alt={`${activeAvatar.name} avatar`}
            width={64}
            height={64}
            className="sprite h-16 w-16 object-contain"
            style={{ imageRendering: 'pixelated' }}
          />
        </div>

        <div className="min-w-0 flex-1 basis-48">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-ink">{activeAvatar.name}</h3>
            <span className="badge capitalize text-open-green">{role}</span>
          </div>
          <p className="mt-1.5 text-sm text-muted">{activeAvatar.tagline}</p>
        </div>
      </RetroCard>

      <p className="section-title">Player Avatar</p>
      <AvatarPicker selectedId={selectedAvatarId} onSelect={handleSelectAvatar} />

      <p className="section-title capitalize">{role}</p>
      <RetroCard className="flex flex-wrap items-center gap-5">
        <img className="sprite w-16" src={coin} alt="" />
        <div className="min-w-0 flex-1 basis-52">
          <h3 className="text-gold-xp">Quest XP</h3>
          <p className="mt-2 text-muted">Your first completed quest will show up here.</p>
        </div>
      </RetroCard>
    </section>
  );
}
