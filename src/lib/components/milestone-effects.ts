import type { SolveCelebration } from '#lib/progress/activity.js';
import type { SolveGroup } from '#lib/progress/solve-milestones.js';

export type MilestoneKind = SolveCelebration['milestone'] | SolveGroup['kind'] | 'trophy';
type Shape = 'foil' | 'ribbon' | 'star' | 'spark';

const gold = ['#fff9d9', '#ffcc55', '#b36015'];
const copper = ['#ffe2bf', '#ff9261', '#b53e22'];
const ice = ['#e4fcff', '#74cfff', '#2760ae'];
const jade = ['#dafff1', '#55deae', '#138375'];
const violet = ['#f6eaff', '#ba95ff', '#7744b8'];
const palette: Record<MilestoneKind, string[][]> = {
	solve: [ice, jade, copper], bonus: [gold, copper, gold], streak: [copper, gold],
	solves: [gold, ice, copper], challenge: [ice, ice, gold], debug: [jade, ice],
	days: [gold, copper, violet], range: [ice, jade, gold], trophy: [gold, gold, jade, violet]
};
const circle = Math.PI * 2;
const points = Array.from({ length: 11 }, (_, i) => {
	const angle = (i / 10 - .25) * circle;
	const radius = i % 2 ? .49 : 1;
	return [Math.cos(angle) * radius, Math.sin(angle) * radius];
});

interface Particle {
	shape: Shape;
	colours: string[];
	start: number;
	duration: number;
	x: number;
	y: number;
	vx: number;
	vy: number;
	depth: number;
	spin: number;
	roll: number;
	size: number;
	drag: number;
	gravity: number;
}

// Work in fractions of the viewport. Keep the blooms above the card when
// there isn't enough space on either side for the desktop arrangement.
function show(kind: MilestoneKind, seed: string, width: number, height: number) {
	let state = 0;
	for (const char of seed) state = (Math.imul(state, 31) + char.charCodeAt(0)) >>> 0;
	function random() {
		state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
		return state / 4294967296;
	}
	const pieces: Particle[] = [];
	const colours = palette[kind];
	const compact = width < 650;
	const count = (n: number) => Math.round(n * (compact ? .7 : 1));
	function emit(shape: Shape, start: number, x: number, y: number, vx: number, vy: number,
		fan: boolean, paint = colours[Math.floor(random() * colours.length)]) {
		pieces.push({
			shape, colours: paint, start, duration: (fan ? 1.8 : .85) + random() * .56,
			x, y, vx, vy, depth: random() - .5, roll: random() * circle,
			spin: (4 + random() * 6) * (random() > .5 ? 1 : -1),
			size: (.66 + random() * .76) * (compact ? .85 : 1),
			drag: fan ? .46 : 2.1, gravity: fan ? 1.22 : .45
		});
	}
	function fans(n: number, launch: number, main: Shape) {
		for (const side of [-1, 1]) {
			for (let i = 0; i < count(n); i++) {
				const speed = random();
				const shape = i % 8 === 0 ? 'ribbon' : i % 6 === 0 ? 'star' : main;
				emit(shape, launch + random() * .23, side === 1 ? 0 : 1, .81,
					side * (.055 + .79 * speed), -1.2 - .46 * random() - .16 * speed, true);
			}
		}
	}
	function bloom(x: number, y: number, start: number, paint: string[], main: Shape = 'spark') {
		const n = count(38);
		const offset = random() * circle;
		for (let i = 0; i < n; i++) {
			const angle = offset + circle * i / n;
			const speed = (.4 + random() * .29) * Math.min(width, height);
			emit(i % 7 === 0 ? 'star' : main, start + random() * .05, x, compact ? .105 : y,
				Math.cos(angle) * speed / width, Math.sin(angle) * speed / height - .1, false, paint);
		}
	}

	switch (kind) {
		case 'solve': fans(24, 0, 'foil'); break;
		case 'streak': fans(42, 0, 'spark'); fans(15, .24, 'foil'); break;
		case 'bonus': fans(41, 0, 'foil'); bloom(.5, .1, .72, gold); break;
		case 'solves': fans(33, 0, 'foil'); fans(13, .26, 'star'); break;
		case 'challenge': fans(32, 0, 'spark'); bloom(.2, .25, .57, ice); bloom(.8, .3, .8, gold); break;
		case 'debug': bloom(.2, .42, 0, jade, 'foil'); bloom(.8, .29, .22, ice, 'foil'); fans(26, .31, 'foil'); break;
		case 'days': fans(30, 0, 'foil'); bloom(.25, .18, .42, copper); bloom(.75, .18, .54, gold); break;
		case 'range': colours.forEach((c, i) => bloom(.18 + .32 * i, i === 1 ? .1 : .35, i * .22, c)); break;
		case 'trophy':
			fans(52, 0, 'foil');
			bloom(.2, .26, .44, gold);
			bloom(.8, .26, .66, gold);
			bloom(.5, .09, .92, gold);
			fans(19, .84, 'star');
	}
	return pieces.sort((a, b) => a.depth - b.depth);
}

// A folded five-point star. Opposite faces pick up the light as it tumbles.
function star(ctx: CanvasRenderingContext2D, colours: string[], turn: number) {
	ctx.scale(10 * (.12 + .88 * Math.abs(Math.cos(turn))), 10);
	for (let i = 0; i < 10; i++) {
		ctx.beginPath();
		ctx.moveTo(0, 0);
		ctx.lineTo(points[i][0], points[i][1]);
		ctx.lineTo(points[i + 1][0], points[i + 1][1]);
		ctx.closePath();
		const light = Math.cos(i * circle / 10 + turn) + (i % 2 ? .44 : -.44);
		ctx.strokeStyle = ctx.fillStyle = colours[light > .6 ? 0 : light < -.6 ? 2 : 1];
		ctx.lineWidth = .05;
		ctx.fill();
		ctx.stroke();
	}
}

// Project the two edges of a twisting strip. The back of the foil is darker.
function ribbon(ctx: CanvasRenderingContext2D, colours: string[], turn: number) {
	let left = 0, right = 0;
	for (let i = 0; i <= 16; i++) {
		const angle = i * .59 + turn;
		const centre = Math.sin(angle * .8) * 6;
		const width = Math.cos(angle) * 4;
		if (i) {
			ctx.fillStyle = colours[width < 0 ? 2 : width > 3 ? 0 : 1];
			ctx.beginPath();
			ctx.moveTo(left, i * 3 - 27);
			ctx.lineTo(right, i * 3 - 27);
			ctx.lineTo(centre + width, i * 3 - 23.6);
			ctx.lineTo(centre - width, i * 3 - 23.6);
			ctx.fill();
		}
		left = centre - width;
		right = centre + width;
	}
}

function draw(ctx: CanvasRenderingContext2D, p: Particle, t: number, width: number, height: number) {
	const { drag, gravity, colours, spin } = p;
	// Exact motion for linear drag and gravity keeps the trajectory independent of frame rate.
	const damping = Math.exp(-drag * t);
	const travel = (1 - damping) / drag;
	const fall = gravity * (t - travel) / drag;
	const turn = p.roll + spin * t;
	// Front and back pieces begin at the same launch point. The closer ones
	// grow, accelerate across the picture and pass in front of the others.
	const vz = .72 * p.depth;
	const scale = 1 / (1 - vz * travel);
	const x = width * (.5 + (p.x + p.vx * travel - .5) * scale);
	const y = height * (.5 + (p.y + p.vy * travel + fall - .5) * scale);
	if (x < -55 || x > width + 55 || y < -55 || y > height + 55) return;
	ctx.save();
	ctx.globalAlpha = Math.min(1, t * 28, (p.duration - t) * 3);
	ctx.translate(x, y);
	ctx.scale(scale * p.size, scale * p.size);
	if (p.shape === 'spark') {
		const vx = (width * p.vx + (x - width / 2) * vz) * damping;
		const vy = (height * p.vy + (y - height / 2) * vz) * damping + height * gravity * travel;
		ctx.rotate(Math.atan2(vy, vx));
		const length = Math.min(82, Math.hypot(vx, vy) * Math.min(t, .14));
		const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 12);
		glow.addColorStop(0, colours[1] + '9e');
		glow.addColorStop(1, colours[1] + '00');
		ctx.fillStyle = glow;
		ctx.fillRect(-12, -12, 24, 24);
		ctx.fillStyle = colours[1];
		ctx.beginPath();
		ctx.moveTo(-length, 0);
		ctx.lineTo(0, 1.5);
		ctx.lineTo(0, -1.5);
		ctx.fill();
		if (length > 16) {
			ctx.fillRect(-length * 1.08, -1, 1.9, 1.9);
			ctx.fillRect(-length * 1.22, -.6, 1.2, 1.2);
		}
		ctx.fillStyle = colours[0];
		ctx.beginPath();
		ctx.arc(0, 0, 2, 0, circle);
		ctx.fill();
	} else {
		ctx.rotate(p.roll + spin * t * (p.shape === 'ribbon' ? .18 : .56));
		if (p.shape === 'star') star(ctx, colours, turn);
		else if (p.shape === 'ribbon') ribbon(ctx, colours, turn);
		else {
			const tilt = Math.cos(turn);
			ctx.scale(Math.abs(tilt) + .08, 1);
			ctx.fillStyle = colours[tilt < 0 ? 2 : 1];
			ctx.fillRect(-4, -6, 8, 12);
			ctx.fillStyle = colours[0];
			ctx.fillRect(-4, -6, 8, tilt < 0 ? 1 : 3);
		}
	}
	ctx.restore();
}

export function playMilestone(canvas: HTMLCanvasElement, kind: MilestoneKind, seed: string) {
	const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
	if (motion.matches || document.hidden) return;
	const ctx = canvas.getContext('2d');
	if (!ctx) return;
	let frame = 0;
	let started: number | undefined;
	let pieces: Particle[];
	let width = 0, height = 0;
	function stop() {
		cancelAnimationFrame(frame);
		document.removeEventListener('visibilitychange', stop);
		motion.removeEventListener('change', stop);
		canvas.width = canvas.height = 0;
	}
	const paint = (now: number) => {
		const elapsed = (now - (started ??= now)) / 1000;
		if (canvas.clientWidth !== width || canvas.clientHeight !== height) {
			width = canvas.clientWidth;
			height = canvas.clientHeight;
			if (!width || !height) return stop();
			// Bound the drawing buffer, including on large Retina displays.
			const ratio = Math.min(window.devicePixelRatio, 2, Math.sqrt(2_100_000 / (width * height)));
			canvas.width = width * ratio;
			canvas.height = height * ratio;
			ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
			pieces = show(kind, seed, width, height);
		}
		if (!pieces) return stop();
		ctx.clearRect(0, 0, width, height);
		let playing = false;
		for (const piece of pieces) {
			const age = elapsed - piece.start;
			if (age > piece.duration) continue;
			playing = true;
			if (age > 0) draw(ctx, piece, age, width, height);
		}
		if (playing) frame = requestAnimationFrame(paint);
		else stop();
	};
	document.addEventListener('visibilitychange', stop);
	motion.addEventListener('change', stop);
	frame = requestAnimationFrame(paint);
	return stop;
}
