import '@testing-library/jest-dom';
import React from 'react';
import {render} from '@testing-library/react';
import ViewerFooter, {useFootnote} from '../../../src/components/viewer-footer';

vi.mock('../../../src/components/viewer-footer/style.module.scss', () => ({default: {}}), {virtual: true});
vi.mock('@hivdb/markdown', () => ({__esModule: true, default: ({children}: any) => <div>{children}</div>}));
const newWindow = vi.hoisted(() => ({isChild: true}));
vi.mock('@hivdb/ui/new-window', () => ({useNewWindow: () => newWindow}));
vi.mock('@hivdb/protein-viewer', () => ({__esModule: true, default: ({positions}: any) => (
  <div>protein {positions.map(({label}: any) => label).join()}</div>
)}));

describe('useFootnote', () => {
  function Wrapper({args}: any) {
    const [text] = useFootnote(args);
    return <div>{text}</div>;
  }
  it('returns placeholder when no comments', () => {
    const {getByText} = render(
      <Wrapper args={{selectedPositions: [], commentLookup: {}, commentReferences: ''}} />
    );
    expect(getByText(/No comment/)).toBeInTheDocument();
  });

  it('collects the comments of the selected positions', () => {
    const {container} = render(
      <Wrapper args={{
        selectedPositions: [1, 2, 3],
        commentLookup: {
          1: {comment: ['first', 'second']}, 3: {comment: ['third']}
        },
        commentReferences: '[^1]: Doe'
      }} />
    );
    expect(container.textContent).toBe(
      '\n## Comments\n\n\n- first\n- second\n- third\n\n[^1]: Doe'
    );
  });
});

describe('ViewerFooter', () => {
  it('renders children content', () => {
    const {getByText} = render(
      <ViewerFooter sequence="ABC" selectedPositions={[]} proteinViews={[] as any} onClose={() => {}}>
        hello
      </ViewerFooter>
    );
    expect(getByText('hello')).toBeInTheDocument();
  });

  const renderFooter = (proteinViews?: any) => render(
    <ViewerFooter
      sequence="ABC"
      selectedPositions={[2]}
      proteinViews={proteinViews}
      onClose={() => {}}>
      hello
    </ViewerFooter>
  );

  it('marks the selected positions in the protein', () => {
    expect(renderFooter([]).getByText('protein B2')).toBeInTheDocument();
    expect(renderFooter().queryAllByText(/protein/)).toHaveLength(1);
  });

  it('is empty in the page which opened its window', () => {
    newWindow.isChild = false;
    expect(renderFooter([]).container).toBeEmptyDOMElement();
    newWindow.isChild = true;
  });
});
