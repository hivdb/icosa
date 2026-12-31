import React from 'react';
import orderBy from 'lodash/orderBy';

const DOWN = 'asc';
const UP = 'desc';

/** Whether any part of an element is in the window */
function inView(node: Element): boolean {
  const {top, bottom} = node.getBoundingClientRect();
  return bottom >= 0 && top <= window.innerHeight;
}


/** Jump to a position, even if the page scrolls smoothly otherwise */
function noSmoothScrollTo(top: number): void {
  const behavior: ScrollBehavior = 'auto';
  // disable global smooth scroll
  document.documentElement.dataset.noSmoothScroll = '';
  window.scrollTo({top, behavior});
}


/** What the callbacks of the hook share. The records are by item name. */
interface ObserverState {
  name: string;
  loaded: boolean;
  /** Set while the hook itself scrolls */
  preventObserver: boolean;
  observer?: IntersectionObserver;
  observingNodes: Record<string, HTMLElement>;
  previousYs: Record<string, number>;
  previousRatios: Record<string, number>;
}

/** An item that is entering the view, and where it comes from */
interface ObservedNode extends ObservePayload {
  direction: typeof DOWN | typeof UP;
}

/** Options of {@link useScrollObserver} */
interface Options {
  loaded: boolean;
  disabled?: boolean;
  currentSelected: {name: string};
  asyncLoadNewItem: (
    name: string, updateCurrentSelected: boolean
  ) => Promise<void> | undefined;
  afterLoadNewItem: () => void;
}

/** An item of the page, which is loaded once it is in the view */
export interface ObservePayload {
  name: string;
  /** Position among all items */
  index: number;
  /** Element of the item; null as long as it is not rendered */
  node: HTMLElement | null;
}

/**
 * Observe scroll position of dynamically loaded elements and trigger loading of
 * additional items when they enter the viewport.
 *
 * @param options - Configuration for the observer.
 * @returns Handlers for observing nodes, disconnecting and scrolling.
 */
export default function useScrollObserver({
  loaded,
  disabled,
  currentSelected,
  asyncLoadNewItem,
  afterLoadNewItem
}: Options) {

  const self = React.useRef<ObserverState>({
    name: currentSelected.name,
    loaded,
    preventObserver: false,
    observingNodes: {},
    previousYs: {},
    previousRatios: {}
  });
  self.current.name = currentSelected.name;
  self.current.loaded = loaded;

  const preventScrollObserver = React.useCallback(
    () => {
      self.current.preventObserver = true;
    },
    []
  );

  const resetScrollObserver = React.useCallback(
    () => {
      self.current.preventObserver = false;
    },
    []
  );

  const getNodeAndDirection = React.useCallback(
    ({
      boundingClientRect: { y: currentY },
      intersectionRatio: currentRatio,
      isIntersecting,
      target
    }: IntersectionObserverEntry): ObservedNode | null => {
      const element = target as HTMLElement;
      const name = element.dataset.scrollObserveName!;
      const index = Number(element.dataset.scrollObserveIndex!);
      // see https://stackoverflow.com/a/51976805
      const previousY = self.current.previousYs[name] || 0;
      const previousRatio = self.current.previousRatios[name] || 0;
      let direction: ObservedNode['direction'] | null = null;
      if (currentRatio > previousRatio && isIntersecting) {
        if (currentY < previousY) {
          direction = DOWN;
        }
        else if (currentY > previousY) {
          direction = UP;
        }
      }
      self.current.previousYs[name] = currentY;
      self.current.previousRatios[name] = currentRatio;
      return direction && {
        node: self.current.observingNodes[name] || null,
        direction,
        name,
        index
      };
    },
    []
  );

  const observerCallback = React.useCallback(
    async (entries: IntersectionObserverEntry[]) => {
      if (
        disabled ||
        !self.current.loaded ||
        self.current.preventObserver
      ) {
        return;
      }

      let observedNodes = entries
        .map(getNodeAndDirection)
        .filter(observed => observed !== null);
      if (observedNodes.length === 0) {
        return;
      }
      const {direction} = observedNodes[0];
      observedNodes = orderBy(
        observedNodes,
        ['index'],
        [direction]
      );

      for (const {node, name} of observedNodes) {
        await asyncLoadNewItem(name, /* updateCurrentSelected = */true);
        if (node) {
          node.dataset.scrollObserveLoaded = 'yes';
        }
        break;
      }
      afterLoadNewItem();
    },
    [getNodeAndDirection, asyncLoadNewItem, afterLoadNewItem, disabled]
  );

  const registerScrollObserver = React.useCallback(() => {
      const options = {
        root: document,
        rootMargin: '-50% 0px -25% 0px',
        threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]
      };
      if (self.current.observer) {
        self.current.observer.disconnect();
      }
      self.current.observer = new IntersectionObserver(observerCallback, options);
      for (const node of Object.values(self.current.observingNodes)) {
        // re-register all known nodes
        self.current.observer.observe(node);
      }
      resetScrollObserver();
    },
    [observerCallback, resetScrollObserver]
  );

  React.useEffect(
    () => {
      if (disabled) {
        return;
      }
      const {current: state} = self;
      registerScrollObserver();
      return () => {
        state.observer?.disconnect();
        state.observer = undefined;
      };
    },
    [
      disabled,
      registerScrollObserver
    ]
  );

  const scrollTo = React.useCallback(
    async (
      name: string,
      callback: () => void = () => null,
      avoidLoading = false,
      forceScroll = false
    ) => {
      const node = self.current.observingNodes[name];
      if (node) {
        if (!forceScroll && inView(node)) {
          callback();
          return;
        }

        preventScrollObserver();
        let {top} = node.getBoundingClientRect();
        top += window.pageYOffset - 150;

        noSmoothScrollTo(top);

        if (!avoidLoading) {
          await asyncLoadNewItem(name, /* updateCurrentSelected = */ true);
          node.dataset.scrollObserveLoaded = "yes";
          afterLoadNewItem();
        }

        top = node.getBoundingClientRect().top;
        top += window.pageYOffset - 150;

        noSmoothScrollTo(top);
        resetScrollObserver();
      }
    },
    [
      preventScrollObserver,
      resetScrollObserver,
      asyncLoadNewItem,
      afterLoadNewItem
    ]
  );

  const onObserve = React.useCallback(
    ({name, index, node}: ObservePayload) => {
      if (!node) {
        return;
      }
      node.dataset.scrollObserveName = name;
      node.dataset.scrollObserveIndex = String(index);
      self.current.observingNodes[name] = node;
      if (self.current.observer) {
        self.current.observer.observe(node);
      }
    },
    []
  );

  const onDisconnect = React.useCallback(
    ({node}: ObservePayload) => {
      if (!node) {
        return;
      }
      const name = node.dataset.scrollObserveName as string;
      // Elements which stay on the page are only registered again. To stop
      // observing them would report them once more, as if the page scrolled
      if (!node.isConnected) {
        self.current.observer?.unobserve(node);
      }
      // Another element can have taken its place already
      if (self.current.observingNodes[name] === node) {
        delete self.current.observingNodes[name];
      }
    },
    []
  );

  // only run once on componentDidMount
  React.useEffect(
    () => {
      if (!disabled) {
        void scrollTo(
          self.current.name,
          () => null,
          /* avoidLoading = */ true
        );
      }
    },
    [/* eslint-disable-line react-hooks/exhaustive-deps */]
  );

  return {
    onObserve,
    onDisconnect,
    scrollTo
  };
}
