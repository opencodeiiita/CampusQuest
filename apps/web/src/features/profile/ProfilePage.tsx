import { useState } from 'react';
import coin from '../../../../../assets/sprites/xp-coin.png';
import CampusBanner from '../../components/CampusBanner';
import type { UserRole } from '../../components/Navbar';
import RetroCard from '../../components/RetroCard';
import AvatarPicker, {
  getAvatarById,
  loadStoredAvatarId,
  saveStoredAvatarId,
} from './AvatarPicker';

interface ProfilePageProps {
  role: UserRole;
}

export default function ProfilePage({ role }: ProfilePageProps) {
  const [avatarId, setAvatarId] = useState<string>(() => loadStoredAvatarId());
  const activeAvatar = getAvatarById(avatarId);

  const handleSelectAvatar = (nextId: string) => {
    setAvatarId(nextId);
    saveStoredAvatarId(nextId);
  };

  return (
    <section>
      <CampusBanner icon={activeAvatar.src} title="Explorer Profile">
        Keep track of the places you discover and the food spots you want to revisit.
      </CampusBanner>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="section-title mb-0 capitalize">{role}</p>
        <div className="inline-flex items-center gap-2 rounded-md border-2 border-pixel bg-card px-3 py-1.5">
          <img
            src={activeAvatar.src}
            alt=""
            width={24}
            height={24}
            style={{ imageRendering: 'pixelated' }}
            className="sprite size-6"
          />
          <span className="text-xs font-bold text-ink">{activeAvatar.name}</span>
        </div>
      </div>
      <RetroCard className="flex flex-wrap items-center gap-5">
        <img className="sprite w-16" src={coin} alt="" />
        <div className="min-w-0 flex-1 basis-52">
          <h3 className="text-gold-xp">Quest XP</h3>
          <p className="mt-2 text-muted">Your first completed quest will show up here.</p>
        </div>
      </RetroCard>
      <AvatarPicker selectedId={avatarId} onSelect={handleSelectAvatar} />
    </section>
  );
}
