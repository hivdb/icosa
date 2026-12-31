import React from 'react';
import Nomogram, {CutoffKeyPoint} from '../../seqreads-threshold-nomogram';

import style from './style.module.scss';


/**
 * Choose the ticks for the mixture rate, close together around the threshold.
 */
function inferMixtureRateTicks(mixtureRateThreshold: number) {
  if (mixtureRateThreshold === 0) {
    return [0, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1];
  }
  const ticks = [0];
  const level = 10 ** Math.floor(Math.log10(mixtureRateThreshold / 2));
  for (const mul of [5, 2, 1]) {
    if (mul * level < mixtureRateThreshold) {
      ticks.push(mul);
      break;
    }
  }

  for (const mul of [1, 2, 5, 10, 20, 50, 100]) {
    if (mul * level > 1) {
      break;
    }
    if (mul > ticks[1]) {
      ticks.push(mul);
    }
    if (ticks.length === 6) {
      break;
    }
  }
  for (const mul of [2, 1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01]) {
    if (mul < ticks[1]) {
      ticks.splice(1, 0, mul);
    }
    if (ticks.length === 8) {
      break;
    }
  }

  return ticks.map(tick => tick * level);
}


/** Choose the ticks for the minimum prevalence around the threshold. */
function inferMinPrevalenceTicks({
  minPrevalenceActual,
  minPrevalenceThreshold
}: {minPrevalenceActual: number; minPrevalenceThreshold: number}) {
  let highPrevalence = 0.3;
  let lowPrevalence = 0;
  if (minPrevalenceActual > 0.2) {
    highPrevalence = Math.min(
      1,
      0.1 * Math.ceil((minPrevalenceActual + 0.2) / 0.1)
    );
    lowPrevalence = Math.max(
      lowPrevalence,
      0.1 * Math.ceil((minPrevalenceThreshold - 0.4) / 0.1)
    );
  }
  const ticks = [];
  let step = 0.05;
  if (highPrevalence - lowPrevalence > 0.7) {
    step = 0.2;
  }
  else if (highPrevalence - lowPrevalence > 0.4) {
    step = 0.1;
  }
  for (let i = lowPrevalence; i <= highPrevalence; i += step) {
    ticks.push(i);
  }
  return ticks;

}

/** The thresholds that were chosen, and the actual values that these led to */
export interface ThresholdNomogramProps {
  cutoffKeyPoints: CutoffKeyPoint[];
  maxMixtureRate: number;
  minPrevalence: number;
  mixtureRate: number;
  actualMinPrevalence: number;
}

/**
 * Render the sequencing thresholds nomogram which visualizes the relationship
 * between mixture rate and mutation prevalence thresholds.
 *
 * @param props - {@link ThresholdNomogramProps} specifying key points and
 *   thresholds.
 * @returns A div container hosting the nomogram SVG.
 */
export default function NomogramContainer({
  cutoffKeyPoints,
  maxMixtureRate: mixtureRateThreshold,
  minPrevalence: minPrevalenceThreshold,
  mixtureRate: mixtureRateActual,
  actualMinPrevalence: minPrevalenceActual
}: ThresholdNomogramProps) {
  const mixtureRateTicks = React.useMemo(
    () => inferMixtureRateTicks(mixtureRateThreshold),
    [mixtureRateThreshold]
  );
  const minPrevalenceTicks = React.useMemo(
    () => inferMinPrevalenceTicks({
      minPrevalenceActual,
      minPrevalenceThreshold
    }),
    [minPrevalenceActual, minPrevalenceThreshold]
  );

  return <div className={style['threshold-nomogram']}>
    <Nomogram
     {...{
       mixtureRateTicks,
       minPrevalenceTicks,
       cutoffKeyPoints,
       mixtureRateThreshold,
       minPrevalenceThreshold,
       mixtureRateActual,
       minPrevalenceActual
     }}
     width={1600}
     height={400}
    />
  </div>;

}
