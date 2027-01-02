import { closeAllHeaderMenus } from '@/components/common/header/header-menu';

const HIDE_HYSTERESIS_PX = 8;

let cleanup: (() => void) | undefined;

export function initHeaderSync(): void {
  cleanup?.();

  const stickyHeader = document.getElementById('site-header-sticky');
  const heroHeader = document.getElementById('site-header-hero');

  if (!stickyHeader || !heroHeader) {
    cleanup = undefined;
    return;
  }

  let ticking = false;
  let stickyVisible = false;
  const controller = new AbortController();
  const { signal } = controller;

  const setStickyVisible = (visible: boolean) => {
    if (visible === stickyVisible) {
      return;
    }

    stickyVisible = visible;

    closeAllHeaderMenus();

    if (visible) {
      stickyHeader.dataset.visible = 'true';
      stickyHeader.removeAttribute('inert');
      heroHeader.setAttribute('inert', '');
      return;
    }

    stickyHeader.dataset.visible = 'false';
    stickyHeader.setAttribute('inert', '');
    heroHeader.removeAttribute('inert');
  };

  const syncHeader = () => {
    const heroHeaderBottom = heroHeader.getBoundingClientRect().bottom;

    if (stickyVisible) {
      if (heroHeaderBottom > HIDE_HYSTERESIS_PX) {
        setStickyVisible(false);
      }

      return;
    }

    if (heroHeaderBottom <= 0) {
      setStickyVisible(true);
    }
  };

  const onScroll = () => {
    if (ticking) {
      return;
    }

    ticking = true;
    requestAnimationFrame(() => {
      syncHeader();
      ticking = false;
    });
  };

  setStickyVisible(false);
  syncHeader();

  window.addEventListener('scroll', onScroll, { passive: true, signal });
  window.addEventListener('resize', syncHeader, { passive: true, signal });

  cleanup = () => {
    controller.abort();
  };
}
