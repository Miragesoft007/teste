/**
 * Rend les primitives `react-native-svg` sous forme de SVG du DOM.
 *
 * Sert uniquement à la prévisualisation en navigateur (`npm run preview:art`) :
 * les composants d'illustration ne sont pas dupliqués, on rend les vrais. Ce
 * qu'on regarde ici est donc exactement ce que l'application embarque.
 */
import React from 'react';

type Props = Record<string, unknown> & { children?: React.ReactNode };

const el =
  (tag: string) =>
  ({ children, ...props }: Props) =>
    React.createElement(tag, props, children);

export const Svg = ({ children, ...props }: Props) =>
  React.createElement('svg', { xmlns: 'http://www.w3.org/2000/svg', ...props }, children);

export const G = el('g');
export const Path = el('path');
export const Rect = el('rect');
export const Circle = el('circle');
export const Ellipse = el('ellipse');
export const Defs = el('defs');
export const LinearGradient = el('linearGradient');
export const Stop = el('stop');
export const ClipPath = el('clipPath');
export const Text = el('text');
export const Line = el('line');
export const Polygon = el('polygon');

export default Svg;
