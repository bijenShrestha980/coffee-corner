/**
 * Geometry of the first bean in the Coffee Corner logo, in a 220 x 347 viewBox.
 * Shared by the flat artwork, the photo mask and the 3D hero so all three match the logo.
 */
export const BEAN_VIEWBOX = { width: 220, height: 347 } as const;

/** The solid parts of the bean, either side of the cut. */
export const BEAN_BODY =
  "M123.5 341.43C135.7 327.55 146.14 312.83 152 295.07C171.05 237.36 148.08 162.71 87.29 141.67L159.91 55.25L31.24 58.53C50.25 29.6 77.24 .47 115.54 6.28C140.86 10.13 161.06 26.94 175.77 47.15C227.46 118.14 230.51 268.75 156.06 326.1C146.13 333.75 135.27 337.61 123.5 341.43Z" +
  "M24.64 71.29L119.35 73.74L47.6 148.4V158.1C61.5 157.9 76.49 157.65 90.03 166.14C124.12 187.52 128.72 254.54 121.26 289.97C117.25 309.03 108.02 324.95 96.11 340C18.38 316.36 -1.69 206.22 6.75 136.23C9.48 113.61 16.59 92.44 24.64 71.29Z";

/** The cut that reads as a 3, extended past the bean's edge so it can be clipped to it. */
export const BEAN_CUT =
  "M-12 70.3L24.64 71.29L119.35 73.74L47.6 148.4V158.1C61.5 157.9 76.49 157.65 90.03 166.14C124.12 187.52 128.72 254.54 121.26 289.97C117.25 309.03 108.02 324.95 96.11 340L88 356H112L123.5 341.43C135.7 327.55 146.14 312.83 152 295.07C171.05 237.36 148.08 162.71 87.29 141.67L159.91 55.25L31.24 58.53L-12 59.6Z";

/** Centre line of the cut, for drawing it as a stroke. */
export const BEAN_CUT_LINE = "M-14 65H139L67.5 147.5C112 151 139 192 139.5 240C140 282 128 318 106 350";

export const BEAN_ELLIPSE = { cx: 110, cy: 173.5, rx: 103.5, ry: 167.5 } as const;
