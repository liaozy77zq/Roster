<template>
  <div class="dashboard">
    <div class="dashboard-header">
      <div class="date-selector">
        <el-date-picker
          v-model="currentDate"
          type="month"
          placeholder="选择月份"
          @change="handleMonthChange"
        />
        <el-button type="primary" @click="refreshRoster">
          <el-icon><Refresh /></el-icon>
          刷新
        </el-button>
      </div>
      <div class="actions">
        <el-button type="primary" @click="printCalendar">
          <el-icon><Printer /></el-icon>
          打印日历
        </el-button>
        <el-button type="warning" @click="saveAsImage">
          <el-icon><Picture /></el-icon>
          保存为图片
        </el-button>
        <el-button type="success" @click="exportCurrentMonth">
          <el-icon><Download /></el-icon>
          导出当前月份
        </el-button>
      </div>
    </div>

    <div class="calendar-container">
      <FullCalendar
        ref="fullCalendar"
        :options="calendarOptions"
      />
    </div>

    <!-- 拖拽排班对话框 -->
    <el-dialog
      v-model="dragDialogVisible"
      title="排班信息"
      width="400px"
    >
      <div v-if="dragEvent">
        <el-form label-width="100px">
          <el-form-item label="日期">
            <span>{{ formatDate(dragEvent.start) }}</span>
          </el-form-item>
          <el-form-item label="当前人员">
            <span>{{ dragEvent.title }}</span>
          </el-form-item>
          <el-form-item label="更改为">
            <el-select
              v-model="selectedPersonnel"
              placeholder="选择人员"
              style="width: 100%"
            >
              <el-option
                v-for="person in personnelList"
                :key="person.id"
                :label="person.name"
                :value="person.id"
              />
            </el-select>
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <el-button @click="dragDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveDragChange">确认</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Refresh, Download, Printer, Picture } from '@element-plus/icons-vue'
import FullCalendar from '@fullcalendar/vue3'
import dayGridPlugin from '@fullcalendar/daygrid'
import interactionPlugin from '@fullcalendar/interaction'
import moment from 'moment'
import html2canvas from 'html2canvas'
import { personnelApi, rosterApi, shiftApi, holidayApi } from '@/utils/api'

const currentDate = ref(new Date())
const personnelList = ref([])
const shiftList = ref([])
const holidayData = ref([])
const fullCalendar = ref(null)
const dragDialogVisible = ref(false)
const dragEvent = ref(null)
const selectedPersonnel = ref(null)
const rosterData = ref([])

const calendarOptions = computed(() => {
  return {
    plugins: [dayGridPlugin, interactionPlugin],
    initialView: 'dayGridMonth',
    locale: 'zh-cn',
    firstDay: 1, // 设置周一为一周的第一天 (0=周日, 1=周一, ..., 6=周六)
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: ''
    },
    editable: true,
    selectable: true,
    selectMirror: true,
    dayMaxEvents: true,
    events: generateCalendarEvents(),
    eventDrop: handleEventDrop,
    eventClick: handleEventClick,
    dateClick: handleDateClick,
    datesSet: handleDatesSet,
    eventContent: function(arg) {
      const event = arg.event
      const name = event.extendedProps.name

      return {
        html: `
          <div class="custom-event">
            <div class="event-name">${name}</div>
          </div>
        `
      }
    },
    dayCellClassNames: function(date) {
      const classes = []
      const dateStr = moment(date.date).format('YYYY-MM-DD')

      const dayInfo = holidayData.value.find(d => d.date === dateStr)
      if (dayInfo) {
        if (dayInfo.isHoliday) {
          classes.push('holiday-cell')
        } else if (dayInfo.isWorkday) {
          classes.push('workday-cell')
        } else if (dayInfo.isWeekend) {
          classes.push('weekend-cell')
        }
      } else if (date.day === 0 || date.day === 6) {
        classes.push('weekend-cell')
      }

      return classes
    },
    dayCellContent: function(arg) {
      const dateStr = moment(arg.date).format('YYYY-MM-DD')
      let content = { html: arg.dayNumberText }

      const dayInfo = holidayData.value.find(d => d.date === dateStr)
      if (dayInfo) {
        let lunarText = ''
        let holidayText = ''
        let specialText = ''

        const specialDates = getSpecialDateText(dayInfo)

        if (dayInfo.lunar && dayInfo.lunar.dayName) {
          lunarText = dayInfo.lunar.dayName
          if (dayInfo.lunar.day === 1) {
            lunarText = dayInfo.lunar.monthName + '月初'
          } else if (dayInfo.lunar.day === 15) {
            lunarText = '十五'
          }
        }

        if (dayInfo.holiday) {
          holidayText = dayInfo.holiday.name
        }

        if (specialDates.solarFestival) {
          specialText = specialDates.solarFestival
        } else if (specialDates.solarTerm) {
          specialText = specialDates.solarTerm
        } else if (specialDates.lunarFestival) {
          specialText = specialDates.lunarFestival
        }

        let displayText = ''
        let textClass = ''

        if (holidayText) {
          displayText = holidayText
          textClass = 'holiday-text'
        } else if (specialText) {
          displayText = specialText
          textClass = 'special-text'
        } else if (lunarText) {
          displayText = lunarText
          textClass = 'lunar-only'
        }

        if (displayText) {
          content.html = `${arg.dayNumberText}<div class="lunar-text ${textClass}">${displayText}</div>`
        }
      }

      return content
    }
  }
})

const generateCalendarEvents = () => {
  const events = []

  rosterData.value.forEach(roster => {
    const title = `${roster.name}${roster.department ? `(${roster.department})` : ''}`
    events.push({
      id: roster.id,
      title: title,
      start: roster.date,
      backgroundColor: roster.color,
      borderColor: roster.color,
      extendedProps: {
        personnel_id: roster.personnel_id,
        shift_id: roster.shift_id,
        department: roster.department,
        name: roster.name,
        shift_name: roster.shift_name
      }
    })
  })

  return events
}

const handleMonthChange = () => {
  // 通过FullCalendar API改变显示的月份
  if (fullCalendar.value) {
    const calendarApi = fullCalendar.value.getApi()
    calendarApi.gotoDate(currentDate.value)
  }
  loadRosterData()
}

const refreshRoster = () => {
  loadRosterData()
  ElMessage.success('刷新成功')
}

const loadRosterData = async () => {
  try {
    const year = moment(currentDate.value).year()
    const month = moment(currentDate.value).month() + 1

    console.log(`正在加载 ${year}年${month}月的数据...`)

    const [roster, personnel, shifts, monthInfo] = await Promise.all([
      rosterApi.getMonthRoster(year, month),
      personnelApi.getAll(),
      shiftApi.getAll(),
      holidayApi.getMonthInfo(year, month)
    ])

    console.log('节假日数据:', monthInfo)
    console.log('节假日数据长度:', monthInfo.length)
    console.log('第一个日期的农历信息:', monthInfo[0]?.lunar)

    rosterData.value = roster
    personnelList.value = personnel
    shiftList.value = shifts
    holidayData.value = monthInfo

    // 确保日历显示正确的月份
    setTimeout(() => {
      if (fullCalendar.value) {
        const calendarApi = fullCalendar.value.getApi()
        calendarApi.gotoDate(currentDate.value)
        calendarApi.render()
      }
    }, 100)
  } catch (error) {
    console.error('加载排班数据失败:', error)
    ElMessage.error('加载排班数据失败')
  }
}

const handleEventDrop = async (info) => {
  try {
    await ElMessageBox.confirm('确定要更改排班日期吗？', '确认', {
      type: 'warning'
    })

    await rosterApi.update(info.event.id, {
      date: moment(info.event.start).format('YYYY-MM-DD'),
      personnel_id: info.event.extendedProps.personnel_id,
      shift_id: info.event.extendedProps.shift_id
    })

    ElMessage.success('排班修改成功')
  } catch (error) {
    info.revert()
    if (error !== 'cancel') {
      ElMessage.error('排班修改失败')
    }
  }
}

const handleEventClick = (info) => {
  dragEvent.value = info.event
  selectedPersonnel.value = info.event.extendedProps.personnel_id
  dragDialogVisible.value = true
}

const handleDateClick = (info) => {
  // 可以在这里点击日期创建排班的逻辑
}

const handleDatesSet = (info) => {
  // 当用户点击前进/后退按钮时，更新currentDate并刷新数据
  const newDate = info.view.currentStart
  currentDate.value = newDate
  loadRosterData()
}

const saveDragChange = async () => {
  try {
    if (!selectedPersonnel.value) {
      ElMessage.warning('请选择人员')
      return
    }

    await rosterApi.update(dragEvent.value.id, {
      date: moment(dragEvent.value.start).format('YYYY-MM-DD'),
      personnel_id: selectedPersonnel.value,
      shift_id: dragEvent.value.extendedProps.shift_id
    })

    dragDialogVisible.value = false
    loadRosterData()
    ElMessage.success('排班修改成功')
  } catch (error) {
    ElMessage.error('排班修改失败')
  }
}

const exportCurrentMonth = async () => {
  try {
    const year = moment(currentDate.value).year()
    const month = moment(currentDate.value).month() + 1

    console.log(`正在导出${year}年${month}月排班表...`)

    const response = await rosterApi.exportExcel(year, month)
    console.log('导出API响应状态:', response.status)

    const blob = new Blob([response], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    })

    const link = document.createElement('a')
    link.href = window.URL.createObjectURL(blob)
    link.download = `排班表_${year}_${month}.xlsx`
    link.click()

    ElMessage.success('导出成功')
  } catch (error) {
    console.error('导出失败详情:', error)
    ElMessage.error(`导出失败: ${error.message || '网络错误'}`)
  }
}

const formatDate = (date) => {
  return moment(date).format('YYYY年MM月DD日')
}

const printCalendar = () => {
  const year = moment(currentDate.value).year()
  const month = moment(currentDate.value).month() + 1

  const calendarElement = document.querySelector('.calendar-container')
  const printContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>${year}年${month}月排班表</title>
      <style>
        @page {
          size: landscape;
          margin: 0.3cm;
        }

        body {
          margin: 0;
          padding: 10px;
          font-family: Arial, sans-serif;
        }

        .print-header {
          text-align: center;
          margin-bottom: 10px;
        }

        .print-title {
          font-size: 28px;
          font-weight: bold;
          margin-bottom: 8px;
          color: #333;
        }

        .print-time {
          font-size: 16px;
          color: #666;
          margin-bottom: 15px;
        }

        .calendar-content {
          transform: scale(0.75);
          transform-origin: top center;
          width: 130%;
          height: auto;
          margin: 0 auto;
        }

        .fc-theme-standard .fc-scrollgrid {
          border: none;
        }

        .fc-daygrid-day {
          min-height: 60px !important;
        }

        .fc-daygrid-day-events {
          min-height: 35px !important;
          margin-top: 3px !important;
        }

        .fc-event {
          font-size: 24px !important;
          padding: 2px 4px !important;
          margin: 2px 4px !important;
          line-height: 1.2 !important;
        }

        .fc-col-header-cell-cushion {
          font-size: 20px !important;
          font-weight: bold !important;
        }

        .fc-daygrid-day-number {
          font-size: 18px !important;
          font-weight: bold !important;
        }

        .lunar-text {
          font-size: 10px !important;
          margin-top: 2px !important;
          line-height: 1.1 !important;
        }

        .fc-daygrid-event {
          margin: 2px 4px !important;
        }

        .fc-daygrid-event-harness {
          margin: 0 4px !important;
        }
      </style>
    </head>
    <body>
      <div class="print-header">
        <div class="print-title">${year}年${month}月排班表</div>
        <div class="print-time">打印时间：${moment().format('YYYY年MM月DD日 HH:mm')}</div>
      </div>
      <div class="calendar-content">
        ${calendarElement.innerHTML}
      </div>
    </body>
    </html>
  `

  const printWindow = window.open('', '_blank')
  printWindow.document.write(printContent)
  printWindow.document.close()

  printWindow.onload = () => {
    printWindow.print()
    printWindow.close()
  }

  ElMessage.success('打印任务已发送')
}

const saveAsImage = async () => {
  try {
    ElMessage.info('正在生成图片，请稍候...')

    const year = moment(currentDate.value).year()
    const month = moment(currentDate.value).month() + 1

    // 获取当前页面的日历元素
    const calendarElement = document.querySelector('.calendar-container')
    const fcElement = calendarElement.querySelector('.fc')

    // 只截取FullCalendar的核心部分，不包含顶部控制按钮
    const fcViewHarness = fcElement.querySelector('.fc-view-harness')

    if (!fcViewHarness) {
      ElMessage.error('无法获取日历内容')
      return
    }

    // 创建一个临时容器，只包含日历核心内容
    const tempContainer = document.createElement('div')
    tempContainer.style.backgroundColor = 'white'
    tempContainer.style.padding = '20px'
    tempContainer.style.width = '1360px'
    tempContainer.style.minHeight = '850px'

    // 创建标题
    const titleElement = document.createElement('div')
    titleElement.style.textAlign = 'center'
    titleElement.style.marginBottom = '20px'
    titleElement.innerHTML = `
      <h1 style="margin: 0 0 10px 0; font-size: 36px; font-weight: bold; color: #333;">${year}年${month}月排班表</h1>
      <p style="margin: 0; font-size: 21px; color: #666;">生成时间：${moment().format('YYYY年MM月DD日 HH:mm')}</p>
    `

    // 克隆日历核心内容
    const calendarClone = fcViewHarness.cloneNode(true)

    // 将元素添加到临时容器
    tempContainer.appendChild(titleElement)
    tempContainer.appendChild(calendarClone)

    // 将临时容器添加到页面（但不显示）
    tempContainer.style.position = 'absolute'
    tempContainer.style.left = '-9999px'
    document.body.appendChild(tempContainer)

    // 调整克隆日历的样式以确保完整显示
    calendarClone.style.width = '1320px'
    calendarClone.style.height = '800px'
    calendarClone.style.minHeight = '800px'
    calendarClone.style.overflow = 'visible'

    // 为图片输出应用放大的字体样式
    const style = document.createElement('style')
    style.textContent = `
      .fc-col-header-cell-cushion { font-size: 36px !important; }
      .fc-daygrid-day-number { font-size: 32px !important; }
      .custom-event { font-size: 42px !important; padding: 4px 8px !important; margin: 4px 8px !important; }
      .lunar-text { font-size: 18px !important; margin-top: 4px !important; }
      .fc-daygrid-day-events { margin-top: 6px !important; min-height: 40px !important; }
      .fc-daygrid-event { margin: 4px 8px !important; }
      .fc-daygrid-event-harness { margin: 0 8px !important; }

      /* 周末样式 */
      .fc-day-sat .fc-daygrid-day-number,
      .fc-day-sun .fc-daygrid-day-number {
        color: #e65100 !important;
        font-weight: bold !important;
      }

      .fc-col-header-cell.fc-day-sat .fc-col-header-cell-cushion,
      .fc-col-header-cell.fc-day-sun .fc-col-header-cell-cushion {
        color: #e65100 !important;
        font-weight: bold !important;
      }

      /* 周末的农历文本样式 */
      .fc-day-sat .lunar-text.lunar-only,
      .fc-day-sun .lunar-text.lunar-only {
        color: #e65100 !important;
        font-weight: bold !important;
      }

      /* 节假日文本样式 */
      .lunar-text.holiday-text {
        color: #e74c3c !important;
        font-weight: bold !important;
      }

      .lunar-text.special-text {
        color: #3498db !important;
        font-weight: bold !important;
      }

      .lunar-text.festival-text {
        color: #f39c12 !important;
        font-weight: bold !important;
      }
    `
    calendarClone.appendChild(style)

    // 确保克隆的日历内容都可见
    const clonedDayGridElements = calendarClone.querySelectorAll('.fc-daygrid')
    clonedDayGridElements.forEach(element => {
      element.style.visibility = 'visible'
      element.style.display = 'block'
    })

    const clonedDayRows = calendarClone.querySelectorAll('.fc-daygrid-row')
    clonedDayRows.forEach(row => {
      row.style.display = 'table-row'
      row.style.visibility = 'visible'
      row.style.height = 'auto'
    })

    const clonedDayCells = calendarClone.querySelectorAll('.fc-daygrid-day')
    clonedDayCells.forEach(cell => {
      cell.style.display = 'table-cell'
      cell.style.visibility = 'visible'
      cell.style.height = 'auto'
    })

    // 等待样式应用和渲染完成
    await new Promise(resolve => setTimeout(resolve, 500))

    // 强制重绘
    tempContainer.offsetHeight

    // 再次确保所有日历元素可见
    const allCalendarElements = calendarClone.querySelectorAll('.fc-daygrid-day, .fc-daygrid-row, .fc-daygrid, .fc-daygrid-body, .fc-daygrid-table')
    allCalendarElements.forEach(element => {
      if (element.style.display === 'none') {
        element.style.display = element.tagName === 'TABLE' ? 'table' : 'block'
      }
      element.style.visibility = 'visible'
    })

    // 获取临时容器的实际尺寸
    const rect = tempContainer.getBoundingClientRect()
    const actualWidth = 1360 * 2 // 使用固定的宽度确保完整显示，考虑字体放大
    const actualHeight = Math.max(rect.height * 1.5, tempContainer.scrollHeight * 1.5, 1200) // 确保足够高度显示6行

    // 使用 html2canvas 截图临时容器
    const canvas = await html2canvas(tempContainer, {
      backgroundColor: '#ffffff',
      scale: 3,
      useCORS: true,
      allowTaint: true,
      logging: false,
      scrollX: 0,
      scrollY: 0,
      width: actualWidth,
      height: actualHeight,
      windowWidth: actualWidth,
      windowHeight: actualHeight,
      foreignObjectRendering: false,
      removeContainer: false,
      onclone: (clonedDoc) => {
        // 在克隆的文档中也确保日历元素可见
        const clonedCalendarElements = clonedDoc.querySelectorAll('.fc-daygrid-day, .fc-daygrid-row, .fc-daygrid, .fc-daygrid-body, .fc-daygrid-table')
        clonedCalendarElements.forEach(element => {
          if (element.style.display === 'none') {
            element.style.display = element.tagName === 'TABLE' ? 'table' : 'block'
          }
          element.style.visibility = 'visible'
        })
      }
    })

    // 清理临时容器
    document.body.removeChild(tempContainer)

    // 将 canvas 转换为图片并下载
    canvas.toBlob((blob) => {
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `排班表_${year}_${month}.png`
      link.click()
      URL.revokeObjectURL(url)

      ElMessage.success('图片保存成功')
    }, 'image/png')

  } catch (error) {
    console.error('保存图片失败:', error)
    ElMessage.error('保存图片失败，请重试')
  }
}

const getLunarFestival = (lunarMonth, lunarDay) => {
  const lunarFestivals = {
    '1-1': '春节',
    '1-15': '元宵节',
    '2-2': '龙抬头',
    '3-3': '上巳节',
    '5-5': '端午节',
    '7-7': '七夕节',
    '7-15': '中元节',
    '8-15': '中秋节',
    '9-9': '重阳节',
    '10-1': '寒衣节',
    '12-8': '腊八节',
    '12-23': '小年',
    '12-30': '除夕'
  }

  const key = `${lunarMonth}-${lunarDay}`
  return lunarFestivals[key] || null
}

const getSpecialDateText = (dayInfo) => {
  const date = moment(dayInfo.date)
  const month = date.month() + 1
  const day = date.date()

  const solarFestivals = {
    '1-1': '元旦',
    '2-14': '情人节',
    '3-8': '妇女节',
    '3-12': '植树节',
    '4-1': '愚人节',
    '4-4': '清明节',
    '5-1': '劳动节',
    '5-4': '青年节',
    '6-1': '儿童节',
    '7-1': '建党节',
    '8-1': '建军节',
    '9-10': '教师节',
    '10-1': '国庆节',
    '12-25': '圣诞节'
  }

  const solarTerms = {
    '2-4': '立春',
    '2-19': '雨水',
    '3-5': '惊蛰',
    '3-20': '春分',
    '4-4': '清明',
    '4-20': '谷雨',
    '5-5': '立夏',
    '5-21': '小满',
    '6-5': '芒种',
    '6-21': '夏至',
    '7-7': '小暑',
    '7-22': '大暑',
    '8-7': '立秋',
    '8-23': '处暑',
    '9-7': '白露',
    '9-23': '秋分',
    '10-8': '寒露',
    '10-23': '霜降',
    '11-7': '立冬',
    '11-22': '小雪',
    '12-7': '大雪',
    '12-22': '冬至'
  }

  const solarKey = `${month}-${day}`
  const solarFestival = solarFestivals[solarKey]
  const solarTerm = solarTerms[solarKey]

  return {
    solarFestival,
    solarTerm,
    lunarFestival: dayInfo.lunar ? getLunarFestival(dayInfo.lunar.month, dayInfo.lunar.day) : null
  }
}

watch(holidayData, (newData) => {
  console.log('节假日数据变化:', newData.length)
  if (fullCalendar.value) {
    fullCalendar.value.getApi().render()
  }
}, { deep: true })

onMounted(() => {
  // 设置当前日期为今天
  currentDate.value = new Date()
  loadRosterData()
})
</script>

<style scoped>
.dashboard {
  background: white;
  border-radius: 8px;
  padding: 20px;
}

.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.date-selector {
  display: flex;
  gap: 10px;
  align-items: center;
}

.calendar-container {
  height: 540px;
}

:deep(.fc-event) {
  cursor: pointer;
}

:deep(.fc-event-title) {
  font-size: 12px;
  white-space: normal;
  overflow: hidden;
  text-overflow: ellipsis;
}

:deep(.holiday-cell) {
  background-color: #fef0f0 !important;
}

:deep(.workday-cell) {
  background-color: #f0f9ff !important;
}

:deep(.weekend-cell) {
  background-color: #fafafa !important;
}

:deep(.fc-day-sat .fc-daygrid-day-number),
:deep(.fc-day-sun .fc-daygrid-day-number) {
  color: #e65100 !important;
  font-weight: bold;
}

:deep(.fc-col-header-cell.fc-day-sat .fc-col-header-cell-cushion),
:deep(.fc-col-header-cell.fc-day-sun .fc-col-header-cell-cushion) {
  color: #e65100 !important;
}

:deep(.fc-col-header-cell-cushion) {
  font-size: 18px !important;
  font-weight: bold;
}

:deep(.fc-daygrid-day-number) {
  font-size: 16px !important;
  font-weight: bold;
}

.lunar-text {
  font-size: 10px;
  color: #999;
  margin-top: 2px;
  line-height: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.lunar-text.holiday-text {
  color: #e74c3c;
  font-weight: bold;
}

.lunar-text.special-text {
  color: #3498db;
  font-weight: bold;
}

.lunar-text.lunar-only {
  color: #999;
  font-weight: normal;
}

.lunar-text.festival-text {
  color: #f39c12;
  font-weight: bold;
}

:deep(.custom-event) {
  padding: 2px 4px;
  border-radius: 0;
  font-size: 18px;
  line-height: 1.2;
  text-align: center;
  margin: 2px 4px;
  background: none;
  box-shadow: none;
  border: none;
}

:deep(.event-name) {
  font-weight: bold;
  color: white;
  letter-spacing: 0.5px;
}

:deep(.fc-daygrid-day-events) {
  margin-top: 2px;
  min-height: 20px;
}

:deep(.fc-daygrid-event) {
  margin: 2px 4px;
  white-space: normal;
}

:deep(.fc-daygrid-event-harness) {
  margin: 0 4px;
}
</style>