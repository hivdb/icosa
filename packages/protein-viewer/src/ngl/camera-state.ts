import {Quaternion, Vector3} from 'ngl';
import type {Stage} from 'ngl';

export {Vector3 as Position, Quaternion as Rotation};

/** Where the camera is. */
export interface NGLCameraState {
  /** Point the camera looks at, negated. */
  position: Vector3;
  /** Rotation of the scene around that point. */
  rotation: Quaternion;
  /** Distance from that point; a negative number. */
  distance: number;
}

/** The scene as it is in the structure file. */
const DEFAULT_ROTATION = new Quaternion(0, 0, 0, 1);

/** Returns the current state of the camera. */
export function getCameraState(stage: Stage): NGLCameraState {
  const {position, rotation} = stage.viewerControls;
  return {position, rotation, distance: stage.viewer.camera.position.z};
}

/** Returns the state in which the camera shows the whole scene. */
export function getDefaultCameraState(stage: Stage): NGLCameraState {
  return {
    position: stage.getCenter().negate(),
    rotation: DEFAULT_ROTATION,
    distance: stage.getZoom()
  };
}

/** Moves the camera. Missing fields are set to their defaults. */
export function applyCameraState(
  stage: Stage,
  cameraState: Partial<NGLCameraState>
): void {
  const {viewer, signals} = stage.viewerControls;
  const previous = getCameraState(stage);
  const defaults = getDefaultCameraState(stage);
  let isChanged = false;

  const position = cameraState.position || defaults.position;
  if (!position.equals(previous.position)) {
    viewer.translationGroup.position.copy(position);
    isChanged = true;
  }

  const rotation = cameraState.rotation || defaults.rotation;
  if (!rotation.equals(previous.rotation)) {
    viewer.rotationGroup.setRotationFromQuaternion(rotation);
    isChanged = true;
  }

  const distance = cameraState.distance || defaults.distance;
  if (distance !== previous.distance) {
    viewer.camera.position.z = Math.min(-1, distance);
    viewer.updateZoom();
    isChanged = true;
  }

  if (isChanged) {
    viewer.requestRender();
    signals.changed.dispatch();
  }
}

/** Tells if two states are the same; a missing field only equals itself. */
export function isCameraStateEqual(
  a: Partial<NGLCameraState> | undefined,
  b: Partial<NGLCameraState> | undefined
): boolean {
  if (a === undefined || b === undefined) {
    return a === b;
  }
  const isPositionEqual = a.position && b.position ?
    a.position.equals(b.position) : a.position === b.position;
  const isRotationEqual = a.rotation && b.rotation ?
    a.rotation.equals(b.rotation) : a.rotation === b.rotation;
  return isPositionEqual && isRotationEqual && a.distance === b.distance;
}
