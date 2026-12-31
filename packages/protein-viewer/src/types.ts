import type {NGLCameraState, Position, Rotation} from './ngl';

/** Annotation for a residue within a structure */
export interface ResidueAnnot {
  /** Residue number */
  resno: number;
  /** Display label for the residue */
  label?: string;
  /** Tooltip description */
  desc?: string;
  /** Background color as string or numeric value */
  bgColor: string | number;
  /** Text color as string or numeric value */
  color: string | number;
}

/** Annotation tied to a position in the structure */
export interface PositionAnnot {
  /** Residue position */
  position: number;
  /** Display label for the position */
  label?: string;
  /** Tooltip description */
  desc?: string;
  /** Background color */
  bgColor: string | number;
  /** Text color */
  color: string | number;
}

/** Current camera state in NGL */
export type CameraState = Partial<NGLCameraState>;

/** Camera state to start with. Arrays allow it to come from a JSON file. */
export interface DefaultCameraState {
  /** Camera position vector, or its x, y and z */
  position?: Position | number[];
  /** Camera rotation quaternion, or its x, y, z and w */
  rotation?: Rotation | number[];
  /** Camera distance */
  distance?: number;
}

/** Definition of a structural view */
export interface View {
  /** Unique view name */
  name: string;
  /** RCSB PDB identifier */
  pdb: string;
  /** Optional label for UI */
  label?: string;
  /** Optional selection string */
  sele?: string;
  /** Offset to add to positions */
  positionOffset?: number;
  /** Default camera state for this view */
  defaultCameraState?: DefaultCameraState;
}

