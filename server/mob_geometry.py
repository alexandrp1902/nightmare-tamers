"""Ordinary humanoid geometry: original radius seven; 1.5x for approved
skeleton, zombie, imp, mirror/footballer, alien. T2 vampire bodies are capability-gated; other bosses and elites unchanged."""
BASE_MOB_RADIUS = 7.
LARGE_MOB_SCALE = 1.5
LARGE_MOB_THEMES = frozenset(('bone','zombie','skeleton','mirror','alien'))

def is_vampire_body(m):
    return not m.get('boss') and not m.get('ranged') and (m.get('theme')=='vampire' or m.get('elite') and m.get('theme') in ('bat','hand'))

def mob_body_scale(m):
    if m.get('vampire_body_ui') and is_vampire_body(m):
        return LARGE_MOB_SCALE
    return LARGE_MOB_SCALE if not m.get('boss') and not m.get('elite') and m.get('theme') in LARGE_MOB_THEMES else 1.

def mob_body_radius(m):
    return BASE_MOB_RADIUS * mob_body_scale(m)

def mob_hit_pad(m):
    return mob_body_radius(m) - BASE_MOB_RADIUS

def spawn_body_pad(room):
    # Reserve the largest eligible footprint before role is drawn.
    theme=room.get('dream',{}).get('theme')
    return BASE_MOB_RADIUS * (LARGE_MOB_SCALE-1) if theme in ('bone','mirror','alien') or theme=='bat' and room.get('vampire_body_ui') else 0.
