import {createPlugin} from "../../src/types";

type Rgb = [number, number, number];

const PRESET_COLORS: Rgb[] = [
	[0, 0, 0],       // black
	[255, 0, 0],     // red
	[0, 255, 0],     // green
	[0, 0, 255],     // blue
	[255, 255, 255], // white
	[0, 255, 255],   // cyan
	[255, 0, 255],   // magenta
	[255, 255, 0],   // yellow
];

function roundTiesEven(x: number): number {
	const floor = Math.floor(x);
	const frac = x - floor;
	if (frac > 0.5) return floor + 1;
	if (frac < 0.5) return floor;
	// exactly 0.5: round to even
	return floor % 2 === 0 ? floor : floor + 1;
}

function blendColor(bg: Rgb, fg: Rgb, alpha: number): Rgb {
	return [
		roundTiesEven(fg[0] * alpha + bg[0] * (1 - alpha)),
		roundTiesEven(fg[1] * alpha + bg[1] * (1 - alpha)),
		roundTiesEven(fg[2] * alpha + bg[2] * (1 - alpha)),
	];
}

function rgbEqual(a: Rgb, b: Rgb): boolean {
	return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}

function randInt(min: number, max: number): number {
	return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateTargets(): Rgb[] {
	const MIN_PIGMENT = 0x60;
	const MAX_PIGMENT = 0xa0;
	const center: Rgb = [
		randInt(MIN_PIGMENT, MAX_PIGMENT),
		randInt(MIN_PIGMENT, MAX_PIGMENT),
		randInt(MIN_PIGMENT, MAX_PIGMENT),
	];
	const minColor = Math.min(center[0], center[1], center[2]);
	const maxColor = Math.max(center[0], center[1], center[2]);
	const minBound = Math.min(minColor, 0xff - maxColor);
	const maxBound = 0xff - minBound;

	// Four edge patterns: near cyan, magenta, yellow, black
	const edges: Rgb[] = [
		[randInt(0, minBound - 1), randInt(maxBound, 0xff), randInt(maxBound, 0xff)],
		[randInt(maxBound, 0xff), randInt(0, minBound - 1), randInt(maxBound, 0xff)],
		[randInt(maxBound, 0xff), randInt(maxBound, 0xff), randInt(0, minBound - 1)],
		[randInt(0, minBound - 1), randInt(0, minBound - 1), randInt(0, minBound - 1)],
	];

	// Shuffle edges
	for (let i = edges.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[edges[i], edges[j]] = [edges[j], edges[i]];
	}

	return [center, edges[0], edges[1], edges[2], edges[3]];
}

export default createPlugin({
	name:"ColorBlending",
	pid:"color-blending",
	description:{
		before_solve:{
			mdv:{
				main:"main.md",
				include:["./**/*"],
			},
		},
	},
	points:9999994,
	inputs:false,
	next:[
		{pid:"check-point",description:"直达最后一题"},
	],
	bgm:"./This-is-a-mission.ogg",
	server(app){
		// Initialize or return current game state
		app.on('init', async (_, ctx) => {
			let target = ctx.gameStorage.get<Rgb[]>('target');
			let current = ctx.gameStorage.get<Rgb[]>('current');
			if (!target) {
				target = generateTargets();
				current = [[0,0,0],[0,0,0],[0,0,0],[0,0,0],[0,0,0]];
				ctx.gameStorage.set('target', target);
				ctx.gameStorage.set('current', current);
			}
			if (!current) {
				current = [[0,0,0],[0,0,0],[0,0,0],[0,0,0],[0,0,0]];
				ctx.gameStorage.set('current', current);
			}
			return { target, current };
		});

		// Apply a color blend: { index: 1-4, colorIndex: 0-7, alpha: 0-10000 }
		app.on<{ index: number; colorIndex: number; alpha: number }>('apply', async (data, ctx) => {
			const index = Number(data.index);
			const colorIndex = Number(data.colorIndex);
			const alpha = Math.round(Number(data.alpha));
			if (isNaN(index) || index < 1 || index > 4) return { error: 'Invalid block index (must be 1-4)' };
			if (isNaN(colorIndex) || colorIndex < 0 || colorIndex > 7) return { error: 'Invalid color index (must be 0-7)' };
			if (isNaN(alpha) || alpha < 0 || alpha > 10000) return { error: 'Invalid alpha (must be integer 0-10000)' };

			let current = ctx.gameStorage.get<Rgb[]>('current');
			const target = ctx.gameStorage.get<Rgb[]>('target');
			if (!current || !target) return { error: 'Game not initialized' };

			const fg = PRESET_COLORS[colorIndex];
			const a = alpha / 10000;

			// Apply to both the selected edge block and the center block
			current[0] = blendColor(current[0], fg, a);
			current[index] = blendColor(current[index], fg, a);
			ctx.gameStorage.set('current', current);

			// Check win condition
			const won = current.every((c, i) => rgbEqual(c, target[i]));
			if (won) {
				// Re-save state in case ctx.pass() clears gameStorage
				ctx.pass();
				ctx.gameStorage.set('target', target);
				ctx.gameStorage.set('current', current);
				ctx.msg("恭喜通过解谜末班车史上最难关卡");
			}

			return { current, won };
		});

		// Reset: generate new random target and reset current to black
		app.on('reset', async (_, ctx) => {
			const target = generateTargets();
			const current: Rgb[] = [[0,0,0],[0,0,0],[0,0,0],[0,0,0],[0,0,0]];
			ctx.gameStorage.set('target', target);
			ctx.gameStorage.set('current', current);
			return { target, current };
		});
	},
});
