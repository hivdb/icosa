import React from 'react';
import {act, render, screen, waitFor} from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

/** The parts of NGL that need WebGL, with the real vectors of NGL */
const {FakeStage, FakeStructureComponent, stages} = vi.hoisted(() => {
  class Signal {
    listeners = new Set<(...args: any[]) => void>();
    add(listener: () => void) {
      this.listeners.add(listener);
    }
    remove(listener: () => void) {
      this.listeners.delete(listener);
    }
    dispatch() {
      this.listeners.forEach(listener => listener());
    }
  }

  class FakeStructureComponent {
    representations: [string, object | undefined][] = [];
    constructor(public path: string) {}
    addRepresentation(type: string, params?: object) {
      this.representations.push([type, params]);
    }
    removeAllRepresentations() {
      this.representations = [];
    }
  }

  const stages: any[] = [];

  class FakeStage {
    static ngl: any;
    signals = {componentAdded: new Signal(), componentRemoved: new Signal()};
    components: unknown[] = [];
    isDisposed = false;
    setParameters = vi.fn();
    setSize = vi.fn();
    center = new FakeStage.ngl.Vector3(1, 2, 3);
    zoom = -50;
    viewer = {
      translationGroup: {position: new FakeStage.ngl.Vector3(0, 0, 0)},
      rotationGroup: {
        quaternion: new FakeStage.ngl.Quaternion(0, 0, 0, 1),
        setRotationFromQuaternion(rotation: any) {
          this.quaternion.copy(rotation);
        }
      },
      camera: {position: {z: -80}},
      updateZoom: vi.fn(),
      requestRender: vi.fn()
    };
    viewerControls = this.makeControls();

    constructor(public element: HTMLElement) {
      element.appendChild(document.createElement('canvas'));
      stages.push(this);
    }
    makeControls() {
      const {viewer} = this;
      return {
        viewer,
        signals: {changed: new Signal()},
        get position() {
          return viewer.translationGroup.position;
        },
        get rotation() {
          return viewer.rotationGroup.quaternion;
        }
      };
    }
    getCenter() {
      return this.center.clone();
    }
    getZoom() {
      return this.zoom;
    }
    async loadFile(path: string): Promise<unknown> {
      await null;
      if (path.includes('missing')) {
        throw new Error('404');
      }
      const component = path.endsWith('.ccp4') ?
        {} : new FakeStructureComponent(path);
      this.components.push(component);
      // NGL may show the whole structure now
      this.viewer.camera.position.z = -99;
      this.signals.componentAdded.dispatch();
      return component;
    }
    removeComponent(component: unknown) {
      this.components = this.components.filter(c => c !== component);
      this.signals.componentRemoved.dispatch();
    }
    dispose() {
      this.isDisposed = true;
    }
  }
  return {FakeStage, FakeStructureComponent, stages};
});

vi.mock('ngl', async () => {
  const {Vector3, Quaternion} = await vi.importActual<any>(
    '../../../../node_modules/ngl/dist/ngl.esm.js'
  );
  FakeStage.ngl = {Vector3, Quaternion};
  return {
    Vector3,
    Quaternion,
    Stage: FakeStage,
    StructureComponent: FakeStructureComponent
  };
});

import {
  Position, Rotation, Stage, StructureComponent, useComponent, useStage
} from '../../src/ngl';
import type {NGLCameraState} from '../../src/ngl';

const SIZE = {width: 600, height: '50%'};

function camera() {
  const {position, rotation} = stages[0].viewerControls;
  return {
    position: position.toArray(),
    rotation: rotation.toArray(),
    distance: stages[0].viewer.camera.position.z
  };
}

function moveCamera(x: number) {
  act(() => {
    stages[0].viewer.translationGroup.position.x = x;
    stages[0].viewerControls.signals.changed.dispatch();
  });
}

beforeEach(() => {
  stages.length = 0;
});

describe('Stage', () => {
  it('sets the size and parameters', () => {
    const params = {backgroundColor: 'white'};
    const {rerender} = render(<Stage {...SIZE} params={params} />);
    expect(stages[0].setSize).toHaveBeenLastCalledWith('600px', '50%');
    expect(stages[0].setParameters).toHaveBeenLastCalledWith(params);

    rerender(<Stage {...SIZE} width={300} params={params} />);
    expect(stages).toHaveLength(1);
    expect(stages[0].setSize).toHaveBeenLastCalledWith('300px', '50%');
    expect(stages[0].setParameters).toHaveBeenCalledTimes(1);
  });

  it('disposes the stage and its canvas', () => {
    const {unmount} = render(<Stage {...SIZE} />);
    const {element} = stages[0];
    expect(element.childNodes).toHaveLength(1);
    unmount();
    expect(stages[0].isDisposed).toBe(true);
    expect(element.childNodes).toHaveLength(0);
  });

  it('moves the camera to the state', () => {
    const state: NGLCameraState = {
      position: new Position(4, 5, 6),
      rotation: new Rotation(0, 1, 0, 0),
      distance: -20
    };
    const {rerender} = render(<Stage {...SIZE} cameraState={state} />);
    expect(camera()).toEqual(
      {position: [4, 5, 6], rotation: [0, 1, 0, 0], distance: -20}
    );
    const {updateZoom, requestRender} = stages[0].viewer;
    expect(updateZoom).toHaveBeenCalledTimes(1);
    expect(requestRender).toHaveBeenCalledTimes(1);

    // an equal state does nothing
    rerender(<Stage {...SIZE} cameraState={{
      ...state, position: state.position.clone()
    }} />);
    expect(requestRender).toHaveBeenCalledTimes(1);

    // what is missing goes back to its default
    rerender(<Stage {...SIZE} cameraState={{distance: 5}} />);
    expect(camera()).toEqual(
      {position: [-1, -2, -3], rotation: [0, 0, 0, 1], distance: -1}
    );
  });

  it('tells when the user moves the camera', () => {
    const handleMove = vi.fn();
    const {rerender} = render(
      <Stage {...SIZE} cameraState={{}} onCameraMove={handleMove} />
    );
    moveCamera(9);
    const [state] = handleMove.mock.lastCall!;
    expect(state.position.toArray()).toEqual([9, -2, -3]);
    expect(state.distance).toBe(-50);

    // the default position
    moveCamera(-1);
    expect(handleMove).toHaveBeenLastCalledWith({});

    handleMove.mockClear();
    rerender(<Stage {...SIZE} cameraState={{}} />);
    moveCamera(9);
    expect(handleMove).not.toHaveBeenCalled();
  });
});

describe('StructureComponent', () => {
  function Child() {
    const component = useComponent() as any;
    return <p>{component.path} on {useStage() === stages[0] ? 'stage' : '?'}</p>;
  }

  it('shows its children once the structure is loaded', async () => {
    const {rerender} = render(
      <Stage {...SIZE}>
        <StructureComponent path="rcsb://6M0J" reprList={[{type: 'tube'}]}>
          <Child />
        </StructureComponent>
      </Stage>
    );
    expect(screen.queryByText(/6M0J/)).toBeNull();
    expect(await screen.findByText('rcsb://6M0J on stage')).toBeInTheDocument();
    const [component] = stages[0].components;
    // Added by an effect, which can run after the text is there
    await waitFor(() => (
      expect(component.representations).toEqual([['tube', undefined]])
    ));

    rerender(
      <Stage {...SIZE}>
        <StructureComponent
         path="rcsb://6M0J"
         reprList={[{type: 'cartoon', params: {sele: ':A'}}]}>
          <Child />
        </StructureComponent>
      </Stage>
    );
    expect(component.representations).toEqual([['cartoon', {sele: ':A'}]]);

    rerender(
      <Stage {...SIZE}>
        <StructureComponent path="rcsb://6VXX"><Child /></StructureComponent>
      </Stage>
    );
    expect(await screen.findByText('rcsb://6VXX on stage')).toBeInTheDocument();
    expect(stages[0].components).toHaveLength(1);
  });

  it('keeps the camera when a structure is added', async () => {
    render(
      <Stage {...SIZE} cameraState={{distance: -30}}>
        <StructureComponent path="rcsb://6M0J"><Child /></StructureComponent>
      </Stage>
    );
    await screen.findByText('rcsb://6M0J on stage');
    await waitFor(() => (
      expect(stages[0].viewer.updateZoom).toHaveBeenCalledTimes(2)
    ));
    expect(camera().distance).toBe(-30);
  });

  it('removes a structure that is no longer wanted when it arrives', async () => {
    const {rerender} = render(
      <Stage {...SIZE}><StructureComponent path="rcsb://6M0J" /></Stage>
    );
    rerender(<Stage {...SIZE} />);
    await waitFor(() => expect(stages[0].components).toEqual([]));
  });

  it.each([
    ['rcsb://missing', '404'],
    ['density.ccp4', 'density.ccp4 is not a structure']
  ])('reports that it can not load %s', async (path, message) => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <Stage {...SIZE}>
        <StructureComponent path={path}><p>loaded</p></StructureComponent>
      </Stage>
    );
    await waitFor(() => expect(logged).toHaveBeenCalledWith(
      `Unable to load ${path}`, expect.objectContaining({message})
    ));
    expect(screen.queryByText('loaded')).toBeNull();
    logged.mockRestore();
  });

  it.each([
    [() => useStage(), 'useStage can only be used'],
    [() => useComponent(), 'useComponent can only be used']
  ])('refuses the hooks outside of their component', (useHook, message) => {
    function Outside() {
      useHook();
      return null;
    }
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Outside />)).toThrow(message);
    logged.mockRestore();
  });
});
