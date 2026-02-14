<template>
	<div class="color-blending">
		<div class="shortcut-hint">
			<span class="hint-btn">?</span>
			<div class="hint-popup">
				<div class="hint-title">快捷键</div>
				<div>1-8 选择颜色</div>
				<div>WASD 选择边缘方块（预览叠加效果）</div>
				<div>C 叠加选中的颜色</div>
				<div>E/Q 增/减透明度</div>
				<div>Esc 取消选择方块</div>
			</div>
		</div>
		<div class="top-area">
			<div class="cross-section">
				<h3>目标颜色</h3>
				<div class="cross-grid">
					<div class="cross-row">
						<div class="cross-cell empty"></div>
						<div class="cross-cell square" :style="{ backgroundColor: rgbStr(target[1]) }">
							<span class="color-label">{{ hexStr(target[1]) }}</span>
						</div>
						<div class="cross-cell empty"></div>
					</div>
					<div class="cross-row">
						<div class="cross-cell square" :style="{ backgroundColor: rgbStr(target[4]) }">
							<span class="color-label">{{ hexStr(target[4]) }}</span>
						</div>
						<div class="cross-cell square center" :style="{ backgroundColor: rgbStr(target[0]) }">
							<span class="color-label">{{ hexStr(target[0]) }}</span>
						</div>
						<div class="cross-cell square" :style="{ backgroundColor: rgbStr(target[2]) }">
							<span class="color-label">{{ hexStr(target[2]) }}</span>
						</div>
					</div>
					<div class="cross-row">
						<div class="cross-cell empty"></div>
						<div class="cross-cell square" :style="{ backgroundColor: rgbStr(target[3]) }">
							<span class="color-label">{{ hexStr(target[3]) }}</span>
						</div>
						<div class="cross-cell empty"></div>
					</div>
				</div>
			</div>

			<div class="palette-area">
				<h3>前景色选择</h3>
				<div class="color-circles">
					<div v-for="(color, idx) in presetColors" :key="idx"
						class="color-circle"
						:class="{ selected: selectedColorIndex === idx }"
						:style="{ backgroundColor: rgbStr(color) }"
						@click="selectedColorIndex = idx">
						<span class="color-circle-label" :class="{ 'light-text': darkColorIndices.includes(idx) }">{{ colorNames[idx] }}</span>
					</div>
				</div>
			</div>

			<div class="cross-section">
				<h3>操作区域</h3>
				<div class="cross-grid">
					<div class="cross-row">
						<div class="cross-cell empty"></div>
						<div class="cross-cell square edge"
							:class="{ matched: isMatched(1), hovering: hoverIndex === 1 }"
							:style="{ backgroundColor: rgbStr(displayColors[1]) }"
							@mouseenter="onHover(1)"
							@mouseleave="onUnhover()"
							@click="onConfirm(1)">
							<span class="color-label">{{ hexStr(displayColors[1]) }}</span>
							<span v-if="isMatched(1)" class="match-mark">&#10003;</span>
						</div>
						<div class="cross-cell empty"></div>
					</div>
					<div class="cross-row">
						<div class="cross-cell square edge"
							:class="{ matched: isMatched(4), hovering: hoverIndex === 4 }"
							:style="{ backgroundColor: rgbStr(displayColors[4]) }"
							@mouseenter="onHover(4)"
							@mouseleave="onUnhover()"
							@click="onConfirm(4)">
							<span class="color-label">{{ hexStr(displayColors[4]) }}</span>
							<span v-if="isMatched(4)" class="match-mark">&#10003;</span>
						</div>
						<div class="cross-cell square center-op"
							:class="{ matched: isMatched(0), hovering: hoverIndex >= 1 && hoverIndex <= 4 }"
							:style="{ backgroundColor: rgbStr(displayColors[0]) }">
							<span class="color-label">{{ hexStr(displayColors[0]) }}</span>
							<span v-if="isMatched(0)" class="match-mark">&#10003;</span>
						</div>
						<div class="cross-cell square edge"
							:class="{ matched: isMatched(2), hovering: hoverIndex === 2 }"
							:style="{ backgroundColor: rgbStr(displayColors[2]) }"
							@mouseenter="onHover(2)"
							@mouseleave="onUnhover()"
							@click="onConfirm(2)">
							<span class="color-label">{{ hexStr(displayColors[2]) }}</span>
							<span v-if="isMatched(2)" class="match-mark">&#10003;</span>
						</div>
					</div>
					<div class="cross-row">
						<div class="cross-cell empty"></div>
						<div class="cross-cell square edge"
							:class="{ matched: isMatched(3), hovering: hoverIndex === 3 }"
							:style="{ backgroundColor: rgbStr(displayColors[3]) }"
							@mouseenter="onHover(3)"
							@mouseleave="onUnhover()"
							@click="onConfirm(3)">
							<span class="color-label">{{ hexStr(displayColors[3]) }}</span>
							<span v-if="isMatched(3)" class="match-mark">&#10003;</span>
						</div>
						<div class="cross-cell empty"></div>
					</div>
				</div>
			</div>
		</div>

		<div class="bottom-area">
			<div class="alpha-area">
				<h3>Alpha 透明度</h3>
				<div class="alpha-controls">
					<input type="range" :min="ALPHA_MIN" :max="ALPHA_MAX" step="1" v-model.number="alphaSliderValue" class="alpha-slider" @change="e => e.target.blur()" />
					<div class="alpha-input-group">
						<span class="alpha-prefix">&#945; = </span>
						<input type="number" :min="ALPHA_MIN" :max="ALPHA_MAX" step="1" v-model.number="alphaValue" class="alpha-input" ref="alphaInputRef" @focus="e => e.target.select()" @blur="onAlphaInputBlur" @keydown.enter="onAlphaInputBlur" @keydown.esc="onAlphaInputBlur" />
						<span class="alpha-suffix"> / {{ ALPHA_MAX }} = {{ alphaRatio }}</span>
					</div>
				</div>
			</div>

			<div class="actions-area">
				<button @click="resetGame" class="reset-btn">重置</button>
				<span v-if="message" class="message" :class="{ won: won }">{{ message }}</span>
			</div>
		</div>
	</div>
</template>

<script setup>
import { ref, inject, onMounted, onUnmounted, computed } from 'vue';

const api = inject('api');

const presetColors = [
	[0, 0, 0],
	[255, 0, 0],
	[0, 255, 0],
	[0, 0, 255],
	[255, 255, 255],
	[0, 255, 255],
	[255, 0, 255],
	[255, 255, 0],
];

const colorNames = ['黑', '红', '绿', '蓝', '白', '青', '紫', '黄'];
// Indices of dark colors that need white label text
const darkColorIndices = [0, 1, 3, 6]; // black, red, blue, magenta

const target = ref([[0,0,0],[0,0,0],[0,0,0],[0,0,0],[0,0,0]]);
const current = ref([[0,0,0],[0,0,0],[0,0,0],[0,0,0],[0,0,0]]);
const selectedColorIndex = ref(4); // white by default
const alphaValue = ref(5000);
const ALPHA_MIN = 1;
const ALPHA_MAX = 10000;
const ALPHA_RANGE = ALPHA_MAX - ALPHA_MIN;
const ALPHA_LOG_CURVE = ALPHA_RANGE;
const mouseHoverIndex = ref(-1);
const keyHoverIndex = ref(-1);
// Mouse pointer takes precedence over keyboard
const hoverIndex = computed(() => {
	if (mouseHoverIndex.value >= 0) return mouseHoverIndex.value;
	return keyHoverIndex.value;
});
const message = ref('');
const won = ref(false);
const loading = ref(false);
const alphaInputRef = ref(null);

function clampAlpha(value) {
	const n = Math.round(Number(value));
	if (!Number.isFinite(n)) return ALPHA_MIN;
	return Math.min(ALPHA_MAX, Math.max(ALPHA_MIN, n));
}

function alphaToSlider(alpha) {
	const normalized = (clampAlpha(alpha) - ALPHA_MIN) / ALPHA_RANGE;
	const sliderNormalized = Math.log1p(normalized * ALPHA_LOG_CURVE) / Math.log1p(ALPHA_LOG_CURVE);
	return ALPHA_MIN + Math.round(sliderNormalized * ALPHA_RANGE);
}

function sliderToAlpha(slider) {
	const sliderNormalized = (clampAlpha(slider) - ALPHA_MIN) / ALPHA_RANGE;
	const alphaNormalized = Math.expm1(sliderNormalized * Math.log1p(ALPHA_LOG_CURVE)) / ALPHA_LOG_CURVE;
	return ALPHA_MIN + Math.round(alphaNormalized * ALPHA_RANGE);
}

const alphaSliderValue = computed({
	get() {
		return alphaToSlider(alphaValue.value);
	},
	set(value) {
		alphaValue.value = sliderToAlpha(value);
	},
});

const alphaRatio = computed(() => (clampAlpha(alphaValue.value) / ALPHA_MAX).toFixed(4));

function roundTiesEven(x) {
	const floor = Math.floor(x);
	const frac = x - floor;
	if (frac > 0.5) return floor + 1;
	if (frac < 0.5) return floor;
	return floor % 2 === 0 ? floor : floor + 1;
}

function blendColor(bg, fg, alpha) {
	return [
		roundTiesEven(fg[0] * alpha + bg[0] * (1 - alpha)),
		roundTiesEven(fg[1] * alpha + bg[1] * (1 - alpha)),
		roundTiesEven(fg[2] * alpha + bg[2] * (1 - alpha)),
	];
}

// Use computed for display colors so reactivity is properly tracked
const displayColors = computed(() => {
	const result = current.value.map(c => [c[0], c[1], c[2]]);
	const hi = hoverIndex.value;
	if (hi >= 1 && hi <= 4) {
		const fg = presetColors[selectedColorIndex.value];
		const a = clampAlpha(alphaValue.value) / ALPHA_MAX;
		result[0] = blendColor(current.value[0], fg, a);
		result[hi] = blendColor(current.value[hi], fg, a);
	}
	return result;
});

function rgbStr(c) {
	if (!c) return '#000000';
	return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

function hexStr(c) {
	if (!c) return '#000000';
	return '#' + c.map(v => v.toString(16).toUpperCase().padStart(2, '0')).join('');
}

function isMatched(blockIndex) {
	const c = current.value[blockIndex];
	const t = target.value[blockIndex];
	if (!c || !t) return false;
	return c[0] === t[0] && c[1] === t[1] && c[2] === t[2];
}

function onHover(index) {
	if (!won.value) {
		mouseHoverIndex.value = index;
	}
}

function onUnhover() {
	mouseHoverIndex.value = -1;
}

function onAlphaInputBlur(e) {
	alphaValue.value = clampAlpha(alphaValue.value);
	if (e && e.target) {
		e.target.blur();
	}
}

async function onConfirm(index) {
	if (won.value || loading.value) return;
	loading.value = true;
	message.value = '';
	try {
		const result = await api('apply', {
			index: Number(index),
			colorIndex: Number(selectedColorIndex.value),
			alpha: clampAlpha(alphaValue.value),
		});
		if (result && result.error) {
			message.value = result.error;
		} else if (result && result.current) {
			current.value = result.current;
			if (result.won) {
				won.value = true;
				message.value = '恭喜你完成了解谜末班车史上最难关卡！';
			}
		}
	} catch (e) {
		message.value = '操作失败，请重试';
	}
	keyHoverIndex.value = -1;
	loading.value = false;
}

async function resetGame() {
	if (loading.value) return;
	loading.value = true;
	message.value = '';
	won.value = false;
	try {
		const result = await api('reset');
		if (result) {
			target.value = result.target;
			current.value = result.current;
		}
	} catch (e) {
		message.value = '重置失败，请重试';
	}
	loading.value = false;
}

// WASD mapping: W=top(1), D=right(2), S=bottom(3), A=left(4)
const wasdMap = { w: 1, d: 2, s: 3, a: 4 };

function onKeyDown(e) {
	// Don't capture when typing in a text input (allow range slider)
	if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
		if (!(e.target.tagName === 'INPUT' && e.target.type === 'range')) return;
	}
	if (won.value) return;

	// Number keys 1-8: select foreground color
	const num = parseInt(e.key);
	if (num >= 1 && num <= 8) {
		selectedColorIndex.value = num - 1;
		e.preventDefault();
		return;
	}

	// WASD: hover over edge block
	const lower = e.key.toLowerCase();
	if (wasdMap[lower] !== undefined) {
		keyHoverIndex.value = wasdMap[lower];
		e.preventDefault();
		return;
	}

	// C: confirm blend on currently hovered block
	if (lower === 'c') {
		const idx = hoverIndex.value;
		if (idx >= 1 && idx <= 4) {
			onConfirm(idx);
		}
		e.preventDefault();
		return;
	}

	// E/Q: increase/decrease alpha by 1
	if (lower === 'e') {
		alphaValue.value = Math.min(ALPHA_MAX, clampAlpha(alphaValue.value) + 1);
		e.preventDefault();
		return;
	}
	if (lower === 'q') {
		alphaValue.value = Math.max(ALPHA_MIN, clampAlpha(alphaValue.value) - 1);
		e.preventDefault();
		return;
	}

	// Escape: clear keyboard hover
	if (e.key === 'Escape') {
		keyHoverIndex.value = -1;
		e.preventDefault();
	}

	// I: focus alpha input
	if (lower === 'i') {
		if (alphaInputRef.value) {
			alphaInputRef.value.focus();
		}
		e.preventDefault();
	}
}

onMounted(async () => {
	window.addEventListener('keydown', onKeyDown);
	try {
		const result = await api('init');
		if (result) {
			target.value = result.target;
			current.value = result.current;
			// Check if already won
			const allMatch = result.current.every((c, i) =>
				c[0] === result.target[i][0] && c[1] === result.target[i][1] && c[2] === result.target[i][2]
			);
			if (allMatch) {
				won.value = true;
				message.value = '你已经完成了这道谜题！';
			}
		}
	} catch (e) {
		message.value = '加载失败，请刷新页面';
	}
});

onUnmounted(() => {
	window.removeEventListener('keydown', onKeyDown);
});
</script>

<style scoped>
.color-blending {
	font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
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

.bottom-area {
	text-align: center;
	margin-top: 20px;
}

.cross-section {
	text-align: center;
}

.cross-grid {
	display: inline-flex;
	flex-direction: column;
	gap: 4px;
}

.cross-row {
	display: flex;
	gap: 4px;
	justify-content: center;
}

.cross-cell {
	width: 80px;
	height: 80px;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	position: relative;
}

.cross-cell.empty {
	visibility: hidden;
}

.cross-cell.square {
	border: 2px solid #999;
	border-radius: 4px;
	transition: border-color 0.2s;
}

.cross-cell.center {
	border-color: #666;
	border-width: 3px;
}

.cross-cell.center-op {
	border-color: #666;
	border-width: 3px;
}

.cross-cell.edge {
	cursor: pointer;
}

.cross-cell.edge:hover {
	border-color: #2196F3;
	border-width: 3px;
	box-shadow: 0 0 8px rgba(33, 150, 243, 0.4);
}

.cross-cell.hovering {
	border-color: #2196F3;
	border-width: 3px;
}

.cross-cell.matched {
	border-color: #4CAF50 !important;
	border-width: 3px;
}

.color-label {
	font-size: 10px;
	font-family: monospace;
	padding: 2px 4px;
	border-radius: 2px;
	background: rgba(255, 255, 255, 0.7);
	color: #000;
	pointer-events: none;
	user-select: all;
}

.match-mark {
	font-size: 20px;
	color: #4CAF50;
	text-shadow: 0 0 3px white;
	position: absolute;
	top: 2px;
	right: 4px;
	pointer-events: none;
}

/* Palette area */
.palette-area {
	display: flex;
	flex-direction: column;
	align-items: center;
}

.color-circles {
	display: grid;
	grid-template-rows: repeat(4, 1fr);
	grid-auto-flow: column;
	gap: 12px;
}

.color-circle {
	width: 56px;
	height: 56px;
	border-radius: 50%;
	border: 3px solid #ccc;
	cursor: pointer;
	display: flex;
	align-items: center;
	justify-content: center;
	transition: border-color 0.2s, transform 0.2s, box-shadow 0.2s;
}

.color-circle:hover {
	transform: scale(1.1);
}

.color-circle.selected {
	border-color: #2196F3;
	box-shadow: 0 0 12px rgba(33, 150, 243, 0.5);
	transform: scale(1.1);
}

.color-circle-label {
	font-size: 12px;
	font-weight: bold;
	pointer-events: none;
	text-shadow: 0 0 3px rgba(0,0,0,0.3);
	color: #333;
}

.color-circle-label.light-text {
	color: #fff;
	text-shadow: 0 0 3px rgba(0,0,0,0.6);
}

/* Alpha area */
.alpha-area {
	margin-top: 30px;
	text-align: center;
}

.alpha-controls {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 10px;
}

.alpha-slider {
	width: 100%;
	max-width: 500px;
	height: 6px;
	-webkit-appearance: none;
	appearance: none;
	background: linear-gradient(to right, transparent, #fff);
	border-radius: 3px;
	outline: none;
}

.alpha-slider::-webkit-slider-thumb {
	-webkit-appearance: none;
	appearance: none;
	width: 18px;
	height: 18px;
	border-radius: 50%;
	background: #2196F3;
	cursor: pointer;
}

.alpha-input-group {
	display: flex;
	align-items: center;
	gap: 4px;
	font-family: monospace;
	font-size: 14px;
}

.alpha-prefix {
	font-style: italic;
}

.alpha-input {
	width: 70px;
	padding: 4px 8px;
	border: 1px solid #ccc;
	border-radius: 4px;
	text-align: center;
	font-family: monospace;
	font-size: 14px;
}

.alpha-input:focus {
	border-color: #2196F3;
	outline: none;
}

/* Actions */
.actions-area {
	margin-top: 20px;
	display: flex;
	align-items: center;
	gap: 16px;
}

.reset-btn {
	padding: 8px 24px;
	background: #f44336;
	color: white;
	border: none;
	border-radius: 4px;
	cursor: pointer;
	font-size: 14px;
	transition: background 0.2s;
}

.reset-btn:hover {
	background: #d32f2f;
}

.message {
	font-size: 14px;
	color: #f44336;
}

.message.won {
	color: #4CAF50;
	font-weight: bold;
	font-size: 16px;
}
</style>
