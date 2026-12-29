import React from 'react';
import {useCurrentFrame} from 'remotion';

const INK = '#1B2438';

// 발끝이 (0,0), 키 약 150인 캐릭터들
const Face = ({y, gap = 17, cheek = '#FF9DB0', blink, r = 6}) => (
	<g>
		<ellipse cx={-gap} cy={y} rx={r} ry={blink ? 1.2 : r * 1.15} fill={INK} />
		<ellipse cx={gap} cy={y} rx={r} ry={blink ? 1.2 : r * 1.15} fill={INK} />
		<circle cx={-gap - 13} cy={y + 13} r={7} fill={cheek} opacity={0.85} />
		<circle cx={gap + 13} cy={y + 13} r={7} fill={cheek} opacity={0.85} />
		<path d={`M-8 ${y + 11} Q0 ${y + 21} 8 ${y + 11}`} fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
	</g>
);

const Snowman = ({blink, wave}) => (
	<g>
		<path d="M-44 -48 L-70 -72 M-62 -65 L-74 -60" stroke="#7A5136" strokeWidth={6} strokeLinecap="round" />
		<g transform={`rotate(${wave} 44 -48)`}><path d="M44 -48 L70 -76 M62 -67 L74 -64" stroke="#7A5136" strokeWidth={6} strokeLinecap="round" /></g>
		<circle cx={0} cy={-42} r={44} fill="#fff" />
		<circle cx={0} cy={-100} r={36} fill="#fff" />
		<Face y={-104} blink={blink} gap={14} r={5} />
		<path d="M-34 -76 Q0 -58 34 -76 L32 -62 Q0 -44 -32 -62Z" fill="#E5484D" />
		<path d="M14 -60 L30 -56 L26 -28 L10 -32Z" fill="#C9353B" />
		<circle cx={-4} cy={-38} r={4.5} fill={INK} /><circle cx={-4} cy={-20} r={4.5} fill={INK} />
		<rect x={-32} y={-136} width={64} height={9} rx={4} fill={INK} /><rect x={-21} y={-166} width={42} height={34} rx={4} fill={INK} />
		<rect x={-21} y={-144} width={42} height={8} fill="#E5484D" />
	</g>
);

const Penguin = ({blink, wave}) => (
	<g>
		<ellipse cx={-20} cy={-5} rx={19} ry={8} fill="#FF9F1C" /><ellipse cx={20} cy={-5} rx={19} ry={8} fill="#FF9F1C" />
		<g stroke="#fff" strokeWidth={4}>
			<g transform={`rotate(${-wave} -42 -84)`}><ellipse cx={-54} cy={-62} rx={11} ry={32} fill="#2B3A5C" transform="rotate(18 -54 -62)" /></g>
			<g transform={`rotate(${wave} 42 -84)`}><ellipse cx={54} cy={-62} rx={11} ry={32} fill="#2B3A5C" transform="rotate(-18 54 -62)" /></g>
			<path d="M0 -146 C40 -146 54 -106 54 -62 C54 -22 34 -6 0 -6 C-34 -6 -54 -22 -54 -62 C-54 -106 -40 -146 0 -146Z" fill="#2B3A5C" />
		</g>
		<path d="M0 -100 C10 -122 40 -118 38 -90 C44 -40 30 -14 0 -14 C-30 -14 -44 -40 -38 -90 C-40 -118 -10 -122 0 -100Z" fill="#fff" />
		<ellipse cx={-16} cy={-90} rx={5.5} ry={blink ? 1.2 : 6.5} fill={INK} /><ellipse cx={16} cy={-90} rx={5.5} ry={blink ? 1.2 : 6.5} fill={INK} />
		<circle cx={-27} cy={-76} r={7} fill="#FF9DB0" /><circle cx={27} cy={-76} r={7} fill="#FF9DB0" />
		<path d="M-10 -82 L10 -82 L0 -69Z" fill="#FF9F1C" />
		<path d="M-50 -58 Q0 -38 50 -58 L49 -44 Q0 -24 -49 -44Z" fill="#FFD43B" /><path d="M-30 -46 L-14 -42 L-18 -14 L-34 -18Z" fill="#F2BE14" />
	</g>
);

const Sprout = ({blink, wave}) => (
	<g>
		<g transform={`rotate(${wave * 0.5} 0 -88)`}>
			<path d="M0 -86 L0 -122" stroke="#1F7A43" strokeWidth={8} strokeLinecap="round" />
			<path d="M0 -116 C-10 -156 -50 -158 -62 -144 C-54 -118 -26 -106 0 -116Z" fill="#1F8F4D" stroke="#fff" strokeWidth={4} />
			<path d="M0 -116 C10 -156 50 -158 62 -144 C54 -118 26 -106 0 -116Z" fill="#2FAE62" stroke="#fff" strokeWidth={4} />
		</g>
		<path d="M0 -94 C36 -94 52 -66 52 -44 C52 -16 30 -2 0 -2 C-30 -2 -52 -16 -52 -44 C-52 -66 -36 -94 0 -94Z" fill="#FFF3D6" />
		<Face y={-50} blink={blink} />
	</g>
);

const Blossom = ({blink, wave}) => (
	<g>
		<path d="M0 -50 L0 -2" stroke="#2F9E5B" strokeWidth={9} strokeLinecap="round" />
		<path d="M0 -14 C14 -40 40 -38 48 -28 C40 -12 18 -6 0 -14Z" fill="#2F9E5B" />
		<path d="M0 -10 C-14 -34 -40 -32 -48 -22 C-40 -6 -18 -2 0 -10Z" fill="#38B469" />
		<g transform={`rotate(${wave * 0.6} 0 -92)`}>
			{[0, 72, 144, 216, 288].map((a) => <path key={a} transform={`translate(0 -92) rotate(${a})`} d="M0 0 C-34 -18 -30 -58 -8 -62 L0 -53 L8 -62 C30 -58 34 -18 0 0Z" fill="#FFF1F6" stroke="#F0568F" strokeWidth={3} />)}
			<circle cx={0} cy={-92} r={33} fill="#FFD9E6" />
			<Face y={-97} blink={blink} gap={12} r={5} cheek="#FF6FA0" />
		</g>
	</g>
);

const Ladybug = ({blink, wave}) => (
	<g>
		<path d="M-24 -10 L-30 0 M24 -10 L30 0" stroke={INK} strokeWidth={8} strokeLinecap="round" />
		<g transform={`rotate(${wave * 0.5} 0 -120)`}><path d="M-14 -124 Q-20 -148 -34 -150 M14 -124 Q20 -148 34 -150" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" /><circle cx={-35} cy={-150} r={7} fill="#E5383B" /><circle cx={35} cy={-150} r={7} fill="#E5383B" /></g>
		<ellipse cx={0} cy={-50} rx={58} ry={46} fill="#E5383B" stroke="#fff" strokeWidth={4} />
		<path d="M0 -80 L0 -6" stroke={INK} strokeWidth={5} />
		{[[-34, -52, 9], [34, -52, 9], [-20, -24, 8], [20, -24, 8]].map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill={INK} />)}
		<ellipse cx={0} cy={-100} rx={40} ry={32} fill="#FFE8D2" stroke={INK} strokeWidth={5} />
		<Face y={-105} blink={blink} gap={14} r={5} />
	</g>
);

const Sun = ({blink, wave}) => (
	<g>
		<g transform={`rotate(${wave * 1.5} 0 -76)`}>{Array.from({length: 10}, (_, i) => <path key={i} transform={`translate(0 -76) rotate(${i * 36})`} d="M-13 -50 L0 -76 L13 -50Z" fill="#FF7A1A" />)}</g>
		<circle cx={0} cy={-76} r={50} fill="#FFE066" stroke="#fff" strokeWidth={4} />
		<Face y={-82} blink={blink} />
	</g>
);

const Maple = ({blink, wave}) => (
	<g transform={`rotate(${wave * 0.5} 0 0)`}>
		<path d="M0 -40 L0 0" stroke="#7A3E1D" strokeWidth={8} strokeLinecap="round" />
		<path d="M0 -152 L17 -118 L38 -128 L36 -98 L70 -96 L52 -70 L60 -44 L24 -42 L0 -26 L-24 -42 L-60 -44 L-52 -70 L-70 -96 L-36 -98 L-38 -128 L-17 -118Z" fill="#D9480F" stroke="#fff" strokeWidth={4} strokeLinejoin="round" />
		<Face y={-82} blink={blink} cheek="#FFC078" />
	</g>
);

const MONTHS = {
	1: ['#5BB8F5', Snowman], 2: ['#A78BFA', Penguin], 3: ['#6FD08C', Sprout], 4: ['#FF8FB8', Blossom],
	5: ['#FFD43B', Ladybug], 6: ['#2EC4B6', Sun], 7: ['#3D8BFD', Sun], 8: ['#22B8CF', Sun],
	9: ['#E9B872', Maple], 10: ['#F59F4C', Maple], 11: ['#C08A6B', Maple], 12: ['#7FA7D9', Snowman],
};
const lookup = (label) => MONTHS[parseInt(label, 10)] ?? ['#4C78F0', null];
export const monthColor = (label) => lookup(label)[0];

export const SeasonCharacter = ({label, x, y, size = 1, seed = 0}) => {
	const frame = useCurrentFrame();
	const Shape = lookup(label)[1];
	if (!Shape) return null;
	const t = frame + seed * 11;
	const hop = Math.abs(Math.sin(t / 9));
	const squash = 1 - 0.05 * (1 - hop);
	return (
		<g transform={`translate(${x} ${y - hop * 9 * size}) scale(${size * (2 - squash)} ${size * squash})`}>
			<Shape blink={t % 70 < 5} wave={Math.sin(t / 6) * 12} />
		</g>
	);
};
