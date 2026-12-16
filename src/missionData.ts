// Force Dispositions and the 5×5 primary-mission matrix for WH40K 11th edition.
//
// Single source of truth: src/data/missions.json, mirrored to the deployed site as
// /missions.json (see vite.config.ts) so 11th-missions.html reads the same file.
// Data: Chapter Approved 2026-27 Mission Deck + Warhammer Event Companion v1.4
// (9 December 2026 — 26 of 45 terrain layouts revised; Determined Acquisition rescored).

import missionPack from './data/missions.json';

export type ForceDisposition =
  | 'reconnaissance'
  | 'priority-assets'
  | 'disruption'
  | 'take-and-hold'
  | 'purge-the-foe';

export interface FDInfo {
  key: ForceDisposition;
  name: string;
  shortName: string;
  description: string;
  color: string;        // CSS color
  tagClass: string;     // CSS class suffix
  emoji: string;
}

export interface MissionInfo {
  name: string;
  image: string;
  back?: string;        // Rules/back page image
  objectives?: number;
  scoring: string[];
  /** Special action the mission grants, when it has one. */
  action?: string;
}

export interface MissionPackInfo {
  name: string;
  eventCompanion: string;
  updated: string;
  source: string;
  layoutNote: string;
  layoutUrl: string;
  vpCap: string;
}

export const MISSION_PACK: MissionPackInfo = missionPack.pack;

export const DISPOSITIONS: FDInfo[] = (
  Object.keys(missionPack.dispositions) as ForceDisposition[]
).map(key => ({ key, ...missionPack.dispositions[key] }));

// Matrix: missions[myFD][oppFD] = my mission
// So if I'm Recon vs Opp Purge, I get Reconnaissance→Purge mission
type MissionMatrix = Record<ForceDisposition, Record<ForceDisposition, MissionInfo>>;

export const MISSION_MATRIX = missionPack.missions as unknown as MissionMatrix;

// Lookup FD info by key
export function getFD(key: ForceDisposition): FDInfo {
  return DISPOSITIONS.find(d => d.key === key)!;
}

// Get the mission for a specific player given both players' FDs
export function getMission(fd: ForceDisposition, vsFd: ForceDisposition): MissionInfo {
  return MISSION_MATRIX[fd][vsFd];
}
