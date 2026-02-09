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

import imgEaster from './assets/复活节.png';
import imgHalloween from './assets/万圣节.png';
import imgDragonBoat from './assets/端午节.png';
import imgValentine from './assets/情人节.png';
import imgSpring from './assets/春节.png';
import imgChristmas from './assets/圣诞节.png';
import imgQixi from './assets/七夕节.png';
import imgMidAutumn from './assets/中秋节.png';
import imgLantern from './assets/元宵节.png';
import imgLaba from './assets/腊八节.png';
import imgQingming from './assets/清明节.png';
import imgChongyang from './assets/重阳节.png';

const images = [
	[
		{ id: 'easter', src: imgEaster },
		{ id: 'halloween', src: imgHalloween },
		{ id: 'dragon-boat', src: imgDragonBoat },
		{ id: 'valentine', src: imgValentine },
	],
	[
		{ id: 'spring', src: imgSpring },
		{ id: 'christmas', src: imgChristmas },
		{ id: 'qixi', src: imgQixi },
		{ id: 'mid-autumn', src: imgMidAutumn },
	],
	[
		{ id: 'lantern', src: imgLantern },
		{ id: 'laba', src: imgLaba },
		{ id: 'qingming', src: imgQingming },
		{ id: 'chongyang', src: imgChongyang },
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
