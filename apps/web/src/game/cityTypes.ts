// Contract between the city (world.ts, which produces this data) and the game engine (Game.ts,
// which drives traffic, rides, crowds and seated students with it). Keep both sides in step.

/** Drivable road network. Nodes are junction/bend points on the road centre line; edges are straight
 *  two-way segments between them. Vehicles drive on the left (India), `laneOffset` metres from the centre. */
export interface RoadGraph {
  nodes: { id: number; x: number; z: number }[];
  edges: [number, number][];
  laneOffset: number;
}

/** A seat for an ambient student/person (classroom bench, canteen bench, waiting-hall bench...). */
export interface Seat {
  x: number; z: number;
  /** Direction the seated person faces, radians (0 = facing +z). */
  yaw: number;
  /** Seat height in metres (bench top), usually 0.45. */
  y?: number;
  /** Location id of the room (e.g. 'class_7b'); used for schedules (classes are full 8:00-14:00). */
  room: string;
  kind: 'class' | 'canteen' | 'bench' | 'waiting';
}

/** Auto-rickshaw stand: where autos wait and where rides start and end. `node` is the nearest road node. */
export interface Stand { id: string; name: string; x: number; z: number; yaw: number; node: number }

/** Pedestrian route (footpaths, lanes, school corridors). Walkers loop or ping-pong along it. */
export interface Walkway { points: [number, number][]; loop: boolean; zone: 'home' | 'school' | 'town'; busy?: number }

/** Where people stand around in a group (market crowd, station platform, temple steps, food street). */
export interface CrowdSpot { x: number; z: number; radius: number; count: number; zone: 'school' | 'town'; activity: 'chat' | 'shop' | 'wait' | 'pray' | 'eat' | 'play' }

/** A landmark with a postcard spot the player can film ("Palanpur Diaries" collectible). */
export interface Landmark { id: string; name: string; x: number; z: number }

export interface CityData {
  roads: RoadGraph;
  seats: Seat[];
  stands: Stand[];
  walkways: Walkway[];
  crowdSpots: CrowdSpot[];
  landmarks: Landmark[];
  /** Where the player's bicycle is parked at home. */
  bikeSpot: { x: number; z: number; yaw: number };
}

export const EMPTY_CITY: CityData = {
  roads: { nodes: [], edges: [], laneOffset: 1.8 },
  seats: [], stands: [], walkways: [], crowdSpots: [], landmarks: [],
  bikeSpot: { x: 6, z: 9, yaw: 0 },
};
