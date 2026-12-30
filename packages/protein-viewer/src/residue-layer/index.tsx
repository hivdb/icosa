import React, {useEffect} from 'react';
import {useComponent, useStage} from '../ngl';
import {Color, Selection, TextBuffer, Shape} from 'ngl';
import type {ShapeComponent, Structure} from 'ngl';

import type {ResidueAnnot} from '../types';
import style from '../style.module.scss';

import useHoverResidues from './use-hover-residues';

/** Props for {@link ResidueLayer} */
interface ResidueLayerProps {
  /** Selection string restricting residues */
  sele?: string;
  /** Residue annotations to display */
  residues: ResidueAnnot[];
}

/**
 * Render hoverable residue labels within the NGL scene.
 *
 * @param props - {@link ResidueLayerProps}
 * @returns React element containing tooltip container.
 */
export default function ResidueLayer({sele, residues}: ResidueLayerProps) {
  const stage = useStage();
  const component = useComponent();

  const {children, onHover, tooltipRef} = useHoverResidues(sele, residues);

  useEffect(
    () => {
      const hlAtom = residues.reduce<Record<number, {label?: string; color: string | number}>>(
        (acc, {resno, label, color}) => {
          acc[resno] = {label, color};
          return acc;
        },
        {}
      );
      const seleSuffix = sele ? `AND ${sele}` : '';
      const posSele = residues.map(({resno}) => resno).join(' OR ');

      const shape = new Shape('buffer-shape', {
        sphereDetail: 4,
        radialSegments: 100
      });
      const structure = component.object as Structure;
      for (const idx of structure.getAtomIndices(
        new Selection(`(${posSele}) AND .CA ${seleSuffix}`)
      )!) {
        const atom = structure.getAtomProxy(idx);
        const {label, color} = hlAtom[atom.resno] || {};
        if (label) {
          const textBuffer = new TextBuffer({
            position: new Float32Array([atom.x, atom.y, atom.z]),
            size: new Float32Array([3]),
            color: new Float32Array(new Color(color).toArray()),
            text: [label]
          }, {
            attachment: 'middle-center',
            zOffset: 2
          });
          shape.addBuffer(textBuffer);
        }
      }
      const shapeComp = stage.addComponentFromObject(shape) as ShapeComponent;
      shapeComp.addRepresentation('buffer', {});
      return () => {
        stage.removeComponent(shapeComp);
        shape.dispose();
      };
    },
    [sele, stage, component, residues]
  );

  useEffect(
    () => {
      if (onHover) {
        stage.mouseControls.remove('hoverPick');
        stage.signals.hovered.add(onHover);
        return () => {
          stage.signals.hovered.remove(onHover);
        };
      }
    },
    [stage, onHover]
  );

  return (
    <div
     ref={tooltipRef}
     className={style.tooltip}>
      {children}
    </div>
  );
}

