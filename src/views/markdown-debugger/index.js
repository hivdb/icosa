import React from 'react';
import Markdown from '../../components/markdown';
import genomeMaps from './genome-maps.json';
import tableData from './table-data.json';

const mdURL = new URL('./test.md', import.meta.url);


function RefDataLoader({onLoad, setReference, references}) {
  setTimeout(() => {
    for (const ref of references) {
      setReference(
        ref.name,
        {...ref, children: ref.name + 'aaaa'},
        /*incr=*/false
      );
    }
    if (process.env.NODE_ENV !== 'production') {
      // eslint-disable-next-line no-console
      console.log('Reference loaded.');
    }
    onLoad();
  }, 2000);
  return null;
}


export default function MarkdownDebugger() {
  const [testMd, setTestMd] = React.useState();
  React.useEffect(
    () => {
      fetch(mdURL).then(resp => resp.text()).then(setTestMd);
    },
    []
  );

  return testMd ? (
    <Markdown
     toc
     key={1}
     escapeHtml={false}
     tables={tableData}
     refDataLoader={RefDataLoader}
     collapsableLevels={['h3']}
     genomeMaps={genomeMaps}>
      {testMd}
    </Markdown>
  ) : null;
}
