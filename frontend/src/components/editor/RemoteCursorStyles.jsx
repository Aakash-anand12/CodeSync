import { useEffect, useState } from 'react';

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

/** Writes text as a CSS string where every character is escaped, so a name can never break out of it. */
const cssString = (text) => `"${[...String(text).slice(0, 40)].map((ch) => `\\${ch.codePointAt(0).toString(16)} `).join('')}"`;

/**
 * Colours and name labels for other people's cursors. y-monaco marks each remote cursor
 * with the classes yRemoteSelection-<clientID> and yRemoteSelectionHead-<clientID>; this
 * writes one small style rule per person from their awareness state.
 */
export default function RemoteCursorStyles({ awareness }) {
  const [css, setCss] = useState('');

  useEffect(() => {
    if (!awareness) return undefined;
    const render = () => {
      const rules = [];
      awareness.getStates().forEach((state, clientID) => {
        if (clientID === awareness.clientID || !state?.user) return;
        const color = HEX_COLOR.test(state.user.color) ? state.user.color : '#94a3b8';
        const id = Number(clientID);
        rules.push(
          `.yRemoteSelection-${id}{background-color:${color}33}`,
          `.yRemoteSelectionHead-${id}{border-left-color:${color}}`,
          `.yRemoteSelectionHead-${id}::after{content:${cssString(state.user.name ?? '')};background-color:${color}}`,
        );
      });
      setCss(rules.join('\n'));
    };
    render();
    awareness.on('change', render);
    return () => awareness.off('change', render);
  }, [awareness]);

  return <style data-testid="remote-cursor-styles">{css}</style>;
}
