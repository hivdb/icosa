import React from 'react';

import style from './package-table.module.scss';

interface Manifest {
  name: string;
  description: string;
  dependencies?: Record<string, string>;
}

const SCOPE = '@hivdb/';

const manifests = Object.values(import.meta.glob<Manifest>(
  '../../../packages/*/package.json',
  {eager: true, import: 'default'}
));

const uses: Record<string, string[]> = Object.fromEntries(
  manifests.map(({name, dependencies = {}}) => [
    name,
    Object.keys(dependencies).filter(dep => dep.startsWith(SCOPE))
  ])
);

/** 0 for a package that uses no other, else one more than what it uses */
function getLevel(name: string): number {
  return Math.max(-1, ...uses[name].map(getLevel)) + 1;
}

const groups = Object.values(
  Object.groupBy(manifests, ({name}) => getLevel(name))
) as Manifest[][];

const shorten = (names: string[]) => (
  names.map(name => name.slice(SCOPE.length)).join(', ') || 'none'
);

/** Lists the packages, grouped by how many layers of packages they build on */
export default function PackageTable() {
  return groups.map((group, level) => (
    <section key={level} className={style.group}>
      <h2>
        {level === 0
          ? 'Use no other package'
          : `Build on ${level} layer${level > 1 ? 's' : ''} below`}
      </h2>
      {group.map(({name, description}) => (
        <article key={name}>
          <h3>{name.slice(SCOPE.length)}</h3>
          <p>{description}</p>
          <dl>
            <dt>Uses</dt>
            <dd>{shorten(uses[name])}</dd>
            <dt>Used by</dt>
            <dd>
              {shorten(
                Object.keys(uses).filter(other => uses[other].includes(name))
              )}
            </dd>
          </dl>
        </article>
      ))}
    </section>
  ));
}
