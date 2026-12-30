import { useId } from 'react';

export type TechniqueDiagram = 'overhead-slam' | 'forward-throw' | 'drop-jump' | 'leg-press' | 'hip-thrust' | 'machine-press' | 'db-bench' | 'pulldown' | 'machine-thrust' | 'hack-squat';

/** Original direction schematics, not a photograph, diagnostic or full technique model. */
export function ExerciseTechniqueDiagram({ variant }: { variant: TechniqueDiagram }) {
  const marker = `technique-arrow-${useId().replace(/:/g, '')}`;
  if (variant === 'machine-press' || variant === 'db-bench' || variant === 'pulldown') {
    const bench = variant === 'db-bench', pull = variant === 'pulldown';
    const cue = bench ? 'With shoulders supported, press the dumbbells above the chest. Keep wrists stacked over elbows.'
      : pull ? 'Draw the bar toward the upper chest, elbows down. Keep the torso steady.'
      : 'Keep your back against the pad. Press the handles forward at chest height.';
    return <figure className="technique-diagram">
      <svg viewBox="0 0 340 142" role="img" aria-label={cue}>
        <g className="technique-diagram__body" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M155 66H183M174 57L183 66 174 75" className="technique-diagram__direction" />
          {[false,true].map(end => <g key={String(end)} transform={end ? 'translate(183 0)' : undefined}>
            {bench ? <>
              <path className="technique-diagram__surface" d="M10 92H103M30 92V130M87 92V130" />
              <circle cx="23" cy="79" r="9" />
              <path d="M34 79H84L119 76 129 128H144" />
              <path d={end ? 'M42 79L47 50 49 23' : 'M42 79L65 86V56'} />
              <path className="technique-diagram__direction" d={end ? 'M39 22H59M39 16V28M59 16V28' : 'M55 55H75M55 49V61M75 49V61'} />
            </> : pull ? <>
              <circle cx="76" cy="45" r="9" />
              <path className="technique-diagram__surface" d="M45 95H107M77 95V130" />
              <path d="M76 55V88M76 88L55 103V131H45M76 88L97 103V131H107" />
              <path d={end ? 'M36 58L44 83 63 60H89L108 83 116 58' : 'M36 14L47 40 63 60H89L105 40 116 14'} />
              <path className="technique-diagram__direction" d={end ? 'M22 58H130M76 58V4' : 'M22 14H130M76 14V4'} />
            </> : <>
              <path className="technique-diagram__surface" d="M31 25V99H87M58 99V129" />
              <circle cx="45" cy="29" r="9" />
              <path d="M45 39V90H90L100 130H115" />
              <path d={end ? 'M45 49L79 54 113 50' : 'M45 49L35 66 64 51'} />
              <path className="technique-diagram__direction" d={end ? 'M113 38V62' : 'M64 39V63'} />
            </>}
          </g>)}
        </g>
      </svg><figcaption>{cue}</figcaption>
    </figure>;
  }
  if (variant === 'hack-squat') {
    const cue = 'Hack squat · Keep your back supported and heels down as the carriage moves along its rails.';
    return <figure className="technique-diagram">
      <svg viewBox="0 0 340 155" role="img" aria-label={cue}>
        <g className="technique-diagram__body" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M155 72H183M174 63L183 72 174 81" className="technique-diagram__direction" />
          {[false,true].map(end => <g key={String(end)} transform={end ? 'translate(183 0)' : undefined}>
            <path className="technique-diagram__surface" d="M12 16L109 135M12 144H145M76 146L143 97" />
            <g transform={end ? 'translate(47,44)' : 'translate(72,75)'}>
              <path className="technique-diagram__surface" d="M-21 -10L16 36M-21 -10L-7 -20" />
              <circle cx="-7" cy="-19" r="8" />
              <path d="M-4 -9L21 23M1 -4L23 -4L10 -15" />
            </g>
            <path d={end ? 'M68 67L96 91L107 119L122 108' : 'M93 98L120 81L107 119L122 108'} />
            <path className="technique-diagram__direction" d="M24 89L9 70L10 81M9 70L20 73" />
          </g>)}
        </g>
      </svg><figcaption>{cue}<span>Direction only · Learn the safety catches on your machine first.</span></figcaption>
    </figure>;
  }
  if (variant === 'hip-thrust' || variant === 'leg-press' || variant === 'machine-thrust') {
    const press = variant === 'leg-press';
    const cue = press ? 'Keep hips against the seat. Press through the full foot and keep knees soft.'
      : variant === 'machine-thrust' ? 'Hip thrust machine · Keep feet stable. Extend the hips without arching the lower back.'
      : 'Brace the upper back on the bench. Raise hips until shoulders, hips and knees align.';
    return <figure className="technique-diagram">
      <svg viewBox="0 0 340 135" role="img" aria-label={cue}>
        <g className="technique-diagram__body" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M155 66H183M174 57L183 66 174 75" className="technique-diagram__direction" />
          {[false, true].map(end => <g key={String(end)} transform={end ? 'translate(183 0)' : undefined}>
            {press ? <>
              <path className="technique-diagram__surface" d="M10 40 47 110H85M12 124H150M66 110V124M72 114 155 32" />
              <circle cx="23" cy="33" r="8" />
              <path d="M28 43 57 101M34 54 37 78 54 94" />
              <path d={end ? 'M57 101 89 60 136 37 130 27' : 'M57 101 57 51 108 66 102 56'} />
              <path className="technique-diagram__direction" d={end ? 'M124 12 150 51' : 'M96 41 122 80'} />
            </> : <>
              <path className="technique-diagram__surface" d="M10 125H153M11 70H50V78H11ZM17 78V125M44 78V125" />
              <circle cx="27" cy="54" r="8" />
              <path d={end ? 'M37 60 80 62 126 62 126 122H140M44 61 66 52 82 59'
                : 'M37 60 69 94 110 72 126 122H140M44 66 61 75 69 89'} />
              {variant === 'machine-thrust'
                ? <path className="technique-diagram__direction" strokeWidth="7" d={end ? 'M68 54H93' : 'M59 76L70 85L83 79'} />
                : <circle cx={end ? 80 : 69} cy={end ? 59 : 91} r="12" className="technique-diagram__ball" />}
            </>}
          </g>)}
        </g>
      </svg>
      <figcaption>{cue}<span>Offline diagram · lower slowly and stay within a comfortable range.</span></figcaption>
    </figure>;
  }
  const drop = variant === 'drop-jump';
  const title = drop ? 'Drop jump: step off, rebound vertically, then land'
    : variant === 'overhead-slam' ? 'Two-hand overhead slam: overhead start to downward floor release'
      : 'Overhead forward throw: two-hand overhead start to forward target release';
  return <figure className="technique-diagram">
    <svg viewBox={drop ? '0 0 340 166' : '0 0 250 166'} role="img" aria-label={title}>
      <defs><marker id={marker} markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0 7 3.5 0 7Z" className="technique-diagram__arrowhead" /></marker></defs>
      <g className="technique-diagram__body" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        {drop ? <>
          <path d="M10 151H330M12 126H64V151H12ZM119 14V151M232 14V151" className="technique-diagram__surface" />
          <circle cx="40" cy="34" r="9" /><path d="M40 45V82M40 54 25 67M40 54 58 65M40 82 32 106 36 125M40 82 66 106 82 122" />
          <path d="M93 84V137" className="technique-diagram__direction" markerEnd={`url(#${marker})`} />
          <circle cx="170" cy="44" r="9" /><path d="M170 55V103M170 64 157 45 155 22M170 64 184 45 187 22M170 103 158 147M170 103 184 147" />
          <path d="M214 134V35" className="technique-diagram__direction" markerEnd={`url(#${marker})`} />
          <circle cx="281" cy="82" r="9" /><path d="M278 94 262 116M276 99 294 116M276 99 257 100M262 116 248 136 250 149M262 116 285 134 293 149" />
        </> : <>
          <path d="M10 151H240" className="technique-diagram__surface" />
          <circle cx="55" cy="52" r="9" /><path d="M55 64V105M49 69 38 44 48 23M61 69 72 44 63 23M55 105 43 144 32 148M55 105 68 144 79 148" />
          <circle cx="55" cy="16" r="10" className="technique-diagram__ball" />
          {variant === 'overhead-slam' ? <>
            <circle cx="175" cy="77" r="9" /><path d="M170 88 157 113M170 92 185 115M176 92 196 116M157 113 146 145 136 148M157 113 176 143 189 148" />
            <circle cx="192" cy="139" r="10" className="technique-diagram__ball" />
            <path d="M82 20C123 28 157 72 186 120" className="technique-diagram__direction" markerEnd={`url(#${marker})`} />
          </> : <>
            <circle cx="157" cy="55" r="9" /><path d="M154 67 146 111M155 72 178 62 190 65M158 77 180 74 193 71M146 111 139 145 128 148M146 111 169 145 181 148" />
            <circle cx="211" cy="65" r="9" className="technique-diagram__ball" />
            <path d="M82 17Q147 5 207 49" className="technique-diagram__direction" markerEnd={`url(#${marker})`} />
            <path d="M239 25V146" className="technique-diagram__surface" /><circle cx="237" cy="68" r="15" className="technique-diagram__target" />
          </>}
        </>}
      </g>
    </svg>
    <figcaption>{drop ? 'Step off → vertical rebound → controlled landing' : variant === 'overhead-slam'
      ? 'Both hands overhead → ball down to the floor' : 'Both hands overhead → ball forward to an approved target'}
      <span>Original movement-direction schematic · follow the written setup and safety guidance.</span>
    </figcaption>
  </figure>;
}
