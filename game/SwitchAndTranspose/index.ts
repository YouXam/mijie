import {createPlugin} from "../../src/types";

const SIZE = 5;

const SOLVED_MATRIX = [
	["抄", "吵", "沙", "杪", "砂"],
	["挂", "哇", "洼", "桂", "硅"],
	["抱", "咆", "泡", "枹", "砲"],
	["捎", "哨", "消", "梢", "硝"],
	["挌", "咯", "洛", "格", "硌"],
] as const;

type Matrix = string[][];
type RuntimeState = {
	matrix: Matrix;
	won: boolean;
};

const CHAR_META = new Map<string, { row: number; col: number }>();
for (let row = 0; row < SIZE; row++) {
	for (let col = 0; col < SIZE; col++) {
		CHAR_META.set(SOLVED_MATRIX[row][col], { row, col });
	}
}

const runtimeState = new Map<string, RuntimeState>();

function cloneMatrix(matrix: readonly (readonly string[])[]): Matrix {
	return matrix.map((row) => [...row]);
}

function randomInt(maxExclusive: number): number {
	return Math.floor(Math.random() * maxExclusive);
}

function randomPair(size: number): [number, number] {
	const first = randomInt(size);
	let second = randomInt(size - 1);
	if (second >= first) second += 1;
	return [first, second];
}

function swapRows(matrix: Matrix, rowA: number, rowB: number) {
	[matrix[rowA], matrix[rowB]] = [matrix[rowB], matrix[rowA]];
}

function swapColumns(matrix: Matrix, colA: number, colB: number) {
	for (let row = 0; row < SIZE; row++) {
		[matrix[row][colA], matrix[row][colB]] = [matrix[row][colB], matrix[row][colA]];
	}
}

function transposeSubmatrix(matrix: Matrix, row: number, col: number) {
	[matrix[row][col + 1], matrix[row + 1][col]] = [matrix[row + 1][col], matrix[row][col + 1]];
}

function isSolved(matrix: Matrix): boolean {
	for (let row = 0; row < SIZE; row++) {
		const firstMeta = CHAR_META.get(matrix[row][0]);
		if (!firstMeta) return false;
		for (let col = 1; col < SIZE; col++) {
			const meta = CHAR_META.get(matrix[row][col]);
			if (!meta || meta.col !== firstMeta.col) return false;
		}
	}

	for (let col = 0; col < SIZE; col++) {
		const firstMeta = CHAR_META.get(matrix[0][col]);
		if (!firstMeta) return false;
		for (let row = 1; row < SIZE; row++) {
			const meta = CHAR_META.get(matrix[row][col]);
			if (!meta || meta.row !== firstMeta.row) return false;
		}
	}

	return true;
}

function generateMatrix(): Matrix {
	const matrix = cloneMatrix(SOLVED_MATRIX);

	for (let i = 0; i < 72; i++) {
		const operation = randomInt(3);
		if (operation === 0) {
			const [rowA, rowB] = randomPair(SIZE);
			swapRows(matrix, rowA, rowB);
			continue;
		}
		if (operation === 1) {
			const [colA, colB] = randomPair(SIZE);
			swapColumns(matrix, colA, colB);
			continue;
		}
		const row = randomInt(SIZE - 1);
		const col = randomInt(SIZE - 1);
		transposeSubmatrix(matrix, row, col);
	}

	if (isSolved(matrix)) {
		const row = randomInt(SIZE - 1);
		const col = randomInt(SIZE - 1);
		transposeSubmatrix(matrix, row, col);
	}

	return matrix;
}

function buildResponse(state: RuntimeState) {
	return {
		matrix: cloneMatrix(state.matrix),
		won: state.won,
	};
}

function getRuntimeState(username: string, reset = false): RuntimeState {
	let state = runtimeState.get(username);
	if (!state || reset) {
		const matrix = generateMatrix();
		state = {
			matrix,
			won: isSolved(matrix),
		};
		runtimeState.set(username, state);
	}
	return state;
}

function isIntegerInRange(value: number, min: number, max: number): boolean {
	return Number.isInteger(value) && value >= min && value <= max;
}

function updateAfterOperation(state: RuntimeState, ctx: {
	pass: (msg?: string) => void,
	nopass:(msg?:string,quiet?:boolean)=>void,
}) {
	const wasWon = state.won;
	state.won = isSolved(state.matrix);
	if (!wasWon && state.won) {
		ctx.pass();
	}
	else{
		ctx.nopass(undefined,true);
	}
}

export default createPlugin({
	name:"SwitchAndTranspose",
	pid:"switch-and-transpose",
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
		{pid:"read-it-over-and-over-again",description:"循规蹈矩解完最后一题"},
	],
	server(app){
		app.on("init", async (_, ctx) => {
			const state = getRuntimeState(ctx.username, true);
			return buildResponse(state);
		});

		app.on<{ rowA: number; rowB: number }>("swap_rows", async (data, ctx) => {
			const state = getRuntimeState(ctx.username);
			if (state.won) return buildResponse(state);

			const rowA = Number(data?.rowA);
			const rowB = Number(data?.rowB);
			if (!isIntegerInRange(rowA, 0, SIZE - 1) || !isIntegerInRange(rowB, 0, SIZE - 1)) {
				return { error: "Invalid row index" };
			}

			if (rowA !== rowB) {
				swapRows(state.matrix, rowA, rowB);
				updateAfterOperation(state, ctx);
			}

			return buildResponse(state);
		});

		app.on<{ colA: number; colB: number }>("swap_columns", async (data, ctx) => {
			const state = getRuntimeState(ctx.username);
			if (state.won) return buildResponse(state);

			const colA = Number(data?.colA);
			const colB = Number(data?.colB);
			if (!isIntegerInRange(colA, 0, SIZE - 1) || !isIntegerInRange(colB, 0, SIZE - 1)) {
				return { error: "Invalid column index" };
			}

			if (colA !== colB) {
				swapColumns(state.matrix, colA, colB);
				updateAfterOperation(state, ctx);
			}

			return buildResponse(state);
		});

		app.on<{ row: number; col: number }>("transpose", async (data, ctx) => {
			const state = getRuntimeState(ctx.username);
			if (state.won) return buildResponse(state);

			const row = Number(data?.row);
			const col = Number(data?.col);
			if (!isIntegerInRange(row, 0, SIZE - 2) || !isIntegerInRange(col, 0, SIZE - 2)) {
				return { error: "Invalid submatrix position" };
			}

			transposeSubmatrix(state.matrix, row, col);
			updateAfterOperation(state, ctx);

			return buildResponse(state);
		});

		app.on("reset", async (_, ctx) => {
			const state = getRuntimeState(ctx.username, true);
			return buildResponse(state);
		});
	},
});
