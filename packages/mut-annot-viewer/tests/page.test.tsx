import {fireEvent, screen, waitFor, within} from '@testing-library/react';
import {beforeEach, describe, expect, it, vi} from 'vitest';

import mutAnnotViewerRoutes from '../src';
import {lines, openPage} from '../../../tests/site';

const SPIKE = 'https://s3-us-west-2.amazonaws.com/cms.hivdb.org/chiro-dev2/' +
  'pages/mutannot-spike.json';

const routes = mutAnnotViewerRoutes({
  presets: [{
    name: 'SARS2S',
    display: 'SARS-CoV-2 Spike gene',
    annotationLoader: async () => {
      const {data, comments} = await (await fetch(SPIKE)).json();
      return {...data, comments};
    }
  }]
});

async function openSpike(query = '') {
  const page = openPage(routes, `/mut-annot-viewer/SARS2S/${query}`);
  await screen.findByTestId('react-konva-stage');
  return page;
}

const choose = (placeholder: string, option: string) => {
  fireEvent.mouseDown(screen.getByText(placeholder), {button: 0});
  fireEvent.click(screen.getByRole('option', {name: option}));
};

/** Text of the menus and the legend */
const controls = () => lines(
  screen.getByText('Viewer size:').closest('section')!
    .querySelector('[class*=controller-container]')
);
const legend = () => lines(screen.getByText('Legend:').parentElement);

const residues = () => screen.getAllByTestId('react-konva-group').filter(
  group => /^\d+[A-Z]/.test(group.textContent!)
);

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800);
  Object.defineProperty(document, 'fonts', {
    configurable: true, value: {load: async () => []}
  });
});

describe('mutation annotation viewer', () => {
  it('opens the chosen gene', async () => {
    const {location} = openPage(routes, '/mut-annot-viewer/');
    await screen.findByText('Choose a gene to view...');
    choose('Choose a gene to view...', 'SARS-CoV-2 Spike gene');
    await screen.findByTestId('react-konva-stage');
    expect(location().pathname).toBe('/mut-annot-viewer/SARS2S/');
  });

  it('shows a region', async () => {
    const {location} = await openSpike();
    expect(residues()).toHaveLength(686);
    expect(legend()).toMatchSnapshot('S1');
    choose('S1 (1-686)', 'RBD (306-534)');
    expect(location().search).toBe('?region=RBD');
    await waitFor(() => expect(residues()).toHaveLength(229));
    expect(residues()[0].textContent).toBe('306F');
    expect(legend()).toMatchSnapshot('RBD');
  });

  it('goes back to the region shown before', async () => {
    const {goBack} = await openSpike();
    choose('S1 (1-686)', 'RBD (306-534)');
    await waitFor(() => expect(residues()).toHaveLength(229));
    goBack();
    await waitFor(() => expect(residues()).toHaveLength(686));
  });

  it('selects from the start of the region with the keyboard', async () => {
    await openSpike('?region=RBD');
    const stage = screen.getByTestId('react-konva-stage').parentElement!;
    const selected = () => screen
      .getAllByTestId('react-konva-group')
      .map(({textContent}) => textContent)
      .filter(text => /^(\d+)\1$/.test(text!));
    stage.focus();
    fireEvent.keyUp(document, {key: 'Tab'});
    await waitFor(() => expect(selected()).toEqual(['306306']));
    fireEvent.keyDown(stage, {key: 'End'});
    await waitFor(() => expect(selected()).toEqual(['534534']));
    fireEvent.keyDown(stage, {key: 'Home'});
    await waitFor(() => expect(selected()).toEqual(['306306']));
  });

  it('starts with the region of the address', async () => {
    await openSpike('?region=RBD');
    expect(residues()).toHaveLength(229);
  });

  it('shows the chosen annotations', async () => {
    await openSpike('?region=RBD');
    const mutations = () => residues()
      .map(({textContent}) => textContent!)
      .filter(text => /^\d+[A-Z]./.test(text));
    expect(mutations()).toEqual([]);

    choose('Select variants...', 'Omicron/BA.1');
    expect(mutations().slice(0, 4))
      .toEqual(['339GD', '371SL', '373SP', '375SF']);
    fireEvent.click(screen.getByText('remove selection'));
    expect(mutations()).toEqual([]);

    const checkbox = screen.getByLabelText(/mAb resist. mutations/);
    fireEvent.click(checkbox);
    expect(mutations()).toContain('493QDEHKLRSVY');
    fireEvent.click(checkbox);
    expect(mutations()).toEqual([]);
  });

  it('shows many epitopes', async () => {
    await openSpike('?region=RBD');
    const epitopes = () => screen.queryAllByTitle(/^Remove /)
      .map(({title}) => title.replace('Remove ', ''));
    choose('Select mAb epitope...', 'Sotrovimab');
    // the menu keeps showing the last choice
    fireEvent.mouseDown(screen.getAllByText('Sotrovimab')[0], {button: 0});
    fireEvent.click(screen.getByRole('option', {name: 'Bamlanivimab'}));
    expect(epitopes()).toEqual(['Bamlanivimab', 'Sotrovimab']);
    // the name has the color of the lines
    const name = screen.getAllByText('Sotrovimab')
      .find(({style}) => style.borderBottomColor)!;
    expect(name).toBeTruthy();
    expect(controls()).toContain('remove all');

    // until it is removed
    fireEvent.click(screen.getByTitle('Remove Bamlanivimab'));
    expect(screen.getByText('Select mAb epitope...')).toBeTruthy();
    choose('Select mAb epitope...', 'Bamlanivimab');
    fireEvent.click(screen.getByTitle('Remove Sotrovimab'));
    expect(epitopes()).toEqual(['Bamlanivimab']);
    fireEvent.click(screen.getByText('remove all'));
    expect(epitopes()).toEqual([]);
    fireEvent.click(screen.getByText('select all'));
    expect(epitopes().length).toBeGreaterThan(10);
  });

  it('remembers the size of the viewer', async () => {
    const {unmount} = await openSpike('?region=RBD');
    const width = () => residues()[0]
      .querySelector('[data-testid=react-konva-rect]')!.getAttribute('width');
    expect(width()).toBe('32');
    const sizes = within(screen.getByText('Viewer size:').parentElement!);
    fireEvent.click(sizes.getByText(/small/i));
    expect(width()).toBe('24');
    unmount();
    await openSpike('?region=RBD');
    expect(width()).toBe('24');
  });
});
