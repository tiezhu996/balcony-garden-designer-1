<template>
  <div class="balcony-canvas-container">
    <div class="canvas-wrapper" ref="canvasWrapper">
      <canvas ref="fabricCanvas"></canvas>
    </div>
    <div class="canvas-toolbar">
      <el-button-group>
        <el-tooltip content="显示网格">
          <el-button :type="editorStore.showGrid ? 'primary' : 'default'" @click="editorStore.toggleGrid">
            <el-icon><Grid /></el-icon>
          </el-button>
        </el-tooltip>
        <el-tooltip content="光照模拟">
          <el-button :type="editorStore.showLightSimulation ? 'warning' : 'default'" @click="toggleLight">
            <el-icon><Sunny /></el-icon>
          </el-button>
        </el-tooltip>
        <el-tooltip content="承重风险区域">
          <el-button :type="editorStore.showLoadOverlay ? 'danger' : 'default'" @click="editorStore.toggleLoadOverlay">
            <el-icon><Warning /></el-icon>
          </el-button>
        </el-tooltip>
        <el-tooltip content="清空画布">
          <el-button type="danger" @click="clearCanvas">
            <el-icon><Delete /></el-icon>
          </el-button>
        </el-tooltip>
      </el-button-group>
    </div>
    <div v-if="editorStore.showLightSimulation" class="light-controls">
      <span class="light-label">时间: {{ editorStore.currentHour }}:00</span>
      <el-slider
        v-model="editorStore.currentHour"
        :min="6"
        :max="18"
        :step="1"
        @change="updateLightOverlay"
      />
    </div>
  </div>
</template>

<script setup lang="ts">import { ref, onMounted, watch, onBeforeUnmount } from 'vue';
import { fabric } from 'fabric';
import { useEditorStore } from '@/stores/editor';
import { lightApi } from '@/api';
import { Grid, Sunny, Delete, Warning } from '@element-plus/icons-vue';
import type { CanvasElement, LightZone, LoadCell } from '@/types';
type FabricEvent = { target?: any; selected?: any[] };
const props = defineProps<{
 scale?: number;
}>();
const emit = defineEmits<{
 (e: 'thumbnail', data: string): void;
}>();
const editorStore = useEditorStore();
const fabricCanvas = ref<HTMLCanvasElement | null>(null);
const canvasWrapper = ref<HTMLDivElement | null>(null);
let canvas: any = null;
let lightZones: LightZone[] = [];
let lightOverlay: any = null;
let loadOverlayObjects: any[] = [];
const SCALE_FACTOR = props.scale || 100;
onMounted(async () => {
 initCanvas();
 await loadLightZones();
 syncElementsFromStore();
 updateLoadOverlay();
});
onBeforeUnmount(() => {
 if (canvas) {
 canvas.dispose();
 }
});
function initCanvas() {
 if (!fabricCanvas.value || !canvasWrapper.value)
 return;
 const width = editorStore.balconyConfig.length * SCALE_FACTOR;
 const height = editorStore.balconyConfig.width * SCALE_FACTOR;
 canvas = new fabric.Canvas(fabricCanvas.value, {
 width,
 height,
 backgroundColor: '#f0f9eb',
 selection: true
 });
 setupGrid();
 setupEventListeners();
}
function setupGrid() {
 if (!canvas)
 return;
 const gridSize = editorStore.balconyConfig.gridSize;
 const width = canvas.width!;
 const height = canvas.height!;
 for (let i = 0; i <= width; i += gridSize) {
 const line = new fabric.Line([i, 0, i, height], {
 stroke: '#d1d5db',
 strokeWidth: 0.5,
 selectable: false,
 evented: false
 });
 canvas.add(line);
 }
 for (let i = 0; i <= height; i += gridSize) {
 const line = new fabric.Line([0, i, width, i], {
 stroke: '#d1d5db',
 strokeWidth: 0.5,
 selectable: false,
 evented: false
 });
 canvas.add(line)
 ;
 }
}
function setupEventListeners() {
 if (!canvas)
 return;
 canvas.on('object:modified', (e: FabricEvent) => {
 const obj = e.target;
 if (!obj || !obj.data?.id)
 return;
 if (editorStore.showGrid) {
 const gridSize = editorStore.balconyConfig.gridSize;
 obj.set({
 left: Math.round(obj.left! / gridSize) * gridSize,
 top: Math.round(obj.top! / gridSize) * gridSize
 });
 canvas.renderAll();
 }
 updateElementFromFabric(obj);
 });
 canvas.on('object:moving', (e: FabricEvent) => {
 const obj = e.target;
 if (!obj || !obj.data?.id)
 return;
 updateElementFromFabric(obj);
 });
 canvas.on('object:scaling', (e: FabricEvent) => {
 const obj = e.target;
 if (!obj || !obj.data?.id)
 return;
 updateElementFromFabric(obj);
 });
 canvas.on('object:rotating', (e: FabricEvent) => {
 const obj = e.target;
 if (!obj || !obj.data?.id)
 return;
 updateElementFromFabric(obj);
 });
 canvas.on('object:selected', (e: FabricEvent) => {
 const obj = e.selected?.[0];
 if (obj?.data?.id) {
 editorStore.selectElement(obj.data.id);
 }
 });
 canvas.on('selection:cleared', () => {
 editorStore.selectElement(null);
 });
}
function syncElementsFromStore() {
 if (!canvas)
 return;
 const objects = canvas.getObjects().filter((obj: any) => obj.data?.id);
 objects.forEach((obj: any) => canvas!.remove(obj));
 editorStore.elements.forEach(element => {
 addElementToCanvas(element);
 });
}
function addElementToCanvas(element: CanvasElement) {
 if (!canvas)
 return;
 const rect = new fabric.Rect({
 left: element.x,
 top: element.y,
 width: element.width,
 height: element.height,
 fill: getElementColor(element.type),
 stroke: '#2563eb',
 strokeWidth: 2,
 rx: 4,
 ry: 4,
 data: { id: element.id }
 });
 const text = new fabric.Text(element.icon, {
 left: element.x + element.width / 2,
 top: element.y + element.height / 2,
 fontSize: Math.min(element.width, element.height) * 0.6,
 originX: 'center',
 originY: 'center',
 selectable: false,
 evented: false
 });
 const group = new fabric.Group([rect, text], {
 left: element.x,
 top: element.y,
 angle: element.rotation,
 scaleX: element.scaleX,
 scaleY: element.scaleY,
 data: { id: element.id }
 });
 canvas.add(group);
}
function updateElementFromFabric(obj: any) {
 if (!obj.data?.id)
 return;
 editorStore.updateElement(obj.data.id, {
 x: obj.left || 0,
 y: obj.top || 0,
 rotation: obj.angle || 0,
 scaleX: obj.scaleX || 1,
 scaleY: obj.scaleY || 1
 });
}
function getElementColor(type: string): string {
 const colors: Record<string, string> = {
 plant: '#bbf7d0',
 pot: '#fcd34d',
 shelf: '#fed7aa',
 table: '#bfdbfe',
 chair: '#c4b5fd',
 lamp: '#fecaca'
 };
 return colors[type] || '#e5e7eb';
}
async function loadLightZones() {
 lightZones = await lightApi.simulate(editorStore.balconyConfig.orientation, editorStore.balconyConfig.floor);
}
function toggleLight() {
 editorStore.toggleLightSimulation();
 if (editorStore.showLightSimulation) {
 updateLightOverlay();
 }
 else {
 removeLightOverlay();
 }
}
function updateLightOverlay() {
 if (!canvas || !editorStore.showLightSimulation)
 return;
 removeLightOverlay();
 const currentZone = lightZones.find(z => z.hour === editorStore.currentHour);
 if (!currentZone || !currentZone.zones.length)
 return;
 const zone = currentZone.zones[0];
 const intensity = zone.intensity;
 let color: string;
 if (intensity > 0.7) {
 color = `rgba(255, 236, 153, ${0.4})`;
 }
 else if (intensity > 0.4) {
 color = `rgba(254, 240, 138, ${0.25})`;
 }
 else {
 color = `rgba(148, 163, 184, ${0.2})`;
 }
 lightOverlay = new fabric.Rect({
 left: 0,
 top: 0,
 width: canvas.width!,
 height: canvas.height!,
 fill: color,
 selectable: false,
 evented: false
 });
 canvas.add(lightOverlay);
 canvas.sendToBack(lightOverlay);
}
function removeLightOverlay() {
 if (!canvas || !lightOverlay)
 return;
 canvas.remove(lightOverlay);
 lightOverlay = null;
}
function getLoadCellColor(cell: LoadCell): string {
 if (cell.status === 'danger') {
 return 'rgba(239, 68, 68, 0.45)';
 }
 if (cell.status === 'warning') {
 return 'rgba(245, 158, 11, 0.35)';
 }
 return 'rgba(34, 197, 94, 0.12)';
}
function updateLoadOverlay() {
 if (!canvas)
 return;
 removeLoadOverlay();
 if (!editorStore.showLoadOverlay)
 return;
 const analysis = editorStore.loadAnalysis;
 analysis.cells.forEach((cell) => {
 if (cell.status === 'safe' && cell.weightKg <= 0)
 return;
 const objects: any[] = [];
 const rect = new fabric.Rect({
 left: cell.x,
 top: cell.y,
 width: cell.width,
 height: cell.height,
 fill: getLoadCellColor(cell),
 stroke: cell.status === 'safe' ? 'rgba(34,197,94,0.25)' : 'rgba(0,0,0,0.2)',
 strokeWidth: cell.status === 'safe' ? 0 : 1,
 selectable: false,
 evented: false
 });
 objects.push(rect);
 if (cell.status !== 'safe') {
 const label = new fabric.Text(`${cell.loadKgPerM2.toFixed(0)}`, {
 left: cell.x + cell.width / 2,
 top: cell.y + cell.height / 2,
 fontSize: 11,
 fontWeight: 'bold',
 fill: cell.status === 'danger' ? '#7f1d1d' : '#92400e',
 originX: 'center',
 originY: 'center',
 selectable: false,
 evented: false
 });
 objects.push(label);
 }
 const group = new fabric.Group(objects, {
 left: cell.x,
 top: cell.y,
 selectable: false,
 evented: false,
 data: { loadOverlay: true }
 });
 canvas.add(group);
 canvas.sendToBack(group);
 loadOverlayObjects.push(group);
 });
 if (lightOverlay) {
 canvas.sendToBack(lightOverlay);
 }
 canvas.renderAll();
}
function removeLoadOverlay() {
 if (!canvas)
 return;
 loadOverlayObjects.forEach((obj) => canvas.remove(obj));
 loadOverlayObjects = [];
}
function clearCanvas() {
 editorStore.clearCanvas();
 syncElementsFromStore();
}
function addPlantElement(plant: any, x: number, y: number) {
 const element = {
 type: 'plant' as const,
 plantId: plant.id,
 x,
 y,
 rotation: 0,
 scaleX: 1,
 scaleY: 1,
 width: plant.potDiameter,
 height: plant.potDiameter,
 season: editorStore.currentSeason,
 name: plant.name,
 icon: plant.seasons[editorStore.currentSeason],
 price: plant.price
 };
 editorStore.addElement(element);
 addElementToCanvas({
 ...element,
 id: `temp-${Date.now()}`
 });
 syncElementsFromStore();
}
function addFurnitureElement(furniture: any, x: number, y: number) {
 const element = {
 type: furniture.type,
 x,
 y,
 rotation: 0,
 scaleX: 1,
 scaleY: 1,
 width: furniture.width,
 height: furniture.height,
 season: editorStore.currentSeason,
 name: furniture.name,
 icon: furniture.icon,
 price: furniture.price
 };
 editorStore.addElement(element);
 addElementToCanvas({
 ...element,
 id: `temp-${Date.now()}`
 });
 syncElementsFromStore();
}
function generateThumbnail(): string {
 if (!canvas)
 return '';
 return canvas.toDataURL();
}
watch(() => editorStore.currentSeason, () => {
 syncElementsFromStore();
});
watch(() => editorStore.showGrid, () => {
 if (!canvas)
 return;
 const gridLines = canvas.getObjects().filter((obj: any) => !obj.data?.id);
 gridLines.forEach((line: any) => {
 line.set('visible', editorStore.showGrid);
 });
 canvas.renderAll();
});
watch(() => [editorStore.balconyConfig.orientation, editorStore.balconyConfig.floor], async () => {
 await loadLightZones();
 if (editorStore.showLightSimulation) {
 updateLightOverlay();
 }
}, { deep: true });
watch(() => editorStore.showLoadOverlay, () => {
 updateLoadOverlay();
});
watch(() => [editorStore.elements, editorStore.balconyConfig.length, editorStore.balconyConfig.width, editorStore.balconyConfig.allowedLoad], () => {
 updateLoadOverlay();
}, { deep: true });
defineExpose({
 addPlantElement,
 addFurnitureElement,
 generateThumbnail
});
</script>

<style scoped>
.balcony-canvas-container {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20px;
}

.canvas-wrapper {
  border: 2px solid #3b82f6;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.canvas-toolbar {
  margin-top: 16px;
}

.light-controls {
  margin-top: 16px;
  padding: 16px;
  background: #fffbeb;
  border-radius: 8px;
  width: 100%;
  max-width: 400px;
}

.light-label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: #92400e;
}
</style>
