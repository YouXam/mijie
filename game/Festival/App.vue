<template>
	<div>
		<p>下图展示了 12 张 Husky 头像，每张都对应着一个中/西方传统节日，请指出它们的名字。你必须使用简体中文，一次性答对全部问题才可以通关。</p>
		<div class="grid">
			<div v-for="(row, rowIndex) in images" :key="rowIndex" class="row">
				<div v-for="item in row" :key="item.id" class="cell" @click="zoomImage(item)">
					<img :src="item.src" />
				</div>
			</div>
		</div>

		<div v-if="zoomedItem" class="overlay" @click="closeZoom">
			<div class="zoom-container">
				<img :src="zoomedItem.src" />
			</div>
		</div>
	</div>
</template>

<script setup>
import { ref } from 'vue';

const baseUrl = 'https://puzzle-image.cpphusky.xyz';

const images = [
	[
		{ id: 'easter', src: `${baseUrl}/1.png` },
		{ id: 'halloween', src: `${baseUrl}/2.png` },
		{ id: 'dragon-boat', src: `${baseUrl}/3.png` },
		{ id: 'valentine', src: `${baseUrl}/4.png` },
	],
	[
		{ id: 'spring', src: `${baseUrl}/5.png` },
		{ id: 'christmas', src: `${baseUrl}/6.png` },
		{ id: 'qixi', src: `${baseUrl}/7.png` },
		{ id: 'mid-autumn', src: `${baseUrl}/8.png` },
	],
	[
		{ id: 'lantern', src: `${baseUrl}/9.png` },
		{ id: 'laba', src: `${baseUrl}/10.png` },
		{ id: 'qingming', src: `${baseUrl}/11.png` },
		{ id: 'chongyang', src: `${baseUrl}/12.png` },
	],
];

const zoomedItem = ref(null);

function zoomImage(item) {
	zoomedItem.value = item;
}

function closeZoom() {
	zoomedItem.value = null;
}
</script>

<style scoped>
.grid {
	display: flex;
	flex-direction: column;
	gap: 10px;
	margin-top: 20px;
}

.row {
	display: flex;
	gap: 10px;
	justify-content: center;
}

.cell {
	cursor: pointer;
	transition: transform 0.2s;
}

.cell:hover {
	transform: scale(1.05);
}

.cell img {
	width: 150px;
	height: 150px;
	object-fit: cover;
	border-radius: 8px;
}

.overlay {
	position: fixed;
	top: 0;
	left: 0;
	width: 100%;
	height: 100%;
	background-color: rgba(0, 0, 0, 0.8);
	display: flex;
	justify-content: center;
	align-items: center;
	z-index: 1000;
	cursor: pointer;
}

.zoom-container img {
	max-width: 90vw;
	max-height: 90vh;
	object-fit: contain;
	border-radius: 12px;
}
</style>
