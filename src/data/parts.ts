import type { PartId } from '../store/useBuildStore'

export interface PartInfo {
  name: string
  /** One line on what the part is for. */
  tagline: string
  description: string
  materials: string[]
  /** How the part changes the sound and feel. */
  soundFeel: string
}

export const PARTS: Record<PartId, PartInfo> = {
  caseTop: {
    name: 'Case (top frame)',
    tagline: 'The outer shell around the keys.',
    description:
      'The top half of the case hides the edges of the plate and holds the build together. How the plate is attached to the case (the mounting style) is one of the biggest differences between keyboards: tray mount screws the PCB to the bottom, top mount clamps the plate to this frame, and gasket mount floats the plate between rubber strips.',
    materials: ['Aluminium', 'Plastic (ABS / polycarbonate)', 'Acrylic', 'Wood'],
    soundFeel:
      'Gasket mounting feels softer and bouncier with a muted sound. Top and tray mounts feel firmer and sound sharper.',
  },
  keycaps: {
    name: 'Keycaps',
    tagline: 'The caps you touch and see.',
    description:
      'Keycaps plug onto the cross-shaped stem of each switch. They come in different profiles (heights and shapes) such as Cherry, OEM, SA and XDA, and their letters (legends) are either molded in two plastics (doubleshot) or dyed into the surface (dye-sub).',
    materials: ['PBT plastic: textured, very durable', 'ABS plastic: smooth, richer colours, gets shiny over time'],
    soundFeel:
      'Thick PBT caps sound deeper; thin ABS caps sound higher and clackier. Tall profiles like SA sound louder and hollower.',
  },
  switches: {
    name: 'Switches',
    tagline: 'The mechanism under every key.',
    description:
      'Each switch has a stem, a spring, a two-part housing and metal contacts. Pressing the key pushes the stem down until the contacts touch, at about 2 mm (the actuation point); the full travel is about 4 mm. Linear switches move smoothly, tactile ones have a bump you can feel, and clicky ones add a click.',
    materials: ['Housings: nylon, polycarbonate, POM', 'Stems: POM or other self-lubricating plastics', 'Steel springs and contacts'],
    soundFeel:
      'Switches have the biggest effect on feel and sound: spring weight, bump, click and housing plastic all change it. Try the switch picker and type to compare.',
  },
  plate: {
    name: 'Plate',
    tagline: 'Holds every switch in line.',
    description:
      'The switches clip into square cutouts in the plate, which keeps them aligned and stable so the solder joints or hot-swap sockets on the PCB aren’t strained when you type.',
    materials: ['Aluminium', 'Brass', 'Steel', 'FR4 (fibreglass)', 'Polycarbonate', 'POM'],
    soundFeel:
      'Stiff metal plates (brass, steel) feel firm and sound sharp and bright. Flexible plates (polycarbonate, POM, FR4) feel softer and sound deeper.',
  },
  plateFoam: {
    name: 'Plate foam',
    tagline: 'Fills the gap between plate and PCB.',
    description:
      'A thin foam sheet with a hole for every switch, sitting between the plate and the circuit board. It stops the plate from ringing and fills the hollow space under it.',
    materials: ['Poron', 'PE foam', 'EVA foam'],
    soundFeel: 'Makes the sound deeper and more muted ("thockier") and removes metallic ping.',
  },
  pcb: {
    name: 'PCB',
    tagline: 'The circuit board that reads your key presses.',
    description:
      'The printed circuit board connects every switch in a grid of rows and columns. A small chip (the microcontroller) checks the grid about a thousand times a second, and a tiny diode next to each switch stops wrong keys being detected when several are pressed at once. Hot-swap boards have sockets so switches can be changed without soldering.',
    materials: ['FR4 fibreglass board', 'Copper traces', 'Gold-plated pads'],
    soundFeel:
      'Mostly affects feel indirectly: cuts in the board (flex cuts) let it bend slightly for a softer typing feel.',
  },
  bottomFoam: {
    name: 'Case foam',
    tagline: 'Dampens the empty space inside the case.',
    description:
      'A thicker foam layer between the circuit board and the bottom of the case. It absorbs vibrations that would otherwise echo inside the case.',
    materials: ['Poron', 'EVA foam', 'Silicone', 'Sorbothane'],
    soundFeel: 'Removes the hollow, echoey sound. Too much can make a keyboard sound dull or muffled.',
  },
  caseBottom: {
    name: 'Case (bottom)',
    tagline: 'The tray that holds everything.',
    description:
      'The bottom half of the case carries the whole build and often a weight on the underside. Its shape also sets the typing angle, about 6° on this model.',
    materials: ['Aluminium', 'Plastic', 'Brass or steel weights', 'Wood'],
    soundFeel:
      'Heavy, dense cases sound deeper and more solid. Light plastic cases sound higher and hollower.',
  },
}
