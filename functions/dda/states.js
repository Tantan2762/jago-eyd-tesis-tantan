'use strict';

// ============================================================
// states.js — Shared constants & helpers untuk DDA Q-Learning
// Sesuai 1:1 dengan script Google Colab
// ============================================================

const MASTERY_LEVELS    = ['Low_M', 'Medium_M', 'High_M'];
const DIFFICULTY_LEVELS = ['Easy_D', 'Normal_D', 'Hard_D'];
const FLOW_INDICATORS   = ['Anxiety_Zone', 'Bored_Zone', 'In_Flow_Zone'];
const ACTIONS           = ['Increase_Difficulty', 'Decrease_Difficulty', 'Maintain_Difficulty'];

// Generate 27 states (mastery x difficulty x flow) — sama dengan Python itertools.product
const ALL_STATES = [];
for (const m of MASTERY_LEVELS) {
  for (const d of DIFFICULTY_LEVELS) {
    for (const f of FLOW_INDICATORS) {
      ALL_STATES.push(`${m}-${d}-${f}`);
    }
  }
}

const STATE_TO_IDX  = {};
const IDX_TO_STATE  = {};
const ACTION_TO_IDX = {};
const IDX_TO_ACTION = {};

ALL_STATES.forEach((s, i) => { STATE_TO_IDX[s] = i; IDX_TO_STATE[i] = s; });
ACTIONS.forEach((a, i)    => { ACTION_TO_IDX[a] = i; IDX_TO_ACTION[i] = a; });

// Tabel probabilistik flow (sama persis dengan Python FLOW_PROB_TABLE)
// Key: 'Mastery-Difficulty', Value: { 1: {...}, 0: {...} }  (1=benar, 0=salah)
const FLOW_PROB_TABLE = {
  'Low_M-Easy_D':      { 1: { In_Flow_Zone: 0.75, Anxiety_Zone: 0.10, Bored_Zone: 0.15 },
                          0: { In_Flow_Zone: 0.30, Anxiety_Zone: 0.60, Bored_Zone: 0.10 } },
  'Low_M-Normal_D':    { 1: { In_Flow_Zone: 0.40, Anxiety_Zone: 0.50, Bored_Zone: 0.10 },
                          0: { In_Flow_Zone: 0.10, Anxiety_Zone: 0.85, Bored_Zone: 0.05 } },
  'Low_M-Hard_D':      { 1: { In_Flow_Zone: 0.20, Anxiety_Zone: 0.75, Bored_Zone: 0.05 },
                          0: { In_Flow_Zone: 0.05, Anxiety_Zone: 0.90, Bored_Zone: 0.05 } },
  'Medium_M-Easy_D':   { 1: { In_Flow_Zone: 0.30, Anxiety_Zone: 0.05, Bored_Zone: 0.65 },
                          0: { In_Flow_Zone: 0.40, Anxiety_Zone: 0.40, Bored_Zone: 0.20 } },
  'Medium_M-Normal_D': { 1: { In_Flow_Zone: 0.85, Anxiety_Zone: 0.05, Bored_Zone: 0.10 },
                          0: { In_Flow_Zone: 0.50, Anxiety_Zone: 0.40, Bored_Zone: 0.10 } },
  'Medium_M-Hard_D':   { 1: { In_Flow_Zone: 0.60, Anxiety_Zone: 0.30, Bored_Zone: 0.10 },
                          0: { In_Flow_Zone: 0.20, Anxiety_Zone: 0.70, Bored_Zone: 0.10 } },
  'High_M-Easy_D':     { 1: { In_Flow_Zone: 0.10, Anxiety_Zone: 0.00, Bored_Zone: 0.90 },
                          0: { In_Flow_Zone: 0.20, Anxiety_Zone: 0.10, Bored_Zone: 0.70 } },
  'High_M-Normal_D':   { 1: { In_Flow_Zone: 0.40, Anxiety_Zone: 0.00, Bored_Zone: 0.60 },
                          0: { In_Flow_Zone: 0.40, Anxiety_Zone: 0.40, Bored_Zone: 0.20 } },
  'High_M-Hard_D':     { 1: { In_Flow_Zone: 0.90, Anxiety_Zone: 0.05, Bored_Zone: 0.05 },
                          0: { In_Flow_Zone: 0.40, Anxiety_Zone: 0.55, Bored_Zone: 0.05 } },
};

const DIFFICULTY_MAP = { mudah: 'Easy_D', sedang: 'Normal_D', sukar: 'Hard_D' };

// Hyperparameter Q-Learning (sama dengan Colab)
const ALPHA    = 0.1;
const GAMMA    = 0.9;
const P_LEARN  = 0.10;
const P_FORGET = 0.05;

module.exports = {
  MASTERY_LEVELS, DIFFICULTY_LEVELS, FLOW_INDICATORS, ACTIONS,
  ALL_STATES, STATE_TO_IDX, IDX_TO_STATE, ACTION_TO_IDX, IDX_TO_ACTION,
  FLOW_PROB_TABLE, DIFFICULTY_MAP, ALPHA, GAMMA, P_LEARN, P_FORGET,
};
