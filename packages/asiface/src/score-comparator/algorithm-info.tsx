import type {AlgorithmName} from '../vendor/asi-interpreter';
import style from '../style.module.scss';


/** Props of {@link AlgorithmInfo} */
interface AlgorithmInfoProps {
  oldInfo?: AlgorithmName;
  newInfo?: AlgorithmName;
}

/** Names, versions and dates of the compared algorithms */
export default function AlgorithmInfo({oldInfo, newInfo}: AlgorithmInfoProps) {

  return <div className={style['algorithm-info']}>
    {oldInfo && newInfo ? <>
      Changes are compared between{' '}
      {oldInfo.ALGNAME} {oldInfo.ALGVERSION} ({oldInfo.ALGDATE})
      {' and '}
      {newInfo.ALGNAME} {newInfo.ALGVERSION} ({newInfo.ALGDATE}).
    </> : null}
  </div>;
}
