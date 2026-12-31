/**
 * React bindings of the NGL molecule viewer, ported from react-ngl 0.2.3, which
 * is no longer maintained and pins an old development version of NGL. Only the
 * parts used by icosa are kept.
 *
 * MIT License
 * Copyright (c) 2020 Yuichi Inagaki
 */
import React from 'react';
import * as NGL from 'ngl';

import {
  applyCameraState,
  getCameraState,
  getDefaultCameraState,
  isCameraStateEqual
} from './camera-state';
import type {NGLCameraState} from './camera-state';

export {Position, Rotation} from './camera-state';
export type {NGLCameraState} from './camera-state';

/** A representation of a structure: its type and the parameters of NGL. */
export interface RepresentationDescriptor {
  type: NGL.StructureRepresentationType;
  params?: Parameters<NGL.StructureComponent['addRepresentation']>[1];
}

/** The stage, for {@link useStage}. */
const StageContext = React.createContext<NGL.Stage | undefined>(undefined);
/** The loaded structure, for {@link useComponent}. */
const ComponentContext = React.createContext<
  NGL.StructureComponent | undefined
>(undefined);

/** Returns the NGL stage of the surrounding {@link Stage}. */
export function useStage(): NGL.Stage {
  const stage = React.useContext(StageContext);
  if (!stage) {
    throw new Error('useStage can only be used in the children of <Stage>');
  }
  return stage;
}

/** Returns the NGL component of the surrounding {@link StructureComponent}. */
export function useComponent(): NGL.StructureComponent {
  const component = React.useContext(ComponentContext);
  if (!component) {
    throw new Error(
      'useComponent can only be used in the children of <StructureComponent>'
    );
  }
  return component;
}

/** Props for {@link Stage}. */
export interface StageProps {
  width: number | string;
  height: number | string;
  params?: Partial<NGL.StageParameters>;
  cameraState?: Partial<NGLCameraState>;
  /** An empty state means that the camera is at its default position. */
  onCameraMove?: (cameraState: Partial<NGLCameraState>) => void;
  children?: React.ReactNode;
}

/** Creates an NGL stage and synchronizes its camera with `cameraState`. */
export function Stage({
  width,
  height,
  params,
  cameraState,
  onCameraMove,
  children
}: StageProps) {
  const elementRef = React.useRef<HTMLDivElement>(null);
  const lastCameraStateRef = React.useRef<Partial<NGLCameraState>>(undefined);
  const [stage, setStage] = React.useState<NGL.Stage>();

  React.useEffect(() => {
    const element = elementRef.current!;
    const newStage = new NGL.Stage(element);
    setStage(newStage);
    return () => {
      newStage.dispose();
      element.replaceChildren();
    };
  }, []);

  React.useEffect(() => {
    if (!stage) {
      return;
    }
    // NGL may move the camera when a component is added or removed
    const restoreCamera = () => {
      setTimeout(() => {
        if (lastCameraStateRef.current) {
          applyCameraState(stage, lastCameraStateRef.current);
        }
      });
    };
    stage.signals.componentAdded.add(restoreCamera);
    stage.signals.componentRemoved.add(restoreCamera);
    return () => {
      stage.signals.componentAdded.remove(restoreCamera);
      stage.signals.componentRemoved.remove(restoreCamera);
    };
  }, [stage]);

  React.useEffect(() => {
    if (stage && params) {
      stage.setParameters(params);
    }
  }, [params, stage]);

  React.useEffect(() => {
    stage?.setSize(toCSSSize(width), toCSSSize(height));
  }, [height, stage, width]);

  React.useEffect(() => {
    if (stage && !isCameraStateEqual(cameraState, lastCameraStateRef.current)) {
      lastCameraStateRef.current = cameraState;
      if (cameraState) {
        applyCameraState(stage, cameraState);
      }
    }
  }, [cameraState, stage]);

  React.useEffect(() => {
    if (!stage || !onCameraMove) {
      return;
    }
    const handleCameraMove = () => {
      const current = getCameraState(stage);
      onCameraMove(
        isCameraStateEqual(current, getDefaultCameraState(stage)) ?
          {} : current
      );
    };
    stage.viewerControls.signals.changed.add(handleCameraMove);
    return () => {
      stage.viewerControls.signals.changed.remove(handleCameraMove);
    };
  }, [onCameraMove, stage]);

  return (
    <>
      <div ref={elementRef} style={{width, height}} />
      {stage ? (
        <StageContext.Provider value={stage}>{children}</StageContext.Provider>
      ) : null}
    </>
  );
}

/** Convert a size to CSS; a number is in pixels. */
function toCSSSize(size: number | string): string {
  return typeof size === 'number' ? `${size}px` : size;
}

/** Props for {@link StructureComponent}. */
export interface StructureComponentProps {
  /** Anything that NGL can load, such as `rcsb://6M0J`. */
  path: string;
  reprList?: RepresentationDescriptor[];
  children?: React.ReactNode;
}

/** Loads a structure and renders `children` once it is available. */
export function StructureComponent({
  path,
  reprList,
  children
}: StructureComponentProps) {
  const stage = useStage();
  const [component, setComponent] = React.useState<NGL.StructureComponent>();

  React.useEffect(() => {
    let isCurrent = true;
    let loaded: NGL.StructureComponent | undefined;
    stage.loadFile(path).then(
      newComponent => {
        if (!(newComponent instanceof NGL.StructureComponent)) {
          throw new TypeError(`${path} is not a structure`);
        }
        if (isCurrent) {
          loaded = newComponent;
          setComponent(newComponent);
        }
        else {
          stage.removeComponent(newComponent);
        }
      }
    ).catch(error => {
      // eslint-disable-next-line no-console
      console.error(`Unable to load ${path}`, error);
    });
    return () => {
      isCurrent = false;
      setComponent(undefined);
      if (loaded) {
        stage.removeComponent(loaded);
      }
    };
  }, [path, stage]);

  React.useEffect(() => {
    if (component && reprList) {
      component.removeAllRepresentations();
      for (const {type, params} of reprList) {
        component.addRepresentation(type, params);
      }
    }
  }, [component, reprList]);

  return component ? (
    <ComponentContext.Provider value={component}>
      {children}
    </ComponentContext.Provider>
  ) : null;
}
