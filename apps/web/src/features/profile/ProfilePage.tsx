import { useState } from 'react';
import backpack from '../../../../../assets/sprites/fresher-backpack.png';
import coin from '../../../../../assets/sprites/xp-coin.png';
import CampusBanner from '../../components/CampusBanner';
import type { UserRole } from '../../components/Navbar';
import RetroCard from '../../components/RetroCard';
import AvatarPicker, {
  AVATAR_STORAGE_KEY,
  avatarById,
  loadAvatarId,
} from './AvatarPicker';

interface ProfilePageProps {
  role: UserRole;
}

export default function ProfilePage({ role }: ProfilePageProps) {
  const [avatarId, setAvatarId] = useState(loadAvatarId);

  const selectAvatar = (id: string) => {
    setAvatarId(id);
    try {
      window.localStorage.setItem(AVATAR_STORAGE_KEY, id);
    } catch {
      // Storage can be blocked; the choice still applies for this session.
    }
  };

  const avatar = avatarById(avatarId);

  return (
    <section>
      <CampusBanner icon={backpack} title="Explorer Profile">
        Keep track of the places you discover and the food spots you want to revisit.
      </CampusBanner>
      <p className="section-title capitalize">{role}</p>
      <RetroCard className="flex flex-wrap items-center gap-5">
        <img
          className="sprite h-16 w-16 rounded border-2 border-[var(--pixel)] bg-[var(--card)] p-1"
          src={avatar.src}
          alt={`${avatar.name} avatar`}
          style={{ imageRendering: 'pixelated' }}
        />
        <img className="sprite w-10" src={coin} alt="" />
        <div className="min-w-0 flex-1 basis-52">
          <h3 className="text-gold-xp">Quest XP</h3>
          <p className="mt-2 text-muted">
            Your first completed quest will show up here.
          </p>
        </div>
        <span className="badge text-gold-xp">{avatar.name}</span>
      </RetroCard>
      <div className="mt-5">
        <AvatarPicker value={avatarId} onChange={selectAvatar} />
      </div>
    </section>
  );
}
