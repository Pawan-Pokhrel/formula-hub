/**
 * The pictures shown beside a shared link: the same plates as on the site, drawn with the few
 * styles next/og understands. Every box that holds more than one thing has to be a flex box.
 */
import { contrast, teamVars, toRgb } from '@/lib/color';

const DARK = [8, 8, 10];
const rgb = (vars, name, alpha = 1) => `rgba(${vars[name].split(' ').join(',')},${alpha})`;
const fill = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex' };
const GRID = 'repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 2px, transparent 2px, transparent 18px)';
const SHADOW = '0 6px 24px rgba(0,0,0,0.45)';

const hero = (size, more) => ({ fontFamily: 'Sora', fontWeight: 800, fontSize: size, lineHeight: 0.95, letterSpacing: '-0.03em', textShadow: SHADOW, ...more });
const script = (size) => ({ fontFamily: 'Yellowtail', fontSize: size, lineHeight: 1, textShadow: SHADOW });

/** The largest a word can be and still fit, for a font as wide as Sora. */
const fit = (text, room, most) => Math.min(most, Math.floor(room / (Math.max(text.length, 3) * 0.74)));

/** On a team's colour the red half would disappear, so there it is all white. */
function Wordmark({ size = 34, plain = false }) {
	return (
		<div style={{ display: 'flex', fontFamily: 'Sora', fontWeight: 800, fontSize: size, letterSpacing: '-0.02em' }}>
			<span>Formula</span>
			<span style={{ color: plain ? '#ffffff' : '#ff2a22' }}>Hub</span>
		</div>
	);
}

const Pill = ({ children }) => (
	<div style={{ display: 'flex', padding: '10px 24px', borderRadius: 99, border: '2px solid rgba(255,255,255,0.28)', background: 'rgba(0,0,0,0.45)', fontSize: 28 }}>{children}</div>
);

const Frame = ({ children, style }) => (
	<div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', overflow: 'hidden', background: '#050506', color: '#fff', fontFamily: 'Poppins', fontWeight: 600, ...style }}>{children}</div>
);

function Plate({ color, right = false }) {
	const vars = teamVars(color);
	return (
		<div style={fill}>
			<div style={{ ...fill, background: `linear-gradient(${right ? 245 : 115}deg, ${rgb(vars, '--t')} 0%, ${rgb(vars, '--c', 0.88)} 55%, ${rgb(vars, '--d')} 100%)` }} />
			<div style={{ ...fill, backgroundImage: `radial-gradient(circle at ${right ? 30 : 70}% 45%, ${rgb(vars, '--l', 0.5)}, transparent 55%)` }} />
			<div style={{ ...fill, backgroundImage: GRID }} />
		</div>
	);
}

const Ghost = ({ color, children, style }) => <div style={{ position: 'absolute', display: 'flex', fontFamily: 'Sora', fontWeight: 800, lineHeight: 0.8, letterSpacing: '-0.05em', color: rgb(teamVars(color), '--d', 0.45), ...style }}>{children}</div>;

/** The bottom of a picture stays dark, so a name on it can be read on any colour. */
const Shade = ({ height = 330 }) => <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height, display: 'flex', background: 'linear-gradient(0deg, rgba(0,0,0,0.78), rgba(0,0,0,0))' }} />;

/* eslint-disable @next/next/no-img-element -- next/image is for pages, this becomes one picture */
const Shot = ({ image, height, style }) => (image ? <img alt="" src={image.src} height={height} width={Math.round((image.width / image.height) * height)} style={{ position: 'absolute', ...style }} /> : null);

const Name = ({ first, last, size, scriptSize, right }) => (
	<div style={{ display: 'flex', flexDirection: 'column', alignItems: right ? 'flex-end' : 'flex-start' }}>
		{first ? <div style={script(scriptSize)}>{first}</div> : null}
		<div style={hero(size)}>{last}</div>
	</div>
);

/** The site itself: a race on its circuit. No team, car or official mark stands for us. */
export function SiteCard({ line }) {
	return (
		<Frame>
			<div style={{ ...fill, backgroundImage: 'radial-gradient(circle at 78% 50%, rgba(225,6,0,0.5), transparent 60%)' }} />
			<div style={{ ...fill, backgroundImage: 'radial-gradient(circle at 5% 0%, rgba(225,6,0,0.4), transparent 45%)' }} />
			<div style={{ ...fill, backgroundImage: GRID }} />
			{line ?
				<svg width="640" height="640" viewBox="-4 -4 108 108" style={{ position: 'absolute', right: -20, top: -90 }}>
					<path d={line} fill="none" stroke="rgba(255,42,34,0.45)" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" />
					<path d={line} fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
				</svg>
			:	null}
			<Shade height={260} />
			<div style={{ ...fill, flexDirection: 'column', justifyContent: 'flex-end', padding: '60px 64px' }}>
				<Wordmark size={104} />
				<div style={{ marginTop: 22, fontSize: 40, lineHeight: 1.25, color: 'rgba(255,255,255,0.9)' }}>Replay a race and see where it was decided</div>
			</div>
		</Frame>
	);
}

export function DriverCard({ color, name, team, number, photo, pills }) {
	const [first, ...rest] = name.split(' ');
	const last = (rest.join(' ') || first).toUpperCase();
	return (
		<Frame>
			<Plate color={color} />
			<Ghost color={color} style={{ fontSize: 560, right: photo ? 330 : 40, top: 50 }}>
				{String(number ?? '')}
			</Ghost>
			<Shot image={photo} height={600} style={{ right: 40, bottom: 0 }} />
			<Shade />
			<div style={{ ...fill, flexDirection: 'column', justifyContent: 'space-between', padding: '48px 60px' }}>
				<Wordmark plain />
				<div style={{ display: 'flex', flexDirection: 'column' }}>
					<div style={{ fontSize: 28, letterSpacing: '0.12em', marginBottom: 8 }}>{team.toUpperCase()}</div>
					<Name first={rest.length ? first : null} last={last} size={fit(last, 860, 132)} scriptSize={92} />
					<div style={{ display: 'flex', gap: 14, marginTop: 28 }}>
						{pills.map((text) => (
							<Pill key={text}>{text}</Pill>
						))}
					</div>
				</div>
			</div>
		</Frame>
	);
}

export function TeamCard({ color, name, position, car, pills }) {
	return (
		<Frame>
			<Plate color={color} />
			<Ghost color={color} style={{ fontSize: 520, right: 40, top: 40 }}>
				{String(position ?? '')}
			</Ghost>
			<div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 120, display: 'flex', borderTop: '2px solid rgba(255,255,255,0.25)', background: `linear-gradient(180deg, transparent, ${rgb(teamVars(color), '--d')})` }} />
			<Shot image={car} height={235} style={{ left: 72, bottom: 50 }} />
			<div style={{ ...fill, flexDirection: 'column', padding: '48px 60px' }}>
				<Wordmark plain />
				<div style={{ ...hero(fit(name, 1080, 124)), marginTop: 46 }}>{name}</div>
				<div style={{ display: 'flex', gap: 14, marginTop: 26 }}>
					{pills.map((text) => (
						<Pill key={text}>{text}</Pill>
					))}
				</div>
			</div>
		</Frame>
	);
}

export function RaceCard({ name, year, line, color, winner, date }) {
	const short = name.replace(/ Grand Prix$/, '');
	return (
		<Frame>
			<div style={{ ...fill, backgroundImage: `radial-gradient(circle at 78% 45%, ${rgb(teamVars(color), '--c', 0.6)}, transparent 60%)` }} />
			<div style={{ ...fill, backgroundImage: 'radial-gradient(circle at 5% 0%, rgba(225,6,0,0.45), transparent 50%)' }} />
			<div style={{ ...fill, backgroundImage: GRID }} />
			{line ?
				<svg width="560" height="560" viewBox="-4 -4 108 108" style={{ position: 'absolute', right: 30, top: 35 }}>
					<path d={line} fill="none" stroke={rgb(teamVars(color), '--c', 0.45)} strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" />
					<path d={line} fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
				</svg>
			:	null}
			<Shade height={300} />
			<div style={{ ...fill, flexDirection: 'column', justifyContent: 'space-between', padding: '48px 60px' }}>
				<Wordmark />
				<div style={{ display: 'flex', flexDirection: 'column' }}>
					<div style={hero(fit(short.length > 11 && short.includes(' ') ? short.split(' ').reduce((a, b) => (a.length > b.length ? a : b)) : short, 760, 128), { maxWidth: 860 })}>{short}</div>
					<div style={{ marginTop: 14, fontSize: 46, color: 'rgba(255,255,255,0.88)' }}>
						{name === short ? String(year) : `Grand Prix ${year}`}
					</div>
					<div style={{ display: 'flex', gap: 14, marginTop: 26 }}>
						{winner ? <Pill>{`Won by ${winner}`}</Pill> : null}
						{date ? <Pill>{date}</Pill> : null}
					</div>
				</div>
			</div>
		</Frame>
	);
}

const WIDE = 660;
const CUT = 120;

function Half({ side, right }) {
	const [first, ...rest] = side.name.split(' ');
	const last = side.car === undefined ? (rest.join(' ') || first).toUpperCase() : side.name;
	const cut = right ? `polygon(${CUT}px 0px, ${WIDE}px 0px, ${WIDE}px 500px, 0px 500px)` : `polygon(0px 0px, ${WIDE}px 0px, ${WIDE - CUT}px 500px, 0px 500px)`;
	return (
		<div style={{ position: 'absolute', top: 0, [right ? 'right' : 'left']: 0, width: WIDE - 3, height: 500, display: 'flex', overflow: 'hidden', clipPath: cut }}>
			<Plate color={side.color} right={right} />
			<Ghost color={side.color} style={{ fontSize: side.photo || side.car ? 380 : 230, top: side.photo || side.car ? 80 : 110, [right ? 'right' : 'left']: 24 }}>
				{String(side.badge ?? '')}
			</Ghost>
			<Shot image={side.photo} height={460} style={{ bottom: 0, [right ? 'left' : 'right']: 76 }} />
			<Shot image={side.car} height={118} style={{ bottom: 42, [right ? 'left' : 'right']: right ? 34 : 92 }} />
			{side.car ? null : <Shade height={260} />}
			<div style={{ ...fill, flexDirection: 'column', justifyContent: side.car ? 'center' : 'flex-end', alignItems: right ? 'flex-end' : 'flex-start', padding: '40px 44px' }}>
				<Name first={side.car === undefined && rest.length ? first : null} last={last} size={fit(last, 500, 78)} scriptSize={62} right={right} />
			</div>
		</div>
	);
}

export function CompareCard({ a, b, score, label }) {
	const readable = (hex) => (contrast(toRgb(hex), DARK) < 3 ? '#ffffff' : hex);
	const number = (value, color) => <div style={{ ...hero(84), color, width: 260, display: 'flex' }}>{String(value)}</div>;
	return (
		<Frame style={{ background: '#0b0b0e' }}>
			<div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 500, display: 'flex', background: '#fff' }} />
			<Half side={a} />
			<Half side={b} right />
			<div style={{ position: 'absolute', left: 44, top: 30, display: 'flex' }}>
				<Wordmark size={30} plain />
			</div>
			<div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 130, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 44px' }}>
				{number(score[0], readable(a.color))}
				<div style={{ display: 'flex', fontSize: 34, textAlign: 'center' }}>{label}</div>
				<div style={{ display: 'flex', width: 260, justifyContent: 'flex-end' }}>
					<div style={{ ...hero(84), color: a.color === b.color ? '#ffffff' : readable(b.color) }}>{String(score[1])}</div>
				</div>
			</div>
		</Frame>
	);
}
