"""Ordinary humanoid geometry: original radius seven; 1.5x for approved
skeleton, zombie, imp, mirror/footballer, alien. Bosses and elites unchanged."""
BASE_MOB_RADIUS = 7.
LARGE_MOB_SCALE = 1.5
LARGE_MOB_THEMES = frozenset(('bone','zombie','skeleton','mirror','alien'))

def mob_body_scale(m):
    return LARGE_MOB_SCALE if not m.get('boss') and not m.get('elite') and m.get('theme') in LARGE_MOB_THEMES else 1.

def mob_body_radius(m):
    return BASE_MOB_RADIUS * mob_body_scale(m)

def mob_hit_pad(m):
    return mob_body_radius(m) - BASE_MOB_RADIUS

def spawn_body_pad(room):
    # Reserve the largest eligible footprint before role is drawn.
    return BASE_MOB_RADIUS * (LARGE_MOB_SCALE-1) if room.get('dream',{}).get('theme') in ('bone','mirror','alien') else 0.
