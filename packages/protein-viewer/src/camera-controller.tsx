import React, {useCallback, useEffect, useMemo} from 'react';
import {useStage, useComponent, Position, Rotation} from './ngl';

import Select, { SelectOption } from '@hivdb/ui/select';
import Button from '@hivdb/ui/button';
import {makeDownload} from '@hivdb/files/download';
import useMounted from '@hivdb/hooks/use-mounted';

import type {CameraState, DefaultCameraState, View} from './types';
import style from './style.module.scss';

/** Props for {@link CameraController} */
interface CameraControllerProps {
  /** PDB identifier */
  pdb: string;
  /** Selection string limiting the view */
  sele?: string;
  /** Whether to display camera control sliders */
  verbose?: boolean;
  /** Current view name */
  currentViewName: string;
  /** Available structural views */
  views: View[];
  /** Callback to select a different view */
  setView: (view: View) => void;
  /** Current camera state */
  cameraState?: CameraState;
  /** Default camera state for reset */
  defaultCameraState?: DefaultCameraState;
  /** Update callback for camera state */
  setCameraState: (state: CameraState) => void;
}

const POSITION_AXES = ['x', 'y', 'z'] as const;
const ROTATION_AXES = ['x', 'y', 'z', 'w'] as const;

/** Read the number of a slider. */
function getNumber(event: React.ChangeEvent<HTMLInputElement>): number {
  return Number.parseFloat(event.currentTarget.value);
}

/**
 * Controller rendering camera options and interactive sliders to manipulate
 * NGL viewer state.
 *
 * @param props - {@link CameraControllerProps}
 * @returns Control panel React component.
 */
export default function CameraController({
  pdb,
  sele,
  verbose,
  currentViewName,
  views,
  setView,
  cameraState,
  defaultCameraState,
  setCameraState
}: CameraControllerProps) {
  const stage = useStage();
  const component = useComponent();
  const mounted = useMounted();
  const initPosition = useMemo(
    () => {
      const defaultPosition = defaultCameraState?.position;
      if (Array.isArray(defaultPosition)) {
        return new Position(...defaultPosition);
      }
      else if (defaultPosition) {
        return defaultPosition;
      }
      return component.getCenter(sele).multiplyScalar(-1);
    },
    [defaultCameraState?.position, component, sele]
  );
  const initRotation = useMemo(
    () => {
      const defaultRotation = defaultCameraState?.rotation;
      if (Array.isArray(defaultRotation)) {
        return new Rotation(...defaultRotation);
      }
      else if (defaultRotation) {
        return defaultRotation;
      }
      return new Rotation(0, 0, 0, 1);
    },
    [defaultCameraState?.rotation]
  );
  const initDistance = useMemo(
    () => defaultCameraState?.distance || component.getZoom(sele),
    [defaultCameraState?.distance, component, sele]
  );
  const positionBox = useMemo(
    () => {
      const {min, max} = component.getBox(sele);
      return {
        min: max.multiplyScalar(-1),
        max: min.multiplyScalar(-1)
      };
    },
    [component, sele]
  );

  const handleReset = useCallback(
    () => setCameraState({
      position: initPosition.clone(),
      rotation: initRotation.clone(),
      distance: initDistance
    }),
    [initPosition, initRotation, initDistance, setCameraState]
  );

  const handleChangePosition = useCallback(
    (axis: typeof POSITION_AXES[number], value: number) => {
      const position = cameraState!.position!.clone();
      position[axis] = value;
      setCameraState({...cameraState, position});
    },
    [cameraState, setCameraState]
  );

  const handleChangeRotation = useCallback(
    (axis: typeof ROTATION_AXES[number], value: number) => {
      const rotation = cameraState!.rotation!.clone();
      rotation[axis] = value;
      setCameraState({...cameraState, rotation});
    },
    [cameraState, setCameraState]
  );

  const handleChangeDistance = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => (
      setCameraState({...cameraState, distance: getNumber(event)})
    ),
    [cameraState, setCameraState]
  );

  const handleSelectView = useCallback(
    (value: SelectOption | null) => {
      if (value) {
        setView(views.find(({name}) => name === value.value) as View);
      }
    },
    [views, setView]
  );

  const handleDownload = useCallback(
    async () => {
      const blob = await stage.viewer.getImage(false) as Blob;
      if (mounted()) {
        void makeDownload(`${pdb}.png`, 'image/png', blob, true);
      }
    },
    [pdb, mounted, stage]
  );

  const viewOptions = useMemo(
    () => views.map(({name, label}) => ({
      value: name,
      label: label || name
    })),
    [views]
  );

  const curViewOption = useMemo(
    () => viewOptions.find(({value}) => value === currentViewName),
    [viewOptions, currentViewName]
  );

  useEffect(
    () => {
      handleReset();
    },
    [handleReset]
  );

  const {position, rotation} = cameraState ?? {};

  return React.useMemo(
    () => <>
      <div className={style['camera-options']}>
        {viewOptions.length > 1 ?
          <Select
           classNamePrefix="view-select"
           className={style['view-select']}
           options={viewOptions}
           name="view"
           value={curViewOption}
           onChange={handleSelectView} /> :
          <label className={style['view-select']}>
            {viewOptions[0].label}:
          </label>}
        <Button onClick={handleDownload} btnStyle="primary">
          Save image
        </Button>
        <Button onClick={handleReset} btnStyle="default">
          Reset camera
        </Button>
      </div>
      {verbose ? <>
        {position ?
          <ul className={style['camera-controll']}>
            {POSITION_AXES.map(axis => (
              <li key={`position-axis-input_${axis}`}>
                <label htmlFor={`position-axis-input_${axis}`}>
                  <strong>P{axis}</strong>
                  : {position[axis].toFixed(1)}
                </label>
                <input
                 name={`position-axis-input_${axis}`}
                 type="range"
                 value={position[axis]}
                 step="0.1"
                 min={positionBox.min[axis]}
                 max={positionBox.max[axis]}
                 onChange={evt => handleChangePosition(axis, getNumber(evt))} />
              </li>
            ))}
          </ul> : null}
        {rotation ?
          <ul className={style['camera-controll']}>
            {ROTATION_AXES.map(axis => (
              <li key={`rotation-axis-input_${axis}`}>
                <label htmlFor={`rotation-axis-input_${axis}`}>
                  <strong>R{axis}</strong>
                  : {rotation[axis].toFixed(4)}
                </label>
                <input
                 name={`rotation-axis-input_${axis}`}
                 type="range"
                 value={rotation[axis]}
                 step="0.01"
                 min="-1"
                 max="1"
                 onChange={evt => handleChangeRotation(axis, getNumber(evt))} />
              </li>
            ))}
          </ul> : null}
        {cameraState?.distance !== undefined ?
          <ul className={style['camera-controll']}>
            <li key={`distance-axis-input`}>
              <label htmlFor={`distance-axis-input`}>
                <strong>Distance</strong>
                : {cameraState.distance.toFixed(1)}
              </label>
              <input
               name={`distance-axis-input`}
               type="range"
               value={cameraState.distance}
               step="0.1"
               min={initDistance - 200}
               max={initDistance + 200}
               onChange={handleChangeDistance} />
            </li>
          </ul> : null}
      </> : null}
    </>,
    [
      verbose,
      curViewOption,
      handleSelectView,
      viewOptions,
      positionBox,
      cameraState,
      position,
      rotation,
      handleReset,
      handleDownload,
      handleChangePosition,
      handleChangeRotation,
      handleChangeDistance,
      initDistance
    ]
  );
}

