const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Modal, Drawer, Popover gibi katmanların ortak işleri. Yalnızca tarayıcıda çağrılır. */
class OVERLAY {
  private _lockCount = 0;

  /**
   * Sayfanın kaymasını kapatır ve kilidi bırakan fonksiyonu döner. Kilitler sayılır; üst üste açık
   * katmanlardan biri kapanınca sayfa, sonuncusu da kapanana kadar kilitli kalır.
   */
  public LockScroll = (): (() => void) => {
    if (this._lockCount === 0) {
      const gutter = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = "hidden";
      if (gutter > 0) document.body.style.paddingRight = `${gutter}px`;
    }
    this._lockCount += 1;

    let released = false;
    return () => {
      if (released) return;
      released = true;
      this._lockCount -= 1;
      if (this._lockCount > 0) return;
      document.body.style.removeProperty("overflow");
      document.body.style.removeProperty("padding-right");
    };
  };

  /** Klavyeyle odaklanabilen ve ekranda yer kaplayan elemanlar. */
  public GetFocusable = (root: HTMLElement | null): HTMLElement[] =>
    root ? [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((node) => node.getClientRects().length > 0) : [];

  /** Tab ile odağın kökün dışına çıkmasını önler; son elemandan ilkine, ilkinden sonuncuya döner. */
  public TrapTab = (event: KeyboardEvent, root: HTMLElement | null): void => {
    if (!root) return;

    const nodes = this.GetFocusable(root);
    if (nodes.length === 0) {
      event.preventDefault();
      return;
    }

    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  public PrefersReducedMotion = (): boolean => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** İki frame bekler; ilk görünüm çizilmeden eklenen sınıf geçişi başlatmaz. İptal eden fonksiyonu döner. */
  public AfterPaint = (callback: () => void): (() => void) => {
    let inner = 0;
    const outer = window.requestAnimationFrame(() => {
      inner = window.requestAnimationFrame(callback);
    });

    return () => {
      window.cancelAnimationFrame(outer);
      window.cancelAnimationFrame(inner);
    };
  };
}

export default new OVERLAY();
