<template>
	<div class="switch-and-transpose">
		<div class="shortcut-hint">
			<span class="hint-btn">?</span>
			<div class="hint-popup">
				<div class="hint-title">快捷键</div>
				<div>点击行列标交换</div>
				<div>点格子执行 2x2 转置</div>
			</div>
		</div>

		<div v-if="matrix.length === SIZE" class="board-wrapper">
			<div class="matrix-grid">
				<div></div>
				<button
					v-for="colNum in SIZE"
					:key="`col-${colNum}`"
					class="axis-btn axis-col"
					:class="{
						selected: selectedColumns.includes(colNum - 1),
						hovered: hoveredColumn === colNum - 1,
					}"
					:disabled="won || loading"
					@click="selectColumn(colNum - 1)"
					@mouseenter="onAxisColumnEnter(colNum - 1)"
					@mouseleave="onAxisColumnLeave"
				>
					C{{ colNum }}
				</button>

				<template v-for="(row, rowIndex) in matrix" :key="`row-${rowIndex}`">
					<button
						class="axis-btn axis-row"
						:class="{
							selected: selectedRows.includes(rowIndex),
							hovered: hoveredRow === rowIndex,
						}"
						:disabled="won || loading"
						@click="selectRow(rowIndex)"
						@mouseenter="onAxisRowEnter(rowIndex)"
						@mouseleave="onAxisRowLeave"
					>
						R{{ rowIndex + 1 }}
					</button>

					<button
						v-for="(char, colIndex) in row"
						:key="`cell-${rowIndex}-${colIndex}`"
						class="matrix-cell"
						:class="cellClass(rowIndex, colIndex)"
						:disabled="won || loading"
						@click="onCellClick(rowIndex, colIndex)"
						@mouseenter="onCellEnter(rowIndex, colIndex)"
						@mouseleave="onCellLeave"
					>
						{{ char }}
					</button>
				</template>
			</div>
		</div>
		<div v-else class="loading-card">正在生成矩阵...</div>
	</div>
</template>

<script setup>
import { computed, inject, onMounted, onUnmounted, ref } from "vue";

const SIZE = 5;

const SOLVED_MATRIX = [
	["抄", "吵", "沙", "杪", "砂"],
	["挂", "哇", "洼", "桂", "硅"],
	["抱", "咆", "泡", "枹", "砲"],
	["捎", "哨", "消", "梢", "硝"],
	["挌", "咯", "洛", "格", "硌"],
];

const charMeta = new Map();
for (let row = 0; row < SIZE; row++) {
	for (let col = 0; col < SIZE; col++) {
		charMeta.set(SOLVED_MATRIX[row][col], { row, col });
	}
}

const api = inject("api");

const matrix = ref([]);
const selectedRows = ref([]);
const selectedColumns = ref([]);
const hoveredRow = ref(-1);
const hoveredColumn = ref(-1);
const hoverAnchor = ref(null);
const won = ref(false);
const loading = ref(false);
const isError = ref(false);

const rowSolved = computed(() => {
	if (matrix.value.length !== SIZE) return Array(SIZE).fill(false);
	return matrix.value.map((row) => {
		const first = charMeta.get(row[0]);
		if (!first) return false;
		for (let col = 1; col < SIZE; col++) {
			const meta = charMeta.get(row[col]);
			if (!meta || meta.col !== first.col) return false;
		}
		return true;
	});
});

const columnSolved = computed(() => {
	if (matrix.value.length !== SIZE) return Array(SIZE).fill(false);
	return Array.from({ length: SIZE }, (_, col) => {
		const first = charMeta.get(matrix.value[0][col]);
		if (!first) return false;
		for (let row = 1; row < SIZE; row++) {
			const meta = charMeta.get(matrix.value[row][col]);
			if (!meta || meta.row !== first.row) return false;
		}
		return true;
	});
});

function clearSelections() {
	selectedRows.value = [];
	selectedColumns.value = [];
	hoveredRow.value = -1;
	hoveredColumn.value = -1;
	hoverAnchor.value = null;
}

function onAxisRowEnter(row) {
	hoveredRow.value = row;
}

function onAxisRowLeave() {
	hoveredRow.value = -1;
}

function onAxisColumnEnter(col) {
	hoveredColumn.value = col;
}

function onAxisColumnLeave() {
	hoveredColumn.value = -1;
}

function normalizeAnchor(row, col) {
	return {
		row: Math.min(Math.max(0, row), SIZE - 2),
		col: Math.min(Math.max(0, col), SIZE - 2),
	};
}

function isInPreview(row, col) {
	if (!hoverAnchor.value) return false;
	const { row: ar, col: ac } = hoverAnchor.value;
	return row >= ar && row <= ar + 1 && col >= ac && col <= ac + 1;
}

function isSwappedCorner(row, col) {
	if (!hoverAnchor.value) return false;
	const { row: ar, col: ac } = hoverAnchor.value;
	return (row === ar && col === ac + 1) || (row === ar + 1 && col === ac);
}

function cellClass(row, col) {
	const classes = [];

	if (rowSolved.value[row]) classes.push("row-solved");
	if (columnSolved.value[col]) classes.push("column-solved");

	if (selectedRows.value.includes(row)) {
		classes.push("axis-selected");
	}
	if (selectedColumns.value.includes(col)) {
		classes.push("axis-selected");
	}
	if (hoveredRow.value === row || hoveredColumn.value === col) {
		classes.push("axis-hovered");
	}

	classes.push("transpose-anchor");
	if (isInPreview(row, col)) {
		classes.push("transpose-preview");
		classes.push(isSwappedCorner(row, col) ? "transpose-preview-yellow" : "transpose-preview-blue");
	}

	return classes;
}

function setInfo(text) {
	isError.value = false;
}

function setError(text) {
	isError.value = true;
}

async function request(event, data) {
	if (!api) {
		setError("API not available.");
		return null;
	}
	loading.value = true;
	try {
		const result = await api(event, data);
		if (!result) {
			setError("服务器没有返回数据。");
			return null;
		}
		if (result.error) {
			setError(result.error);
			return null;
		}
		if (Array.isArray(result.matrix)) {
			matrix.value = result.matrix;
		}
		won.value = !!result.won;
		if (won.value) {
			setInfo("完成！");
		}
		return result;
	} catch (error) {
		setError("请求失败，请稍后重试。");
		return null;
	} finally {
		loading.value = false;
	}
}

async function loadGame() {
	clearSelections();
	const result = await request("init");
	if (result && !result.won) {
		setInfo("新矩阵已生成，开始整理吧。")
	}
}

async function resetGame() {
	clearSelections();
	const result = await request("reset");
	if (result && !result.won) {
		setInfo("已重新生成矩阵。")
	}
}

async function selectRow(row) {
	if (won.value || loading.value) return;
	selectedColumns.value = [];

	if (selectedRows.value.includes(row)) {
		selectedRows.value = selectedRows.value.filter((item) => item !== row);
		return;
	}

	if (selectedRows.value.length === 0) {
		selectedRows.value = [row];
		return;
	}

	const first = selectedRows.value[0];
	selectedRows.value = [];
	const result = await request("swap_rows", { rowA: first, rowB: row });
	if (result && !result.won) {
		setInfo(`已交换第 ${first + 1} 行与第 ${row + 1} 行。`);
	}
}

async function selectColumn(col) {
	if (won.value || loading.value) return;
	selectedRows.value = [];

	if (selectedColumns.value.includes(col)) {
		selectedColumns.value = selectedColumns.value.filter((item) => item !== col);
		return;
	}

	if (selectedColumns.value.length === 0) {
		selectedColumns.value = [col];
		return;
	}

	const first = selectedColumns.value[0];
	selectedColumns.value = [];
	const result = await request("swap_columns", { colA: first, colB: col });
	if (result && !result.won) {
		setInfo(`已交换第 ${first + 1} 列与第 ${col + 1} 列。`);
	}
}

async function onCellClick(row, col) {
	if (won.value || loading.value) return;
	const anchor = normalizeAnchor(row, col);
	hoverAnchor.value = anchor;
	const result = await request("transpose", anchor);
	if (result && !result.won) {
		setInfo(`已转置以第 ${anchor.row + 1} 行第 ${anchor.col + 1} 列为左上角的 2×2 子矩阵。`);
	}
}

function onCellEnter(row, col) {
	hoverAnchor.value = normalizeAnchor(row, col);
}

function onCellLeave() {
	hoverAnchor.value = null;
}

function onKeyDown(event) {
	if (event.target && (event.target.tagName === "INPUT" || event.target.tagName === "TEXTAREA")) {
		return;
	}
	if (loading.value) return;

	const key = event.key.toLowerCase();

	if (key === "x") {
		clearSelections();
		setInfo("已清空当前选择。")
		event.preventDefault();
		return;
	}
	if (key === "n") {
		resetGame();
		event.preventDefault();
		return;
	}
}

onMounted(async () => {
	window.addEventListener("keydown", onKeyDown);
	await loadGame();
});

onUnmounted(() => {
	window.removeEventListener("keydown", onKeyDown);
});
</script>

<style scoped>
.switch-and-transpose {
	font-family: "Segoe UI", Tahoma, Geneva, Verdana, sans-serif;
	max-width: 980px;
	margin: 0 auto;
	padding: 20px;
	position: relative;
	--matrix-cell: 74px;
	--axis-cell: 56px;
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
	margin: 0;
	font-size: 22px;
	color: #fff;
	letter-spacing: 0.5px;
}

.board-wrapper {
	overflow-x: auto;
	padding-bottom: 6px;
}

.matrix-grid {
	display: grid;
	grid-template-columns: var(--axis-cell) repeat(5, var(--matrix-cell));
	grid-template-rows: var(--axis-cell) repeat(5, var(--matrix-cell));
	gap: 6px;
	justify-content: center;
	margin: 0 auto;
	min-width: calc(var(--axis-cell) + var(--matrix-cell) * 5 + 30px);
}

.axis-btn {
	border-radius: 8px;
	border: 2px solid rgba(200, 200, 200, 0.65);
	background: rgba(20, 20, 20, 0.6);
	color: rgba(255, 255, 255, 0.86);
	font-family: monospace;
	font-size: 12px;
	cursor: pointer;
	transition: border-color 0.2s, box-shadow 0.2s, transform 0.2s;
}

.axis-btn:hover:not(:disabled) {
	transform: translateY(-1px);
	border-color: #2196f3;
	box-shadow: 0 0 8px rgba(33, 150, 243, 0.32);
}

.axis-btn.hovered {
	border-color: rgba(33, 150, 243, 0.85);
	box-shadow: 0 0 8px rgba(33, 150, 243, 0.3);
}

.axis-btn.selected,
.axis-btn.selected.hovered {
	border-color: #ffca28;
	box-shadow: 0 0 10px rgba(255, 202, 40, 0.36);
}

.axis-btn:disabled {
	opacity: 0.55;
	cursor: not-allowed;
}

.matrix-cell {
	display: flex;
	align-items: center;
	justify-content: center;
	background: rgba(14, 14, 14, 0.72);
	border: 2px solid rgba(155, 155, 155, 0.85);
	border-radius: 8px;
	color: #f4f4f4;
	font-size: 28px;
	font-family: "Noto Serif SC", "Songti SC", "STSong", serif;
	cursor: default;
	transition: border-color 0.2s, box-shadow 0.2s, background 0.2s;
	user-select: none;
}

.matrix-cell.axis-hovered {
	border-color: rgba(33, 150, 243, 0.8);
	box-shadow: inset 0 0 0 1px rgba(33, 150, 243, 0.2);
}

.matrix-cell.axis-selected,
.matrix-cell.axis-selected.axis-hovered {
	border-color: #ffca28;
	box-shadow: inset 0 0 0 1px rgba(255, 202, 40, 0.45);
}

.matrix-cell.transpose-anchor {
	cursor: pointer;
}

.matrix-cell.transpose-anchor:hover {
	border-color: #2196f3;
	box-shadow: 0 0 8px rgba(33, 150, 243, 0.35);
}

.matrix-cell.axis-selected.transpose-anchor:hover,
.matrix-cell.axis-selected.axis-hovered.transpose-anchor:hover {
	border-color: #ffca28;
	box-shadow: inset 0 0 0 1px rgba(255, 202, 40, 0.45);
}

.matrix-cell.transpose-preview {
	background: none;
	box-shadow: none;
}

.matrix-cell.transpose-preview.transpose-preview-yellow,
.matrix-cell.transpose-preview.transpose-preview-yellow:hover {
	border-color: rgba(255, 193, 7, 0.95);
	box-shadow: inset 0 0 0 1px rgba(255, 193, 7, 0.28);
}

.matrix-cell.transpose-preview.transpose-preview-blue,
.matrix-cell.transpose-preview.transpose-preview-blue:hover {
	border-color: rgba(33, 150, 243, 0.9);
	box-shadow: inset 0 0 0 1px rgba(33, 150, 243, 0.28);
}

.matrix-cell.row-solved {
	border-left-color: #4caf50;
	border-left-width: 4px;
}

.matrix-cell.column-solved {
	border-right-color: #4caf50;
	border-right-width: 4px;
}

.loading-card {
	margin: 0 auto;
	max-width: 500px;
	text-align: center;
	border: 2px solid rgba(255, 255, 255, 0.35);
	border-radius: 8px;
	padding: 16px;
	font-size: 14px;
	color: rgba(255, 255, 255, 0.8);
}

@media (max-width: 720px) {
	.switch-and-transpose {
		--matrix-cell: 60px;
		--axis-cell: 48px;
		padding: 14px;
	}

	.matrix-cell {
		font-size: 24px;
	}
}

@media (max-width: 520px) {
	.switch-and-transpose {
		--matrix-cell: 52px;
		--axis-cell: 44px;
	}

	.matrix-cell {
		font-size: 22px;
	}

}
</style>
