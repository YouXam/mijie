<template>
	<div class="uno-rubik">
		<div class="shortcut-hint">
			<span class="hint-btn">?</span>
							<div class="hint-popup">
								<p class="hint-title">快捷键</p>
								<p>移动：方向键</p>
								<p>旋转：U D L R / u d l r</p>
								<p>中层：Y/y X/x</p>
							</div>
		</div>

		<div class="top-area">
			<div class="face-section">
				<h3>主视图</h3>
				<div class="face-shell">
					<button
						v-for="btn in arrowButtons"
						:key="btn.key"
						v-memo="[locked]"
						class="slice-arrow"
						:class="btn.shape"
						:style="{ gridRow: btn.row, gridColumn: btn.col }"
						:title="btn.title"
						:disabled="locked"
						@click="onTurn(btn.id)"
					>
						<span class="arrow-label">{{ btn.label }}</span>
					</button>
					<div v-if="state" class="face-grid face-grid--center" :class="{ won: state.won }">
						<div v-for="(row, rowIndex) in faceRows" :key="rowIndex" class="face-row">
							<button
								v-for="tile in row"
								:key="tile.id"
								class="face-cell"
								:class="{
									player: tile.id === state.player,
									adjacent: isAdjacent(tile.id),
									clickable: isClickable(tile.id),
									disabled: locked || !isClickable(tile.id)
								}"
								:style="{ backgroundColor: tile.colorHex }"
								@click="onTileClick(tile.id)"
							>
								<span class="tile-number">{{ tile.number }}</span>
							</button>
						</div>
					</div>
					<div v-else class="loading-card face-grid--center">Loading board...</div>
				</div>
			</div>
		</div>

		<div v-if="message" class="message" :class="{ won: state?.won }">
			{{ message }}
		</div>
		<div v-if="error" class="message error">{{ error }}</div>
	</div>
</template>

<script setup>
import { ref, inject, onMounted, onUnmounted, computed } from "vue";

const api = inject("api");

const state = ref(null);
const message = ref("");
const error = ref("");
const busy = ref(false);

const locked = computed(() => !state.value || state.value?.won);


const arrowButtons = [
	{ key: "top-left", id: "l", label: "l", title: "Left face counter-clockwise", row: 1, col: 2, shape: "arrow-up" },
	{ key: "top-mid", id: "Y", label: "Y", title: "Center slice up (Y)", row: 1, col: 3, shape: "arrow-up" },
	{ key: "top-right", id: "R", label: "R", title: "Right face clockwise", row: 1, col: 4, shape: "arrow-up" },
	{ key: "left-top", id: "U", label: "U", title: "Up face clockwise", row: 2, col: 1, shape: "arrow-left" },
	{ key: "left-mid", id: "x", label: "x", title: "Center slice left (x)", row: 3, col: 1, shape: "arrow-left" },
	{ key: "left-bottom", id: "d", label: "d", title: "Down face counter-clockwise", row: 4, col: 1, shape: "arrow-left" },
	{ key: "right-top", id: "u", label: "u", title: "Up face counter-clockwise", row: 2, col: 5, shape: "arrow-right" },
	{ key: "right-mid", id: "X", label: "X", title: "Center slice right (X)", row: 3, col: 5, shape: "arrow-right" },
	{ key: "right-bottom", id: "D", label: "D", title: "Down face clockwise", row: 4, col: 5, shape: "arrow-right" },
	{ key: "bottom-left", id: "L", label: "L", title: "Left face clockwise", row: 5, col: 2, shape: "arrow-down" },
	{ key: "bottom-mid", id: "y", label: "y", title: "Center slice down (y)", row: 5, col: 3, shape: "arrow-down" },
	{ key: "bottom-right", id: "r", label: "r", title: "Right face counter-clockwise", row: 5, col: 4, shape: "arrow-down" },
];

const TURN_KEY_MAP = {
	U: "U",
	D: "D",
	L: "L",
	R: "R",
	u: "u",
	d: "d",
	l: "l",
	r: "r",
	Y: "Y",
	y: "y",
	X: "X",
	x: "x",
};

const FRONT_LAYOUT = [
	["Ful", "Fu", "Fur"],
	["Fl", "F", "Fr"],
	["Fdl", "Fd", "Fdr"],
];

const frontCoords = new Map();
FRONT_LAYOUT.forEach((row, r) => {
	row.forEach((id, c) => {
		frontCoords.set(id, { r, c });
	});
});

const faceRows = computed(() => {
	if (!state.value) return [];
	const tiles = state.value.front || [];
	return [tiles.slice(0, 3), tiles.slice(3, 6), tiles.slice(6, 9)];
});

function getDir(from, to) {
	const fromPos = frontCoords.get(from);
	const toPos = frontCoords.get(to);
	if (!fromPos || !toPos) return null;
	const dr = toPos.r - fromPos.r;
	const dc = toPos.c - fromPos.c;
	if (Math.abs(dr) + Math.abs(dc) !== 1) return null;
	if (dr === -1) return "up";
	if (dr === 1) return "down";
	if (dc === -1) return "left";
	if (dc === 1) return "right";
	return null;
}

function isAdjacent(tileId) {
	if (!state.value) return false;
	return !!getDir(state.value.player, tileId);
}

function isClickable(tileId) {
	if (!state.value) return false;
	const dir = getDir(state.value.player, tileId);
	if (!dir) return false;
	return !!state.value.moves?.[dir];
}

function applyState(next) {
	if (!next) return;
	if (next.error) {
		message.value = next.error;
		return;
	}
	state.value = next;
	if (next.won) {
		message.value = "已通关";
	} else {
		message.value = "";
	}
}

async function request(event, payload) {
	if (!api) {
		error.value = "API not available.";
		return;
	}
	busy.value = true;
	error.value = "";
	try {
		const result = await api(event, payload);
		if (!result) {
			error.value = "No response from server.";
			return;
		}
		applyState(result);
	} catch (err) {
		error.value = "Request failed.";
	} finally {
		busy.value = false;
	}
}

async function onTurn(turn) {
	if (locked.value || busy.value) return;
	await request("turn", { turn });
}

async function onMove(dir) {
	if (locked.value || busy.value) return;
	await request("move", { dir });
}

async function onTileClick(tileId) {
	if (locked.value || busy.value) return;
	const dir = getDir(state.value?.player, tileId);
	if (!dir || !state.value?.moves?.[dir]) return;
	await onMove(dir);
}

function onKeydown(e) {
	if (locked.value || busy.value) return;
	const turn = TURN_KEY_MAP[e.key];
	if (turn) {
		onTurn(turn);
		e.preventDefault();
		return;
	}
	if (e.key === "ArrowUp") {
		onMove("up");
		e.preventDefault();
	}
	if (e.key === "ArrowDown") {
		onMove("down");
		e.preventDefault();
	}
	if (e.key === "ArrowLeft") {
		onMove("left");
		e.preventDefault();
	}
	if (e.key === "ArrowRight") {
		onMove("right");
		e.preventDefault();
	}
}

async function initBoard() {
	await request("init");
	if (!state.value) {
		await request("reset");
	}
}

onMounted(async () => {
	window.addEventListener("keydown", onKeydown);
	await initBoard();
});

onUnmounted(() => {
	window.removeEventListener("keydown", onKeydown);
});
</script>

<style scoped>
.uno-rubik {
	font-family: "Segoe UI", Tahoma, Geneva, Verdana, sans-serif;
	max-width: 900px;
	margin: 0 auto;
	padding: 20px;
	position: relative;
}

.shortcut-hint {
	position: absolute;
	top: 12px;
	right: 12px;
}

.hint-btn {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 24px;
	height: 24px;
	border-radius: 50%;
	border: 1px solid rgba(255, 255, 255, 0.4);
	color: rgba(255, 255, 255, 0.6);
	font-size: 14px;
	font-weight: bold;
	cursor: pointer;
	margin-left: auto;
}

.hint-popup {
	display: none;
	position: absolute;
	top: 0;
	right: 0;
	z-index: 9999;
	background: rgba(30, 30, 30, 0.95);
	border: 1px solid rgba(255, 255, 255, 0.2);
	border-radius: 6px;
	padding: 8px 12px;
	font-size: 12px;
	font-family: monospace;
	color: rgba(255, 255, 255, 0.7);
	line-height: 1.6;
	white-space: nowrap;
}

.shortcut-hint:hover .hint-popup {
	display: block;
}

.shortcut-hint:hover .hint-btn {
	display: none;
}

.hint-title {
	font-weight: bold;
	color: rgba(255, 255, 255, 0.9);
	margin-bottom: 2px;
}

h3 {
	margin: 0 0 12px 0;
	font-size: 16px;
	color: #fff;
}

.top-area {
	display: flex;
	gap: 40px;
	align-items: flex-start;
	justify-content: center;
	flex-wrap: wrap;
}

.face-section {
	text-align: center;
}

.face-grid {
	display: inline-flex;
	flex-direction: column;
	gap: 4px;
}

.face-shell {
	display: grid;
	grid-template-columns: repeat(5, auto);
	grid-template-rows: repeat(5, auto);
	gap: 6px;
	align-items: center;
	justify-items: center;
}

.face-grid--center {
	grid-row: 2 / span 3;
	grid-column: 2 / span 3;
}

.slice-arrow {
	width: 44px;
	height: 44px;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 2px;
	background: rgba(20, 20, 20, 0.6);
	color: #fff;
	border: 1px solid rgba(255, 255, 255, 0.2);
	border-radius: 8px;
	cursor: pointer;
	font-size: 10px;
	font-weight: 600;
	letter-spacing: 0.2px;
	transition: transform 0.2s, box-shadow 0.2s, background 0.2s;
}

.slice-arrow.arrow-right {
	clip-path: polygon(0 20%, 70% 20%, 70% 0, 100% 50%, 70% 100%, 70% 80%, 0 80%);
}

.slice-arrow.arrow-left {
	clip-path: polygon(100% 20%, 30% 20%, 30% 0, 0 50%, 30% 100%, 30% 80%, 100% 80%);
}

.slice-arrow.arrow-up {
	clip-path: polygon(20% 100%, 20% 30%, 0 30%, 50% 0, 100% 30%, 80% 30%, 80% 100%);
}

.slice-arrow.arrow-down {
	clip-path: polygon(20% 0, 20% 70%, 0 70%, 50% 100%, 100% 70%, 80% 70%, 80% 0);
}

.slice-arrow:disabled {
	opacity: 0.45;
	cursor: not-allowed;
}

.slice-arrow:not(:disabled):hover {
	transform: translateY(-1px);
	box-shadow: 0 0 8px rgba(33, 150, 243, 0.35);
	background: rgba(30, 30, 30, 0.85);
}

.arrow-label {
	font-size: 11px;
	font-family: monospace;
	opacity: 0.85;
}

.face-row {
	display: flex;
	gap: 4px;
	justify-content: center;
}

.face-cell {
	width: 80px;
	height: 80px;
	display: flex;
	align-items: center;
	justify-content: center;
	position: relative;
	border: 2px solid #999;
	border-radius: 4px;
	transition: border-color 0.2s, box-shadow 0.2s, transform 0.2s;
	background: transparent;
	cursor: pointer;
}

.face-cell.disabled {
	opacity: 0.7;
	cursor: default;
}

.face-cell.adjacent {
	border-color: #aaa;
}

.face-cell.clickable {
	border-color: #2196f3;
	border-width: 3px;
}

.face-cell.clickable:hover {
	transform: scale(1.02);
	box-shadow: 0 0 8px rgba(33, 150, 243, 0.4);
}

.tile-number {
	font-size: 14px;
	font-family: monospace;
	padding: 2px 6px;
	border-radius: 2px;
	background: rgba(255, 255, 255, 0.7);
	color: #000;
	pointer-events: none;
	user-select: all;
}

.face-cell.player::after {
	content: "";
	position: absolute;
	inset: 8px;
	border-radius: 50%;
	border: 3px solid rgba(20, 18, 15, 0.9);
	box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.8);
}


.loading-card {
	border: 2px dashed #666;
	border-radius: 6px;
	padding: 20px 24px;
	color: #ddd;
}

.message {
	margin-top: 20px;
	font-size: 14px;
	color: #f44336;
	text-align: center;
}

.message.won {
	color: #4caf50;
	font-weight: bold;
	font-size: 16px;
}

.message.error {
	color: #f44336;
}

@media (max-width: 600px) {
	.face-cell {
		width: 64px;
		height: 64px;
	}

	.slice-arrow {
		width: 38px;
		height: 38px;
	}
}
</style>
