import {createPlugin} from "../../src/types";

const ALL_FACELETS = [
	"Ufl","Uf","Ufr","Ul","U","Ur","Ubl","Ub","Ubr",
	"Dbl","Db","Dbr","Dl","D","Dr","Dfl","Df","Dfr",
	"Fdl","Fd","Fdr","Fl","F","Fr","Ful","Fu","Fur",
	"Bdr","Bd","Bdl","Br","B","Bl","Bur","Bu","Bul",
	"Ldb","Ld","Ldf","Lb","L","Lf","Lub","Lu","Luf",
	"Rdf","Rd","Rdb","Rf","R","Rb","Ruf","Ru","Rub",
] as const;

type Facelet = typeof ALL_FACELETS[number];
type FaceKey = "U" | "D" | "F" | "B" | "L" | "R";
type GameColor = "white" | "yellow" | "red" | "orange" | "green" | "blue";
type TurnName = "U" | "u" | "D" | "d" | "L" | "l" | "R" | "r" | "_U" | "_D" | "_L" | "_R" | "X" | "x" | "Y" | "y";
type RubikMap = Record<Facelet, Facelet>;
type TurnMap = Record<Facelet, Facelet>;

const FRONT_FACE_VIEW: Facelet[] = [
	"Ful","Fu","Fur",
	"Fl","F","Fr",
	"Fdl","Fd","Fdr",
];

const FRONT_FACE_SET = new Set(FRONT_FACE_VIEW);

const FACE_COLOR: Record<FaceKey, GameColor> = {
	U: "white",
	D: "yellow",
	F: "red",
	B: "orange",
	L: "green",
	R: "blue",
};

const COLOR_HEX: Record<GameColor, string> = {
	white: "#f5f2e9",
	yellow: "#f2cf5b",
	red: "#d6463a",
	orange: "#ee8b2b",
	green: "#2f9d51",
	blue: "#2a63c7",
};

const FACE_NUMBER: Record<Facelet, number> = {
	Ufl: 16,
	Uf: 1,
	Ufr: 9,
	Ul: 2,
	U: 4,
	Ur: 5,
	Ubl: 0,
	Ub: 11,
	Ubr: 8,
	Dbl: 13,
	Db: 17,
	Dbr: 0,
	Dl: 15,
	D: 4,
	Dr: 3,
	Dfl: 14,
	Df: 10,
	Dfr: 6,
	Fdl: 8,
	Fd: 11,
	Fdr: 12,
	Fl: 12,
	F: 0,
	Fr: 5,
	Ful: 1,
	Fu: 2,
	Fur: 9,
	Bdr: 8,
	Bd: 17,
	Bdl: 9,
	Br: 10,
	B: 0,
	Bl: 6,
	Bur: 13,
	Bu: 15,
	Bul: 4,
	Ldb: 13,
	Ld: 5,
	Ldf: 14,
	Lb: 2,
	L: 0,
	Lf: 16,
	Lub: 7,
	Lu: 11,
	Luf: 4,
	Rdf: 4,
	Rd: 15,
	Rdb: 14,
	Rf: 7,
	R: 13,
	Rb: 11,
	Ruf: 0,
	Ru: 10,
	Rub: 3,
};

const TURN_DEFS: Record<TurnName, Facelet[][]> = {
	U: [
		["Ufl","Ubl","Ubr","Ufr"],
		["Ful","Lub","Bur","Ruf"],
		["Luf","Bul","Rub","Fur"],
		["Uf","Ul","Ub","Ur"],
		["Fu","Lu","Bu","Ru"],
	],
	u: [
		["Ufr","Ubr","Ubl","Ufl"],
		["Ruf","Bur","Lub","Ful"],
		["Fur","Rub","Bul","Luf"],
		["Ur","Ub","Ul","Uf"],
		["Ru","Bu","Lu","Fu"],
	],
	D: [
		["Dbl","Dfl","Dfr","Dbr"],
		["Bdl","Ldf","Fdr","Rdb"],
		["Ldb","Fdl","Rdf","Bdr"],
		["Db","Dl","Df","Dr"],
		["Bd","Ld","Fd","Rd"],
	],
	d: [
		["Dbr","Dfr","Dfl","Dbl"],
		["Rdb","Fdr","Ldf","Bdl"],
		["Bdr","Rdf","Fdl","Ldb"],
		["Dr","Df","Dl","Db"],
		["Rd","Fd","Ld","Bd"],
	],
	L: [
		["Ldb","Lub","Luf","Ldf"],
		["Dbl","Bul","Ufl","Fdl"],
		["Bdl","Ubl","Ful","Dfl"],
		["Ld","Lb","Lu","Lf"],
		["Dl","Bl","Ul","Fl"],
	],
	l: [
		["Ldf","Luf","Lub","Ldb"],
		["Fdl","Ufl","Bul","Dbl"],
		["Dfl","Ful","Ubl","Bdl"],
		["Lf","Lu","Lb","Ld"],
		["Fl","Ul","Bl","Dl"],
	],
	R: [
		["Rdf","Ruf","Rub","Rdb"],
		["Dfr","Fur","Ubr","Bdr"],
		["Fdr","Ufr","Bur","Dbr"],
		["Rd","Rf","Ru","Rb"],
		["Dr","Fr","Ur","Br"],
	],
	r: [
		["Rdb","Rub","Ruf","Rdf"],
		["Bdr","Ubr","Fur","Dfr"],
		["Dbr","Bur","Ufr","Fdr"],
		["Rb","Ru","Rf","Rd"],
		["Br","Ur","Fr","Dr"],
	],
	_U: [
		["Fl","Lb","Br","Rf"],
		["F","L","B","R"],
		["Fr","Lf","Bl","Rb"],
	],
	_D: [
		["Rf","Br","Lb","Fl"],
		["R","B","L","F"],
		["Rb","Bl","Lf","Fr"],
	],
	_L: [
		["Db","Bu","Uf","Fd"],
		["Bd","Ub","Fu","Df"],
		["D","B","U","F"],
	],
	_R: [
		["Fd","Uf","Bu","Db"],
		["Df","Fu","Ub","Bd"],
		["F","U","B","D"],
	],
	X: [
		["Rf","Br","Lb","Fl"],
		["R","B","L","F"],
		["Rb","Bl","Lf","Fr"],
	],
	x: [
		["Fl","Lb","Br","Rf"],
		["F","L","B","R"],
		["Fr","Lf","Bl","Rb"],
	],
	Y: [
		["Fd","Uf","Bu","Db"],
		["Df","Fu","Ub","Bd"],
		["F","U","B","D"],
	],
	y: [
		["Db","Bu","Uf","Fd"],
		["Bd","Ub","Fu","Df"],
		["D","B","U","F"],
	],
};

const TURNS: Record<TurnName, TurnMap> = Object.fromEntries(
	Object.entries(TURN_DEFS).map(([name, cycles]) => [name, buildTurn(cycles)])
) as Record<TurnName, TurnMap>;

function faceColor(facelet: Facelet): GameColor {
	return FACE_COLOR[facelet[0] as FaceKey];
}

type RuntimeState = { rubik: RubikMap; player: Facelet };

const runtimeState = new Map<string, RuntimeState>();

function faceNumber(facelet: Facelet): number {
	return FACE_NUMBER[facelet];
}

function makeSolvedRubik(): RubikMap {
	const map = {} as RubikMap;
	for (const facelet of ALL_FACELETS) {
		map[facelet] = facelet;
	}
	return map;
}

function buildTurn(cycles: Facelet[][]): TurnMap {
	const map = {} as TurnMap;
	for (const facelet of ALL_FACELETS) {
		map[facelet] = facelet;
	}
	for (const cycle of cycles) {
		if (cycle.length === 0) continue;
		for (let i = 0; i < cycle.length; i++) {
			const from = cycle[i];
			const to = cycle[(i + 1) % cycle.length];
			map[from] = to;
		}
	}
	return map;
}

function applyTurn(rubik: RubikMap, turn: TurnMap): RubikMap {
	const next = {} as RubikMap;
	for (const facelet of ALL_FACELETS) {
		const dest = turn[facelet];
		next[dest] = rubik[facelet];
	}
	return next;
}

function inFrontFace(facelet: Facelet): boolean {
	return FRONT_FACE_SET.has(facelet);
}

function moveUp(from: Facelet): Facelet | null {
	switch (from) {
		case "Fdl":
			return "Fl";
		case "Fd":
			return "F";
		case "Fdr":
			return "Fr";
		case "Fl":
			return "Ful";
		case "F":
			return "Fu";
		case "Fr":
			return "Fur";
		default:
			return null;
	}
}

function moveDown(from: Facelet): Facelet | null {
	switch (from) {
		case "Ful":
			return "Fl";
		case "Fu":
			return "F";
		case "Fur":
			return "Fr";
		case "Fl":
			return "Fdl";
		case "F":
			return "Fd";
		case "Fr":
			return "Fdr";
		default:
			return null;
	}
}

function moveLeft(from: Facelet): Facelet | null {
	switch (from) {
		case "Fd":
			return "Fdl";
		case "Fdr":
			return "Fd";
		case "F":
			return "Fl";
		case "Fr":
			return "F";
		case "Fu":
			return "Ful";
		case "Fur":
			return "Fu";
		default:
			return null;
	}
}

function moveRight(from: Facelet): Facelet | null {
	switch (from) {
		case "Fdl":
			return "Fd";
		case "Fd":
			return "Fdr";
		case "Fl":
			return "F";
		case "F":
			return "Fr";
		case "Ful":
			return "Fu";
		case "Fu":
			return "Fur";
		default:
			return null;
	}
}

function moveable(rubik: RubikMap, from: Facelet, to: Facelet): boolean {
	if (!inFrontFace(from) || !inFrontFace(to)) return false;
	const logicalFrom = rubik[from];
	const logicalTo = rubik[to];
	return faceColor(logicalFrom) === faceColor(logicalTo) || faceNumber(logicalFrom) === faceNumber(logicalTo);
}

function isWon(rubik: RubikMap, player: Facelet): boolean {
	const logical = rubik[player];
	return faceColor(logical) === "orange" && faceNumber(logical) === 0;
}

function buildState(rubik: RubikMap, player: Facelet) {
	const front = FRONT_FACE_VIEW.map((id) => {
		const logical = rubik[id];
		const color = faceColor(logical);
		return {
			id,
			logical,
			color,
			colorHex: COLOR_HEX[color],
			number: faceNumber(logical),
		};
	});
	const up = moveUp(player);
	const down = moveDown(player);
	const left = moveLeft(player);
	const right = moveRight(player);
	const moves = {
		up: up ? moveable(rubik, player, up) : false,
		down: down ? moveable(rubik, player, down) : false,
		left: left ? moveable(rubik, player, left) : false,
		right: right ? moveable(rubik, player, right) : false,
	};
	const won = isWon(rubik, player);
	return { front, player, moves, won };
}

function getRuntimeState(username: string, reset = false): RuntimeState {
	let current = runtimeState.get(username);
	if (reset || !current) {
		current = { rubik: makeSolvedRubik(), player: "F" };
		runtimeState.set(username, current);
	}
	return current;
}

function setRuntimeState(username: string, rubik: RubikMap, player: Facelet) {
	runtimeState.set(username, { rubik, player });
}

export default createPlugin({
	name:"UnoRubik",
	pid:"uno-rubik",
	description:{
		before_solve:{
			mdv:{
				main:"main.md",
				include:["./**/*"],
			},
		},
	},
	points:1,
	inputs:false,
	next:[
		{pid:"quater-prime",description:"循规蹈矩解完三道谜题"},
	],
	server(app){
		app.on("init", async (_, ctx) => {
			const { rubik, player } = getRuntimeState(ctx.username, true);
			return buildState(rubik, player);
		});

		app.on<{ turn: TurnName }>("turn", async (data, ctx) => {
			const turnName = data?.turn as TurnName;
			if (!turnName || !Object.prototype.hasOwnProperty.call(TURNS, turnName)) {
				return { error: "Unknown turn" };
			}
			let { rubik, player } = getRuntimeState(ctx.username);
			const turn = TURNS[turnName];
			rubik = applyTurn(rubik, turn);
			player = turn[player];
			setRuntimeState(ctx.username, rubik, player);
			const state = buildState(rubik, player);
			if (state.won) {
				ctx.pass();
			}
			else{
				ctx.nopass(undefined,true);
			}
			return state;
		});

		app.on<{ dir: "up" | "down" | "left" | "right" }>("move", async (data, ctx) => {
			let { rubik, player } = getRuntimeState(ctx.username);
			const dir = data?.dir;
			let next: Facelet | null = null;
			switch (dir) {
				case "up":
					next = moveUp(player);
					break;
				case "down":
					next = moveDown(player);
					break;
				case "left":
					next = moveLeft(player);
					break;
				case "right":
					next = moveRight(player);
					break;
				default:
					return { error: "Unknown move" };
			}
			if (next && moveable(rubik, player, next)) {
				player = next;
				setRuntimeState(ctx.username, rubik, player);
			}
			const state = buildState(rubik, player);
			if (state.won) {
				ctx.pass();
			}
			else{
				ctx.nopass(undefined,true);
			}
			return state;
		});

		app.on("reset", async (_, ctx) => {
			const { rubik, player } = getRuntimeState(ctx.username, true);
			return buildState(rubik, player);
		});
	},
});
