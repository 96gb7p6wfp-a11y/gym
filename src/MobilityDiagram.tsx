import { useId } from 'react';
import { ExerciseMedia } from './ExerciseMedia';
import { getExerciseMedia } from './exercise-media';
import type { MobilityId } from './v10-mobility';

// Original, offline direction sketches. The coloured line shows an easy
// movement path or the points of support. No forced end positions.
type Pose = [headX: number, headY: number, body: string, direction: string, caption: string];
const standing = 'M48 23V55L36 86H30M48 55L59 86H65';
const poses: Record<MobilityId, Pose> = {
  walk: [49,15,'M49 23L45 55L28 79L20 76M45 55L63 67L71 85H78M48 31L31 46L28 56M48 31L60 43L74 40','M55 56H85','Swing arms with easy steps'],
  arms: [48,15,standing+'M15 31H81','M75 41A13 13 0 1 1 87 36','Small, smooth circles'],
  wall: [52,22,'M83 6V88M50 30L47 56L55 86H63M51 36L76 46V18','M65 36V8','Slide up without shrugging'],
  thoracic: [48,15,standing+'M48 31L31 42L57 34M48 31L65 42L39 34','M23 30C4 61 92 61 75 29','Small turn, quiet hips'],
  cuff: [48,15,standing+'M48 31H61V50L81 42M48 31H35V50L15 42','M61 35Q68 30 80 32','Elbow close, turn out'],
  scapular: [41,15,'M41 23V55L31 86H38M41 55L57 86H64M41 31L28 47H62M62 47H92','M66 36H24','Draw gently back'],
  ankle: [52,16,'M89 9V87M49 24L32 51L66 59L51 85H74M32 51L31 84H11M44 30L86 29','M60 49H82','Knee forward, heel down'],
  hips: [50,16,'M50 24L41 58L70 68L51 83H42M41 58L15 65L27 80H36M47 32L27 43L19 57','M23 49Q49 34 74 50','Rotate knees gently'],
  squat: [55,24,'M52 32L31 58L64 63L55 86H70M48 38H86','M18 29V63','Hips back and down'],
  foot: [0,0,'M34 14L29 37Q8 77 32 78H85Q92 74 85 69L59 59L48 39L51 14M13 84H96','M77 67Q59 53 33 67','Heel and both toe bases down'],
  landing: [51,26,'M48 34L34 56L60 67L54 86H72M44 37L24 45L11 56M45 39L73 56','M76 17V46','Settle softly, pause'],
  jump: [48,26,'M48 34V57L39 75H32M48 57L57 75H64M48 42L27 13M48 42L69 13M20 88H75','M83 69V18','Rise gently, reset fully'],
  ramp: [0,0,'M12 82V69H35V56H58V43H81V30H96','M15 51L73 16','Start light, build in steps'],
  pec: [50,15,standing+'M15 12V85M50 32L19 42V20M48 31L64 53','M63 41H87','Step through gently'],
  shoulder: [48,15,standing+'M33 31H61L73 39L52 37L24 33M32 31L32 47L54 41','M65 24H30','Support arm across chest'],
  lat: [54,41,'M45 44L18 53L27 86H37M44 47L84 47M76 51H96V87','M49 59H13','Hands supported, hips back'],
  breathing: [18,75,'M27 78H58V47H87M87 31V86M13 86H89M29 77L38 64L45 73','M38 61V39','Feet supported, ribs move easily'],
  hipFlexor: [51,15,'M51 23V55L37 85H10M51 55L78 57V85H88M51 33L60 49L72 55','M43 69H64','Small shift forward'],
  hamstring: [52,23,'M47 30L30 55L29 86H41M30 55L79 69L83 60M43 35L59 59M68 72H91V86','M57 11Q72 16 75 30','Heel supported, gentle hinge'],
  glute: [38,20,'M35 28L26 56H66V85H79M26 56L44 43L63 53L68 49M10 60H45M20 60V86M32 35L50 49','M45 18Q55 21 59 32','Ankle above opposite knee'],
  quad: [51,15,'M84 9V88M51 23V55L54 86H65M51 55L44 73L23 53L16 57M51 31L29 38L23 53M51 31H82','M32 71L18 61','Use support, keep knees close'],
  calf: [59,17,'M88 8V86M55 25L37 54L11 85H27M37 54L67 61L61 85H75M52 30L86 26','M64 45H82','Gentle lean, heel stays down'],
  balance: [47,14,'M86 10V87M47 22V54L45 85H54M47 54L64 64L61 76H67M47 31L84 31M47 31L25 44','M73 80V65','Use support, lift one foot'],
  trunk: [21,71,'M28 75H56V42H80M56 75L89 64M35 75L9 42M35 75V35M9 85H95','M64 49L86 58','Reach opposite arm and heel'],
};

export function MobilityDiagram({ id, name }: { id: MobilityId; name: string }) {
  const marker = useId();
  if (getExerciseMedia(name)) return <ExerciseMedia exercise={name} />;
  const [x, y, body, direction, caption] = poses[id];
  return <figure className="mobility-diagram">
    <svg viewBox="0 0 104 96" role="img" aria-label={name + ' · ' + caption}>
      <defs><marker id={marker} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
        <path d="M0 0 6 3 0 6Z" fill="var(--accent)" /></marker></defs>
      <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        {x > 0 && <circle cx={x} cy={y} r="7" />}
        <path d={body} />
        <path d={direction} stroke="var(--accent)" strokeWidth="2" markerEnd={'url(#' + marker + ')'} />
      </g>
    </svg>
    <figcaption>{caption}</figcaption>
  </figure>;
}
