import { MonacoBinding } from 'y-monaco';

/**
 * Creates y-monaco's MonacoBinding, with one fix for current Monaco versions.
 *
 * y-monaco redraws remote cursors synchronously from inside Monaco's own change and
 * cursor events. Monaco 0.5x rejects that ("Invoking deltaDecorations recursively could
 * lead to leaking decorations") and the cursor drawing fails. Here the redraw is moved to
 * the next animation frame, once per frame, which is outside Monaco's event handling.
 * The binding itself (text sync) is unchanged.
 */
export function createMonacoBinding(ytext, model, editor, awareness) {
  const binding = new MonacoBinding(ytext, model, new Set([editor]), awareness);
  if (!awareness) return binding;

  const render = binding._rerenderDecorations;
  let frame = 0;
  let destroyed = false;
  const deferred = () => {
    if (frame || destroyed) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!destroyed && !model.isDisposed()) render();
    });
  };
  awareness.off('change', render);
  awareness.on('change', deferred);
  binding._rerenderDecorations = deferred; // also used by y-monaco after remote text edits

  const destroy = binding.destroy.bind(binding);
  binding.destroy = () => {
    destroyed = true;
    cancelAnimationFrame(frame);
    destroy(); // removes `deferred` from awareness, since it is now binding._rerenderDecorations
  };
  deferred();
  return binding;
}
