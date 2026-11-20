<script setup lang="ts">
import {ref,onMounted,onBeforeUnmount,watch} from 'vue'
import * as echarts from 'echarts/core'
import {RadarChart} from 'echarts/charts'
import {RadarComponent,TooltipComponent} from 'echarts/components'
import {CanvasRenderer} from 'echarts/renderers'
import {v5Theme} from '../lib/echarts-v5-theme'
import {dimLabels} from '../lib/api'
import {useApp} from '../stores/app'
const props=defineProps<{scores:Record<string,number>}>()
echarts.use([RadarChart,RadarComponent,TooltipComponent,CanvasRenderer])
const el=ref<HTMLElement|null>(null);const store=useApp();let chart:echarts.ECharts|undefined
function render(){if(!el.value)return; if(!chart)chart=echarts.init(el.value,v5Theme)
 const keys=Object.keys(dimLabels)
 chart.setOption({color:['#D4AF37'],tooltip:{trigger:'item',valueFormatter:(v:any)=>`${v} / 100`},radar:{center:['50%','51%'],radius:'62%',indicator:keys.map(k=>({name:dimLabels[k][store.lang],max:100})),axisName:{color:'#505975',fontSize:12},splitLine:{lineStyle:{color:'#e6eaf5'}},splitArea:{areaStyle:{color:['#f9faff','#fff']}},axisLine:{lineStyle:{color:'#e6eaf5'}}},series:[{type:'radar',data:[{value:keys.map(k=>props.scores?.[k]||0),areaStyle:{color:'rgba(212,175,55,.24)'},lineStyle:{color:'#BA9230',width:3},symbol:'circle',symbolSize:6,itemStyle:{color:'#0B0B49'}}]}]})}
function resize(){chart?.resize()}
onMounted(()=>{render();window.addEventListener('resize',resize)})
onBeforeUnmount(()=>{window.removeEventListener('resize',resize);chart?.dispose()})
watch(()=>[props.scores,store.lang],render,{deep:true})
</script><template><div ref="el" class="radar-chart" role="img" :aria-label="store.label('Диаграмма образовательных интересов','Qiziqishlar diagrammasi')"></div></template>
