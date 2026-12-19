import { useState } from 'react';
import coin from '../../../../../assets/sprites/xp-coin.png';
import CampusBanner from '../../components/CampusBanner';
import type { UserRole } from '../../components/Navbar';
import RetroCard from '../../components/RetroCard';
import AvatarPicker from './AvatarPicker';
import { getAvatarById, readSavedAvatarId, saveAvatarId } from './avatars';

interface ProfilePageProps {
  role: UserRole;
}

export default function ProfilePage({ role }: ProfilePageProps) {
  const [avatarId, setAvatarId] = useState<string>(() => readSavedAvatarId());
  const activeAvatar = getAvatarById(avatarId);

  function handleSelectAvatar(nextId: string) {
    setAvatarId(nextId);
    saveAvatarId(nextId);
  }

  return (
    <section>
      <CampusBanner icon={activeAvatar.src} title="Explorer Profile">
        Keep track of the places you discover and the food spots you want to revisit.
      </CampusBanner>

      <RetroCard
        variant="primary"
        className="mb-6 flex flex-wrap items-center justify-between gap-4"
        aria-label="Active explorer badge"
      >
        <div className="flex items-center gap-4">
          <div className="grid h-16 w-16 shrink-0 place-items-center border-3 border-[var(--pixel)] bg-[var(--surface)]">
            <img
              className="sprite h-12 w-12"
              src={activeAvatar.src}
              alt={activeAvatar.label}
              width={16}
              height={16}
            />
          </div>
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-wide text-muted">Active Avatar</p>
            <h3 className="mt-1 text-xs sm:text-sm" data-testid="active-avatar-label">
              {activeAvatar.label}
            </h3>
            <p className="mt-1 text-sm text-muted capitalize">
              Role: {role} - {activeAvatar.tagline}
            </p>
          </div>
        </div>
        <span className="badge text-open-green">READY FOR QUESTS</span>
      </RetroCard>

      <AvatarPicker selectedId={avatarId} onSelect={handleSelectAvatar} />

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
