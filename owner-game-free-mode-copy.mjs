// Verified, presentation-only wording for existing free online room modes.
// No mode, permission, settlement, randomization or account route is created here.
const modes={
  "roulette": {
    "standard": {
      "label": "Color prediction · 2",
      "flow": "Choose one color; compare independent revealed-color scores."
    }
  },
  "jackpot": {
    "standard": {
      "label": "Chest star challenge · 2",
      "flow": "Choose a chest; compare independently revealed star totals."
    }
  },
  "sun_moon": {
    "standard": {
      "label": "Celestial prediction · 2",
      "flow": "Pick a celestial symbol; compare independent scores."
    }
  },
  "tiger_pick": {
    "standard": {
      "label": "Trail prediction · 2",
      "flow": "Predict the lane marker; compare independent scores."
    }
  },
  "buffalo_charge": {
    "standard": {
      "label": "Obstacle avoidance · 2",
      "flow": "Choose a safe lane; compare independent scores."
    }
  },
  "burst_crystal": {
    "standard": {
      "label": "Charge and bank · 2",
      "flow": "Charge then bank before the hidden threshold; compare banked points."
    }
  },
  "draw_guess": {
    "standard": {
      "label": "Draw and guess · 2",
      "flow": "One draws, the other guesses the hidden prompt; correct answer completes the cooperative round."
    }
  },
  "snake_ladder": {
    "standard": {
      "label": "Exact-finish board · 2",
      "flow": "Shared turn-based dice board to square 36, with snakes and ladders."
    }
  },
  "lion_tiger": {
    "standard": {
      "label": "Card strength prediction · 2",
      "flow": "Predict Lion, Tiger or Tie from two independent strength draws; compare scores."
    }
  },
  "royal_battle": {
    "standard": {
      "label": "Four-house prediction · 2",
      "flow": "Predict a house from four strength draws; tied highest houses count as correct."
    }
  },
  "domino": {
    "standard": {
      "label": "Tile chain duel · 2",
      "flow": "Match tile ends; empty the hand or win on remaining pips when blocked."
    }
  },
  "jackaroo": {
    "standard": {
      "label": "Movement-card race · 2",
      "flow": "Choose a movement card and reach the exact finish before the other player."
    }
  },
  "color_cards": {
    "standard": {
      "label": "Color matching duel · 2",
      "flow": "Match color or number, draw when needed; first empty hand wins."
    }
  },
  "marble_race": {
    "standard": {
      "label": "Marble dice race · 2",
      "flow": "Roll and race to square 24 exactly."
    }
  },
  "trick_cards": {
    "standard": {
      "label": "Follow-suit duel · 2",
      "flow": "Follow lead suit when possible; win the most tricks."
    }
  },
  "ludo": {
    "classic2": {
      "label": "Classic · 2",
      "flow": "Race tokens home with legal dice turns. Quick, Classic and Master retain their separate engine rules."
    },
    "classic4": {
      "label": "Classic · 4",
      "flow": "Race tokens home with legal dice turns. Quick, Classic and Master retain their separate engine rules."
    },
    "quick2": {
      "label": "Quick · 2",
      "flow": "Race tokens home with legal dice turns. Quick, Classic and Master retain their separate engine rules."
    },
    "quick4": {
      "label": "Quick · 4",
      "flow": "Race tokens home with legal dice turns. Quick, Classic and Master retain their separate engine rules."
    },
    "master2": {
      "label": "Master · 2",
      "flow": "Race tokens home with legal dice turns. Quick, Classic and Master retain their separate engine rules."
    },
    "master4": {
      "label": "Master · 4",
      "flow": "Race tokens home with legal dice turns. Quick, Classic and Master retain their separate engine rules."
    }
  },
  "dragon_tiger": {
    "duel": {
      "label": "Duel · 2",
      "flow": "Lock a side or tie before the server reveals two distinct cards; score free points."
    },
    "table4": {
      "label": "Table · 4",
      "flow": "Lock a side or tie before the server reveals two distinct cards; score free points."
    },
    "table8": {
      "label": "Table · 8",
      "flow": "Lock a side or tie before the server reveals two distinct cards; score free points."
    }
  },
  "crash_rush": {
    "duel": {
      "label": "Duel · 2",
      "flow": "Shared flight. Stop in time using server receipt time; compare free points."
    },
    "table4": {
      "label": "Flight · 4",
      "flow": "Shared flight. Stop in time using server receipt time; compare free points."
    }
  },
  "pool": {
    "eightball": {
      "label": "8 Ball · 2",
      "flow": "Clear your ball group before the eight; fouls use ball-in-hand rules."
    }
  }
};
export function gameFreeModeCopy(game,key){
 if(typeof game!=='string'||typeof key!=='string'||!Object.hasOwn(modes,game)||!Object.hasOwn(modes[game],key))return null;
 return {...modes[game][key]};
}
