// One complete turntable oscillation, rendered in Blender. The resting pose
// and the poster share frame zero, so slow networks never show a blank slot.
const size = 256;
const columns = 6;
const frames = 24;
const period = 4.8;
const tau = 2 * Math.PI;
type Context = CanvasRenderingContext2D;
const gold = '#ffbf3c';

function pose(ctx: Context, sheet: HTMLImageElement, index: number) {
	ctx.clearRect(0, 0, size, size);
	ctx.drawImage(sheet, index % columns * size, Math.floor(index / columns) * size,
		size, size, 0, 0, size, size);
}

// Sample just the front pose. Find the predominant enamel (excluding gold
// trim and the navy plinth), plus two bright edges to catch the light on.
function finish(ctx: Context, id: string) {
	const phase = Array.from(id).reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 997, 0) / 997;
	const glints = [{ x: 85, y: 51, score: 0 }, { x: 179, y: 87, score: 0 }];
	const enamel = ['#ff674c', '#57d7a8', '#4fb9ff', '#be82ff'];
	const weights = [0, 0, 0, 0];
	try {
		const pixels = ctx.getImageData(0, 0, size, 188).data;
		for (let y = 16; y < 188; y += 4) {
			for (let x = 16; x < 240; x += 4) {
				const i = (y * size + x) * 4;
				if (pixels[i + 3] < 224) continue;
				const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
				const spot = glints[x < 128 ? 0 : 1];
				const score = r + g + b - .6 * Math.hypot(x - (x < 128 ? 70 : 184), y - 54);
				if (score > spot.score) Object.assign(spot, { x, y, score });
				const saturation = Math.max(r, g, b) - Math.min(r, g, b);
				if (saturation < 54 || (r > g && g > b && g > .54 * r)) continue;
				const index = r >= b && r >= g ? 0 : g >= b ? 1 : g > r ? 2 : 3;
				weights[index] += saturation;
			}
		}
	} catch { /* The same-origin artwork can still animate if canvas reads are disabled. */ }
	const peak = Math.max(...weights);
	return { glints, phase, colour: peak > 4000 ? enamel[weights.indexOf(peak)] : gold };
}

function glow(ctx: Context, x: number, y: number, radius: number, colour: string) {
	const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
	gradient.addColorStop(0, colour);
	gradient.addColorStop(1, colour + '00');
	ctx.fillStyle = gradient;
	ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function glint(ctx: Context, x: number, y: number, radius: number, colour: string) {
	ctx.save();
	ctx.translate(x, y);
	ctx.rotate(.22);
	const behind = ctx.globalCompositeOperation === 'destination-over';
	if (!behind) glow(ctx, 0, 0, radius * 1.25, colour);
	ctx.beginPath();
	ctx.moveTo(0, -radius);
	for (let i = 0; i < 4; i++) {
		ctx.quadraticCurveTo(radius * .09, -radius * .09, radius, 0);
		ctx.rotate(Math.PI / 2);
	}
	ctx.fillStyle = '#fffff2';
	ctx.fill();
	if (behind) glow(ctx, 0, 0, radius * 1.25, colour);
	ctx.restore();
}

// A comet rises round the statuette. Draw the rear half of its elliptical
// orbit behind the actual silhouette, even through spaces in the sculpture.
function orbit(ctx: Context, progress: number, colour: string, offset: number) {
	const tail = 22;
	const strength = Math.min(1, progress * 6, (1 - progress) * 6);
	const angle = offset + progress * tau * 1.5;
	ctx.lineCap = 'round';
	let lastX = 0, lastY = 0;
	for (let i = tail; i >= 0; i--) {
		const a = angle - i * .104;
		const depth = Math.sin(a);
		const x = 128 + 105 * Math.cos(a);
		const y = 183 - 126 * progress + i * 1.4 + 22 * depth - (x - 128) * .14;
		if (i < tail) {
			ctx.globalCompositeOperation = depth < 0 ? 'destination-over' : 'source-over';
			const intensity = strength * (1 - i / tail) * (.72 + .28 * depth);
			ctx.beginPath();
			ctx.moveTo(lastX, lastY);
			ctx.lineTo(x, y);
			ctx.globalAlpha = intensity * .48;
			ctx.lineWidth = 4 * (1 - i / tail);
			ctx.strokeStyle = colour;
			ctx.stroke();
			ctx.globalAlpha = intensity;
			ctx.lineWidth = 1.4;
			ctx.strokeStyle = '#fff6d9';
			ctx.stroke();
			if (!i) glint(ctx, x, y, 10 + 3 * depth, colour);
		}
		lastX = x;
		lastY = y;
	}
}

function draw(ctx: Context, sheet: HTMLImageElement, material: ReturnType<typeof finish>, time: number, reveal: boolean) {
	const { colour, phase, glints } = material;
	const first = reveal && time < period;
	const cycle = time % period;
	const turn = first ? 1.12 : 1.68;
	const burst = first ? Math.max(0, Math.min(1, (turn + .7 - cycle) / .8)) : 0;
	const entrance = Math.min(1, time * 4);
	pose(ctx, sheet, Math.round(Math.min(cycle / turn, 1) * frames) % frames);
	if (!time) return;
	ctx.save();

	// A soft reflection across the enamel as the sculpture settles.
	const sweep = (cycle - turn + .14) / .84;
	if (sweep > 0 && sweep < 1) {
		const x = -170 + sweep * 510;
		const light = ctx.createLinearGradient(x, 0, x + 112, 43);
		light.addColorStop(0, '#fff7e100');
		light.addColorStop(.48, '#fff7e18c');
		light.addColorStop(.62, '#ffffff30');
		light.addColorStop(1, '#ffffff00');
		ctx.fillStyle = light;
		ctx.globalAlpha = first ? .82 : .48;
		ctx.globalCompositeOperation = 'source-atop';
		ctx.fillRect(0, 0, size, size);
	}
	if (cycle < turn) {
		orbit(ctx, cycle / turn, gold, .4);
		if (first) orbit(ctx, cycle / turn, colour, Math.PI + .4);
	} else {
		ctx.globalCompositeOperation = 'source-over';
		glints.forEach(({ x, y }, i) => {
			const pulse = (cycle - turn - (i ? 1.79 : .33)) / .38;
			if (Math.abs(pulse) >= 1) return;
			ctx.globalAlpha = Math.cos(pulse * Math.PI / 2) ** 2;
			glint(ctx, x, y, 12 + ctx.globalAlpha * (first ? 10 : 5), i ? colour : gold);
		});
	}

	ctx.globalCompositeOperation = 'destination-over';
	for (let i = 0; i < (burst ? 18 : 10); i++) {
		const t = (time / (2.5 + i % 3) + phase + i * .618) % 1;
		const x = 128 + (i % 2 ? 1 : -1) * (84 + 24 * Math.sin(t * 4 + i));
		const y = 213 - 198 * t;
		ctx.globalAlpha = entrance * Math.sin(t * Math.PI) ** 2 * (i < 10 ? 1 : burst);
		if (i % 3 === 0) glint(ctx, x, y, 5 + 3 * ctx.globalAlpha, i % 2 ? colour : gold);
		else {
			ctx.fillStyle = i % 2 ? colour : gold;
			ctx.beginPath();
			ctx.arc(x, y, i % 3, 0, tau);
			ctx.fill();
		}
	}
	ctx.globalAlpha = entrance * (.24 + .3 * burst + .06 * Math.cos(cycle * tau / period));
	glow(ctx, 128, 121, 121, colour);
	ctx.restore();
}

export function playTrophy(canvas: HTMLCanvasElement, src: string, id: string, reveal: boolean): () => void {
	const parent = canvas.parentElement;
	const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
	const ctx = canvas.getContext('2d');
	if (!parent || !ctx) return () => {};
	let disposed = false;
	let visible = !('IntersectionObserver' in window);
	let image: HTMLImageElement | undefined;
	let material: ReturnType<typeof finish> | undefined;
	let frame = 0;
	let elapsed = 0;
	let last = 0;

	const paint = (now: number) => {
		if (!image || !material) return;
		// Let the front pose linger. Only the much slower glints move then.
		const fps = elapsed % period > 2.5 ? 15 : 30;
		if (!last || now - last >= 1000 / fps - 1) {
			if (last) elapsed += (now - last) / 1000;
			last = now;
			draw(ctx, image, material, elapsed, reveal);
			if (!elapsed) parent.dataset.playing = 'true';
		}
		frame = requestAnimationFrame(paint);
	};
	const reset = () => {
		cancelAnimationFrame(frame);
		frame = last = elapsed = 0;
		if (image) {
			image.onload = null;
			image.removeAttribute('src');
		}
		image = material = undefined;
		delete parent.dataset.playing;
		canvas.width = canvas.height = 0;
	};
	const update = () => {
		if (disposed) return;
		if (motion.matches) return reset();
		if (!visible || document.hidden) {
			cancelAnimationFrame(frame);
			frame = last = 0;
			return;
		}
		if (!image) {
			const sheet = new Image();
			image = sheet;
			sheet.decoding = 'async';
			sheet.onload = () => {
				if (sheet.naturalWidth !== size * columns || sheet.naturalHeight !== size * frames / columns) return;
				canvas.width = canvas.height = size;
				pose(ctx, sheet, 0);
				material = finish(ctx, id);
				update();
			};
			sheet.src = src;
		} else if (material && !frame) frame = requestAnimationFrame(paint);
	};
	const observer = 'IntersectionObserver' in window ? new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		update();
	}) : undefined;
	observer?.observe(canvas);
	document.addEventListener('visibilitychange', update);
	motion.addEventListener('change', update);
	update();
	return () => {
		disposed = true;
		observer?.disconnect();
		document.removeEventListener('visibilitychange', update);
		motion.removeEventListener('change', update);
		reset();
	};
}
