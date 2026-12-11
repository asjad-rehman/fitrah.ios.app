import { Circle, Ellipse, G, Path } from 'react-native-svg';
import { LOOKS, SKIN, SKIN_DARK, type Wear } from './look';
import { BODY, along, lerp, solve, type Pose, type XY } from './rig';

/** The whole figure from its right side. `x` is where the heels rest, `floor` the ground. */
export function SideFigure({
  pose,
  x,
  floor,
  wear,
}: {
  pose: Pose;
  x: number;
  floor: number;
  wear: Wear;
}) {
  const look = LOOKS[wear];
  const s = solve(pose);
  const at = ([px, py]: XY): XY => [x + px, floor - py];
  const line = (...points: XY[]) =>
    points
      .map((p, i) => {
        const [px, py] = at(p);
        return `${i ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`;
      })
      .join(' ');
  const limb = (d: string, width: number, color: string, key?: string) => (
    <Path
      key={key}
      d={d}
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  );
  const between = (a: XY, b: XY, t: number): XY => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  const hem = wear === 'scarf' ? 0.93 : 0.62;
  const chest = between(s.hip, s.shoulder, 0.9);
  const [hx, hy] = at(s.head);
  const turn = 90 - pose.head;

  const arm = (elbow: XY, hand: XY, cloth: string, skin: string, edge = false) => {
    const cuff = between(elbow, hand, 0.84);
    const tip = along(
      hand,
      (Math.atan2(hand[1] - elbow[1], hand[0] - elbow[0]) * 180) / Math.PI,
      5,
    );
    return (
      <G>
        {limb(line(cuff, hand, tip), 8.5, skin)}
        {edge ? limb(line(s.shoulder, elbow, cuff), 17, look.clothDark) : null}
        {limb(line(s.shoulder, elbow, cuff), 13.5, cloth)}
      </G>
    );
  };
  const leg = (dx: number, cloth: string, under: string, skin: string) => {
    const move = ([px, py]: XY): XY => [px + dx, py];
    const knee = move(s.knee);
    const ankle = move(pose.ankle);
    return (
      <G>
        {limb(line(ankle, move(pose.ball), move(pose.toe)), 8.5, skin)}
        {limb(line(knee, ankle), 13, under)}
        {limb(line(s.hip, knee, between(knee, ankle, hem)), wear === 'scarf' ? 27 : 24, cloth)}
      </G>
    );
  };

  return (
    <G>
      {leg(5, look.clothDark, look.headDark, SKIN_DARK)}
      {arm(s.farElbow, pose.farHand, look.clothDark, SKIN_DARK)}
      {leg(0, look.cloth, look.under, SKIN)}
      {limb(line(s.hip, chest), 33, look.cloth)}
      {limb(line(s.shoulder, along(s.shoulder, pose.head, 13)), 11, SKIN)}
      <G transform={`rotate(${turn} ${hx} ${hy})`}>
        <Ellipse cx={hx + BODY.headR - 0.5} cy={hy + 2} rx={3.4} ry={2.6} fill={SKIN} />
        <Circle cx={hx} cy={hy} r={BODY.headR} fill={SKIN} />
        {wear === 'cap' ? (
          <G>
            <Ellipse cx={hx - 6} cy={hy + 3.5} rx={2.4} ry={3.8} fill={SKIN_DARK} opacity={0.55} />
            <Path
              d={`M${hx - 15} ${hy - 1} Q${hx - 16} ${hy - 17} ${hx} ${hy - 17} Q${hx + 14} ${hy - 17} ${hx + 13.5} ${hy - 6} Z`}
              fill={look.head}
            />
            <Path
              d={`M${hx - 15} ${hy - 1} L${hx + 13.5} ${hy - 6}`}
              stroke={look.headDark}
              strokeWidth={3}
              strokeLinecap="round"
            />
          </G>
        ) : (
          <Path
            d={`M${hx + 9} ${hy - 13} Q${hx - 4} ${hy - 22} ${hx - 14} ${hy - 12} Q${hx - 22} ${hy} ${hx - 19} ${hy + 24} Q${hx - 6} ${hy + 34} ${hx + 11} ${hy + 25} Q${hx + 13} ${hy + 16} ${hx + 7} ${hy + 12} Q${hx - 2} ${hy + 2} ${hx + 9} ${hy - 13} Z`}
            fill={look.head}
          />
        )}
      </G>
      {arm(s.elbow, pose.hand, look.cloth, SKIN, true)}
    </G>
  );
}
