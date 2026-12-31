import style from './style.module.scss';

/** How resistant the virus is to a drug, such as "Low-Level Resistance" */
interface Level {
  drug: {name: string; fullName: string; displayAbbr: string};
  text: string;
}

/** A class of drugs, such as NRTI */
interface DrugClass {
  name: string;
  fullName: string;
}

/** Props of {@link DRLevels} */
interface DRLevelsProps {
  drugClass: DrugClass;
  levels: Level[];
  disabledDrugs?: string[];
}

/**
 * Display resistance interpretation levels for each drug within a class.
 */
export default function DRLevels({levels, drugClass, disabledDrugs = []}: DRLevelsProps) {
  const disabledDrugSet = new Set(disabledDrugs);
  return (
    <table className={style['dr-level']}>
      <caption>{drugClass.fullName}s</caption>
      <tbody>
        {levels.map(({drug, text}, idx) => {
          if (disabledDrugSet.has(drug.name)) {
            return null;
          }
          return (
            <tr key={idx}>
              <th>
                {drug.fullName} ({drug.displayAbbr})
              </th>
              <td>{text}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
