import React from 'react';
import Editor from '@monaco-editor/react';
import {Tab, Tabs, TabList, TabPanel} from 'react-tabs';

import VisualEditor from './visual-editor';

import style from './style.module.scss';


/** Props of {@link XMLEditor} */
interface XMLEditorProps {
  fileName: string | null;
  children: string | null;
  onChange: (asiXml: string) => void;
}

/**
 * The algorithm in two tabs: its source, and its comments and rules as
 * spreadsheets
 */
export default function XMLEditor({
  fileName,
  children,
  onChange
}: XMLEditorProps) {

  const [selectedIndex, setSelectedIndex] = React.useState(0);

  const handleChange = React.useCallback(
    (asiXml: string | undefined) => onChange(asiXml ?? ''),
    [onChange]
  );

  return (
    <div className={style['asiface-cell-xml-editor']}>
      <Tabs
       onSelect={setSelectedIndex}
       selectedIndex={selectedIndex}>
        <TabList>
          <Tab>Source XML</Tab>
          <Tab>Spreadsheets</Tab>
        </TabList>
        <TabPanel>
          <Editor
           language="xml"
           onChange={handleChange}
           value={children ?? undefined} />
        </TabPanel>
        <TabPanel>
          {children ? <VisualEditor
           fileName={fileName || 'asi.xml'}
           value={children}
           onChange={onChange} /> : null}
        </TabPanel>
      </Tabs>
    </div>
  );
}
