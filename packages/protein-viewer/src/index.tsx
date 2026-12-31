import React from 'react';
import {Stage, StructureComponent} from './ngl';
import {Color, ColormakerRegistry} from 'ngl';
import type {Colormaker} from 'ngl';

import {getColorInt} from '@hivdb/colors';

import type {View, PositionAnnot, ResidueAnnot, CameraState} from './types';
import type { RepresentationDescriptor } from './ngl';
import ResidueLayer from './residue-layer';
import CameraController from './camera-controller';

export type {View as ProteinView};

/** Props for {@link ProteinViewer} */
interface ProteinViewerProps {
  /** Canvas width */
  width?: string | number;
  /** Canvas height */
  height?: string | number;
  /** Available views */
  views: View[];
  /** Position annotations */
  positions: PositionAnnot[];
  /** Background color of NGL stage */
  backgroundColor?: string;
  /** Verbose camera controller */
  verboseCameraController?: boolean;
}

/** Default properties for ProteinViewer */
const defaultProps = {
  width: 600,
  height: 600,
  backgroundColor: '#fff'
};

/**
 * Clipping and fog range, in percent of the size of the structure. By default
 * NGL 2.5 cuts off or fades what is far from the scene center, while NGL 2.0
 * used a larger range for structures that are not centered at their origin.
 */
const DEPTH_PARAMS = {
  clipNear: -125,
  clipFar: 225,
  fogNear: 50,
  fogFar: 225
};

/**
 * Convert a color to the number which NGL needs.
 *
 * @param color - A number, or any CSS color.
 */
function toColorInt(color: string | number): number {
  const value = Number(color);
  return Number.isNaN(value) ? new Color(color).getHex() : value;
}

/**
 * Wrapper component rendering an interactive protein viewer using NGL.
 *
 * @param props - {@link ProteinViewerProps}
 * @returns JSX element containing the stage and control widgets.
 */
export default function ProteinViewer({
  width = defaultProps.width,
  height = defaultProps.height,
  views,
  positions,
  backgroundColor = defaultProps.backgroundColor,
  verboseCameraController
}: ProteinViewerProps) {
  const [view, setView] = React.useState<View>(views[0]);
  const {
    name: viewName,
    pdb,
    sele,
    positionOffset = 0,
    defaultCameraState
  } = view;
  const [cameraState, setCameraState] = React.useState<CameraState>();

  const handleCameraMove = React.useCallback(
    (newCameraState: CameraState) => setCameraState({...cameraState, ...newCameraState}),
    [cameraState]
  );

  const residues = React.useMemo<ResidueAnnot[]>(
    () => positions.map(({position, ...annot}) => ({
      resno: position + positionOffset,
      ...annot
    })),
    [positions, positionOffset]
  );

  const reprList = React.useMemo<RepresentationDescriptor[]>(() => {
      const hlAtom = residues.reduce<Record<number, number>>(
        (acc, {resno, bgColor}) => {
          acc[resno] = toColorInt(bgColor);
          return acc;
        },
        {}
      );
    const schemeId = ColormakerRegistry.addScheme(
      function(this: Colormaker) {
        this.atomColor = atom => {
          if (atom.resno in hlAtom) {
            return hlAtom[atom.resno];
          }
          else {
            return getColorInt(atom.chainIndex, 'pale');
          }
        };
      }
    );
      const seleSuffix = sele ? `AND (${sele})` : '';
      const list: RepresentationDescriptor[] = [
        {
          type: 'tube',
          params: {
            sele,
            radius: 0.1,
            color: 'white'
          }
        }
      ];
      if (residues.length) {
        list.push({
          type: 'spacefill',
          params: {
            sele: `(${Object.keys(hlAtom).join(' OR ')}) AND .CA ${seleSuffix}`,
            radius: 1.8,
            color: schemeId
          }
        });
      }
      return list;
    }, [residues, sele]);

  const stageParams = React.useMemo(
    () => ({...DEPTH_PARAMS, backgroundColor}),
    [backgroundColor]
  );

  return React.useMemo(
    () => (
        <Stage
         key={`stage-${viewName}`}
         width={width}
         height={height}
         params={stageParams}
         cameraState={cameraState}
         onCameraMove={handleCameraMove}>
        <StructureComponent
          key={`component-${viewName}`}
          path={`rcsb://${pdb}`}
          reprList={reprList}>
          <ResidueLayer sele={sele} residues={residues} />
          <CameraController
           pdb={pdb}
           sele={sele}
           views={views}
           currentViewName={viewName}
           setView={setView}
           verbose={verboseCameraController}
           defaultCameraState={defaultCameraState}
           cameraState={cameraState}
           setCameraState={setCameraState} />
        </StructureComponent>
      </Stage>
    ),
    [
      sele,
      viewName,
      views,
      width,
      height,
      stageParams,
      verboseCameraController,
      defaultCameraState,
      cameraState,
      handleCameraMove,
      pdb,
      reprList,
      residues
    ]
  );
}
