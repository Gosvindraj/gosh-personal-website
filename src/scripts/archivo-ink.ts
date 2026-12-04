/* where each glyph's ink starts and ends, as fractions of its advance,
   in the homepage headline's face (Archivo at wdth 112, wght 740), read
   from the font file itself. browsers' canvas measurements of these
   can't be trusted: Safari's ignores font-stretch and comes back with
   the whole advance. to regenerate after a font change: fontkit,
   font.getVariation({ wdth: 112, wght: 740 }), each glyph's bbox.minX /
   maxX over advanceWidth. used by the stick man (to stand on letters)
   and the homepage intro (to pick the letter he lands on) */
export const ARCHIVO_INK: Record<string, [number, number]> = { "0": [0.068, 0.93], "1": [0.134, 0.951], "2": [0.073, 0.926], "3": [0.064, 0.93], "4": [0.038, 0.958], "5": [0.064, 0.932], "6": [0.071, 0.939], "7": [0.052, 0.959], "8": [0.063, 0.935], "9": [0.061, 0.931], "a": [0.055, 0.997], "b": [0.097, 0.938], "c": [0.063, 0.934], "d": [0.06, 0.905], "e": [0.06, 0.94], "f": [0.03, 0.975], "g": [0.019, 0.994], "h": [0.096, 0.908], "i": [0.226, 0.778], "j": [-0.171, 0.783], "k": [0.1, 0.982], "l": [0.226, 0.778], "m": [0.063, 0.939], "n": [0.096, 0.908], "o": [0.059, 0.941], "p": [0.097, 0.938], "q": [0.06, 0.905], "r": [0.153, 0.979], "s": [0.061, 0.941], "t": [0.05, 0.919], "u": [0.092, 0.904], "v": [0.005, 0.995], "w": [0.003, 0.998], "x": [0.014, 0.998], "y": [0.005, 0.995], "z": [0.044, 0.952], ".": [0.226, 0.774], ",": [0.211, 0.774], "'": [0.217, 0.791], "\u2019": [0.205, 0.785], "-": [0.121, 0.879], "!": [0.216, 0.781], "?": [0.07, 0.91], "&": [0.069, 0.979], ":": [0.24, 0.769], ";": [0.224, 0.767] };
