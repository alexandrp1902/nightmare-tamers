from pathlib import Path
import json
CONFIG=json.loads(Path(__file__).with_name('difficulty-candidate-v1.json').read_text(encoding='utf-8'))
def tier_override(dream):
    return CONFIG['tier'] if CONFIG['enabled'] and dream==CONFIG['dream'] else {}
def slots_from_start():
    return bool(CONFIG['slotsFromStart'])
def equip_new_starter():
    return bool(CONFIG['enabled'] and CONFIG['equipNewStarterTwig'])
